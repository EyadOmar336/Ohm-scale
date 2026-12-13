import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type React from 'react';
import { Bell, Camera, CheckCircle2, Hash, Palette, Shield, X } from 'lucide-react';
import { Header } from './components/Header';
import { ResistorGraphic } from './components/ResistorGraphic';
import { ReadoutPanel, UnifiedReadout } from './components/ReadoutPanel';
import { ColorControlPanel } from './components/ColorControlPanel';
import {
  AnalysisResultPayload,
  PhotoScannerPanel,
} from './components/PhotoScannerPanel';
import { SmdCodePanel } from './components/SmdCodePanel';
import { SmdResistorGraphic } from './components/SmdResistorGraphic';
import { DecorativeResistorGraphic } from './components/DecorativeResistorGraphic';
import { DecorativeResistorPanel } from './components/DecorativeResistorPanel';
import { ColorChartSection } from './components/ColorChartSection';
import { EngineeringToolsSection } from './components/EngineeringToolsSection';
import {
  HistorySection,
  ResistorHistoryItem,
} from './components/HistorySection';
import { OfflineBanner } from './components/OfflineBanner';
import { AiAssistantPage } from './components/AiAssistantPage';
import {
  AiChatMessage,
  AiChatSession,
  deriveSessionTitle,
  loadActiveAiSessionId,
  loadAiSessionsFromIdb,
  loadAiSessionsSync,
  persistAiSessions,
  saveActiveAiSessionId,
} from './lib/aiHistoryStore';
import {
  BandCount,
  BodyFinish,
  COMMON_PRESETS,
  COLOR_MAP,
  FIFTH_SPECIAL_BAND_LABELS,
  ResistorColorId,
  calculateDecorativeResistor,
  calculateResistor,
  getBandRoles,
  getValidColorsForRole,
  normalizeBandsForCount,
} from './lib/resistor';
import { parsePrintedResistorCode } from './lib/smdCode';
import {
  FIFTH_SPECIAL_BAND_LABELS_EN,
  getBandRoleTitle,
  useAppSettings,
} from './lib/i18n';
import {
  SCAN_CHANNEL_NAME,
  ackScanJobsOnServer,
  buildHistoryItemFromAnalysis,
  collectPendingBackgroundScans,
  getLocalDateKey,
  getOrCreateClientId,
  loadNotificationPrefs,
  removeCompletedScansFromIdb,
  saveMetaToIdb,
  saveNotificationPrefs,
  showDailyReminderIfSupported,
  subscribeToWebPush,
} from './lib/scanStore';

type WorkbenchMode = 'colors' | 'camera' | 'code' | 'decorative';

const HISTORY_STORAGE_KEY = 'ohm-meter-resistor-history-v1';

export default function App() {
  const { lang } = useAppSettings();
  const isAr = lang === 'ar';

  const [mode, setMode] = useState<WorkbenchMode>(() => {
    if (typeof window === 'undefined') return 'colors';
    const param = new URLSearchParams(window.location.search).get('mode');
    if (
      param === 'colors' ||
      param === 'camera' ||
      param === 'code' ||
      param === 'decorative'
    ) {
      return param;
    }
    return 'colors';
  });
  const [bandCount, setBandCount] = useState<BandCount>(4);
  const [bands, setBands] = useState<ResistorColorId[]>([
    'yellow',
    'violet',
    'red',
    'gold',
  ]);
  const [bodyFinish, setBodyFinish] = useState<BodyFinish>('beige');
  const [activeBandIndex, setActiveBandIndex] = useState<number>(0);

  // Option 3: Printed SMD / Ceramic Code
  const [smdCodeInput, setSmdCodeInput] = useState<string>('103');

  // Option 4: Decorative / Fusible Ceramic Resistors (defaults to the photo's Yellow-Violet-Gold-Gold-Black 4.7Ω)
  const [decBands, setDecBands] = useState<ResistorColorId[]>([
    'yellow',
    'violet',
    'gold',
    'gold',
    'black',
  ]);
  const [decHasFifthBand, setDecHasFifthBand] = useState<boolean>(true);
  const [decBodyFinish, setDecBodyFinish] = useState<'white' | 'grey'>('white');
  const [decActiveBandIndex, setDecActiveBandIndex] = useState<number>(0);

  const [justSaved, setJustSaved] = useState(false);
  const [bgSavedCount, setBgSavedCount] = useState(0);
  const [showDailyBanner, setShowDailyBanner] = useState(false);
  const [activeView, setActiveView] = useState<'workbench' | 'ai'>('workbench');
  const [aiSessions, setAiSessions] = useState<AiChatSession[]>(() =>
    loadAiSessionsSync(),
  );
  const [activeAiSessionId, setActiveAiSessionId] = useState<string | null>(() =>
    loadActiveAiSessionId(),
  );
  const activeAiSessionIdRef = useRef<string | null>(activeAiSessionId);
  activeAiSessionIdRef.current = activeAiSessionId;
  const aiSessionsRef = useRef<AiChatSession[]>(aiSessions);
  aiSessionsRef.current = aiSessions;
  const aiDirtyRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    void loadAiSessionsFromIdb().then((idbSessions) => {
      if (cancelled || aiDirtyRef.current || idbSessions.length === 0) return;
      setAiSessions(idbSessions);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!aiDirtyRef.current) return;
    const timer = setTimeout(() => {
      void persistAiSessions(aiSessions);
    }, 250);
    return () => clearTimeout(timer);
  }, [aiSessions]);

  useEffect(() => {
    const flushAiHistory = () => {
      if (aiDirtyRef.current) {
        void persistAiSessions(aiSessionsRef.current);
      }
    };
    const onVisChange = () => {
      if (document.visibilityState === 'hidden') flushAiHistory();
    };
    window.addEventListener('pagehide', flushAiHistory);
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      window.removeEventListener('pagehide', flushAiHistory);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, []);

  useEffect(() => {
    if (
      activeAiSessionId &&
      !aiSessions.some((session) => session.id === activeAiSessionId)
    ) {
      activeAiSessionIdRef.current = null;
      setActiveAiSessionId(null);
      saveActiveAiSessionId(null);
    }
  }, [activeAiSessionId, aiSessions]);

  const activeAiMessages = useMemo(() => {
    if (!activeAiSessionId) return [];
    return aiSessions.find((s) => s.id === activeAiSessionId)?.messages ?? [];
  }, [aiSessions, activeAiSessionId]);

  const handleChangeAiMessages = useCallback<
    React.Dispatch<React.SetStateAction<AiChatMessage[]>>
  >(
    (action) => {
      aiDirtyRef.current = true;
      let targetId = activeAiSessionIdRef.current;
      if (!targetId) {
        targetId = `chat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        activeAiSessionIdRef.current = targetId;
        setActiveAiSessionId(targetId);
        saveActiveAiSessionId(targetId);
      }

      const resolvedId = targetId;
      setAiSessions((prevSessions) => {
        const existing = prevSessions.find((s) => s.id === resolvedId);
        const prevMessages = existing ? existing.messages : [];
        const nextMessages =
          typeof action === 'function' ? action(prevMessages) : action;

        if (nextMessages.length === 0) {
          return prevSessions.filter((s) => s.id !== resolvedId);
        }

        const now = Date.now();
        const updatedSession: AiChatSession = {
          id: resolvedId,
          title: deriveSessionTitle(nextMessages, lang),
          messages: nextMessages,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        };

        return [
          updatedSession,
          ...prevSessions.filter((s) => s.id !== resolvedId),
        ].slice(0, 50);
      });
    },
    [lang],
  );

  const handleSelectAiSession = useCallback((sessionId: string) => {
    activeAiSessionIdRef.current = sessionId;
    setActiveAiSessionId(sessionId);
    saveActiveAiSessionId(sessionId);
  }, []);

  const handleStartNewAiChat = useCallback(() => {
    activeAiSessionIdRef.current = null;
    setActiveAiSessionId(null);
    saveActiveAiSessionId(null);
  }, []);

  const handleDeleteAiSession = useCallback((sessionId: string) => {
    aiDirtyRef.current = true;
    setAiSessions((prev) => {
      const next = prev.filter((s) => s.id !== sessionId);
      void persistAiSessions(next);
      return next;
    });
    if (activeAiSessionIdRef.current === sessionId) {
      activeAiSessionIdRef.current = null;
      setActiveAiSessionId(null);
      saveActiveAiSessionId(null);
    }
  }, []);

  const handleClearAllAiSessions = useCallback(() => {
    aiDirtyRef.current = true;
    activeAiSessionIdRef.current = null;
    setActiveAiSessionId(null);
    saveActiveAiSessionId(null);
    setAiSessions([]);
    void persistAiSessions([]);
  }, []);

  const [history, setHistory] = useState<ResistorHistoryItem[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const applyDetectedToWorkbench = useCallback(
    (result: AnalysisResultPayload) => {
      if (result.resistorKind === 'smd' && result.printedCode) {
        const parsed = parsePrintedResistorCode(result.printedCode, lang);
        setSmdCodeInput(parsed.ok ? parsed.normalizedCode : result.printedCode);
        setMode('code');
        return;
      }

      if (
        result.isFusibleFiveBand ||
        result.bodyType === 'white' ||
        result.bodyType === 'grey'
      ) {
        const padded: ResistorColorId[] = [
          result.bands[0] ?? 'yellow',
          result.bands[1] ?? 'violet',
          result.bands[2] ?? 'gold',
          result.bands[3] ?? 'gold',
          result.bands[4] ?? 'black',
        ];
        setDecBands(padded);
        setDecHasFifthBand(result.bands.length >= 5);
        setDecBodyFinish(result.bodyType === 'grey' ? 'grey' : 'white');
        setDecActiveBandIndex(0);
        setMode('decorative');
        return;
      }

      const nextBands = normalizeBandsForCount(result.bands, result.bandCount);
      setBandCount(result.bandCount);
      setBands(nextBands);
      setBodyFinish(result.bodyType);
      setActiveBandIndex(0);
    },
    [lang],
  );

  const syncBackgroundScans = useCallback(async () => {
    const pending = await collectPendingBackgroundScans();
    if (pending.length === 0) return;

    const newEntries: ResistorHistoryItem[] = [];
    const processedJobIds: string[] = [];

    for (const item of pending) {
      processedJobIds.push(item.jobId);
      const entry = buildHistoryItemFromAnalysis(
        item.payload,
        item.jobId,
        item.createdAt,
      );
      if (entry) {
        newEntries.push(entry);
      }
    }

    if (newEntries.length > 0) {
      let addedCount = 0;
      setHistory((prev) => {
        const existingJobIds = new Set(
          prev.map((h) => h.jobId).filter((id): id is string => Boolean(id)),
        );
        const fresh = newEntries.filter(
          (entry) => !entry.jobId || !existingJobIds.has(entry.jobId),
        );
        addedCount = fresh.length;
        if (fresh.length === 0) return prev;
        return [...fresh.reverse(), ...prev].slice(0, 12);
      });

      const latest = pending[pending.length - 1];
      if (latest?.payload) {
        applyDetectedToWorkbench(latest.payload);
      }
      if (addedCount > 0) {
        setBgSavedCount((prev) => prev + addedCount);
      }
    }

    await Promise.all([
      removeCompletedScansFromIdb(processedJobIds),
      ackScanJobsOnServer(processedJobIds),
    ]);
  }, [applyDetectedToWorkbench]);

  useEffect(() => {
    getOrCreateClientId();
    void saveMetaToIdb('lang', lang);

    const prefs = loadNotificationPrefs();
    if (
      prefs.enabled &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted'
    ) {
      void subscribeToWebPush(lang, prefs);
    }

    const checkDailyPrompt = () => {
      const currentPrefs = loadNotificationPrefs();
      if (!currentPrefs.dailyReminderEnabled) return;
      const todayKey = getLocalDateKey();
      const nowHour = new Date().getHours();
      if (
        currentPrefs.lastDailyPromptDate !== todayKey &&
        nowHour >= currentPrefs.reminderHour
      ) {
        const updated = { ...currentPrefs, lastDailyPromptDate: todayKey };
        saveNotificationPrefs(updated);
        setShowDailyBanner(true);
        if (currentPrefs.enabled) {
          void showDailyReminderIfSupported(lang);
        }
      }
    };

    void syncBackgroundScans();
    checkDailyPrompt();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void syncBackgroundScans();
        checkDailyPrompt();
      }
    };

    const channel =
      typeof BroadcastChannel !== 'undefined'
        ? new BroadcastChannel(SCAN_CHANNEL_NAME)
        : null;

    if (channel) {
      channel.onmessage = (event) => {
        if (event.data?.type === 'BACKGROUND_SCANS_UPDATED') {
          void syncBackgroundScans();
        }
      };
    }

    const onSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'OPEN_CAMERA_MODE') {
        setMode('camera');
        void syncBackgroundScans();
      } else if (event.data?.type === 'BACKGROUND_SCANS_UPDATED') {
        void syncBackgroundScans();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', onSwMessage);
    }

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      channel?.close();
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', onSwMessage);
      }
    };
  }, [lang, syncBackgroundScans]);

  const safeBands = useMemo(
    () => normalizeBandsForCount(bands, bandCount),
    [bands, bandCount],
  );

  const calc = useMemo(
    () => calculateResistor(bandCount, safeBands),
    [bandCount, safeBands],
  );

  const decCalc = useMemo(
    () => calculateDecorativeResistor(decBands, decHasFifthBand),
    [decBands, decHasFifthBand],
  );

  const smdResult = useMemo(
    () => parsePrintedResistorCode(smdCodeInput, lang),
    [smdCodeInput, lang],
  );

  const activeReadout: UnifiedReadout = useMemo(() => {
    if (mode === 'code' && smdResult.ok) {
      return {
        subtitleAr: `${smdResult.systemLabelAr} · ${
          isAr ? 'الكود' : 'Code'
        } ${smdResult.normalizedCode}${
          smdResult.tolerancePercent !== null
            ? isAr
              ? ` · سماح ±${smdResult.tolerancePercent}%`
              : ` · Tolerance ±${smdResult.tolerancePercent}%`
            : ''
        }`,
        autoValue: smdResult.autoValue,
        autoUnit: smdResult.autoUnit,
        kiloOhmsFormatted: smdResult.kiloOhmsFormatted,
        ohmsFormatted: smdResult.ohmsFormatted,
        tolerancePercent: smdResult.tolerancePercent,
        minOhmsFormatted: smdResult.minOhmsFormatted,
        maxOhmsFormatted: smdResult.maxOhmsFormatted,
        minKiloOhmsFormatted: smdResult.minKiloOhmsFormatted,
        maxKiloOhmsFormatted: smdResult.maxKiloOhmsFormatted,
        formulaExpression: smdResult.formulaExpression,
      };
    }

    if (mode === 'code' && !smdResult.ok) {
      return {
        subtitleAr: isAr
          ? 'في انتظار إدخال كود مقاومة صحيح'
          : 'Waiting for a valid printed resistor code',
        autoValue: '—',
        autoUnit: 'Ω',
        kiloOhmsFormatted: '—',
        ohmsFormatted: '—',
        tolerancePercent: null,
        minOhmsFormatted: null,
        maxOhmsFormatted: null,
        minKiloOhmsFormatted: null,
        maxKiloOhmsFormatted: null,
        formulaExpression: isAr
          ? 'أدخل كوداً مثل 103 أو 4K7 أو 01C'
          : 'Enter a code like 103, 4K7, or 01C',
      };
    }

    if (mode === 'decorative') {
      const fifthId = decHasFifthBand ? decBands[4] : undefined;
      const fifthNote = fifthId
        ? isAr
          ? FIFTH_SPECIAL_BAND_LABELS[fifthId] ?? COLOR_MAP[fifthId]?.nameAr
          : FIFTH_SPECIAL_BAND_LABELS_EN[fifthId] ?? COLOR_MAP[fifthId]?.nameEn
        : null;

      return {
        subtitleAr: isAr
          ? `مقاومة زخرفية خزفية (${
              decHasFifthBand ? '5 نطاقات' : '4 نطاقات'
            }) · سماح ±${decCalc.tolerancePercent}%${
              fifthNote ? ` · النطاق 5: ${fifthNote}` : ''
            }`
          : `Ceramic Fusible Resistor (${
              decHasFifthBand ? '5-Band' : '4-Band'
            }) · Tolerance ±${decCalc.tolerancePercent}%${
              fifthNote ? ` · Band 5: ${fifthNote}` : ''
            }`,
        autoValue: decCalc.autoValue,
        autoUnit: decCalc.autoUnit,
        kiloOhmsFormatted: decCalc.kiloOhmsFormatted,
        ohmsFormatted: decCalc.ohmsFormatted,
        tolerancePercent: decCalc.tolerancePercent,
        minOhmsFormatted: decCalc.minOhmsFormatted,
        maxOhmsFormatted: decCalc.maxOhmsFormatted,
        minKiloOhmsFormatted: decCalc.minKiloOhmsFormatted,
        maxKiloOhmsFormatted: decCalc.maxKiloOhmsFormatted,
        formulaExpression: decCalc.formulaExpression,
      };
    }

    return {
      subtitleAr: isAr
        ? `مقاومة ${
            bandCount === 4
              ? '4 نطاقات قياسية'
              : bandCount === 5
                ? '5 نطاقات دقيقة'
                : '6 نطاقات حرارية'
          } · سماح ±${calc.tolerancePercent}%${
            calc.tcrPpm !== null ? ` · معامل حراري ${calc.tcrPpm} ppm/K` : ''
          }`
        : `${
            bandCount === 4
              ? '4-Band Standard'
              : bandCount === 5
                ? '5-Band Precision'
                : '6-Band Thermal'
          } Resistor · Tolerance ±${calc.tolerancePercent}%${
            calc.tcrPpm !== null ? ` · TCR ${calc.tcrPpm} ppm/K` : ''
          }`,
      autoValue: calc.autoValue,
      autoUnit: calc.autoUnit,
      kiloOhmsFormatted: calc.kiloOhmsFormatted,
      ohmsFormatted: calc.ohmsFormatted,
      tolerancePercent: calc.tolerancePercent,
      minOhmsFormatted: calc.minOhmsFormatted,
      maxOhmsFormatted: calc.maxOhmsFormatted,
      minKiloOhmsFormatted: calc.minKiloOhmsFormatted,
      maxKiloOhmsFormatted: calc.maxKiloOhmsFormatted,
      formulaExpression: calc.formulaExpression,
    };
  }, [mode, smdResult, decHasFifthBand, decBands, decCalc, bandCount, calc, isAr]);

  const roles = useMemo(() => getBandRoles(bandCount), [bandCount]);
  const clampedActiveIdx = Math.min(activeBandIndex, roles.length - 1);

  const handleChangeBandCount = (nextCount: BandCount) => {
    setBandCount(nextCount);
    setBands((prev) => normalizeBandsForCount(prev, nextCount));
    setActiveBandIndex((prev) => Math.min(prev, nextCount - 1));
  };

  const handleChangeBandColor = (idx: number, color: ResistorColorId) => {
    setBands((prev) => {
      const normalized = normalizeBandsForCount(prev, bandCount);
      const updated = [...normalized];
      updated[idx] = color;
      return updated;
    });
  };

  const handleFlipDirection = () => {
    const reversed = [...safeBands].reverse();
    setBands(reversed);
  };

  const handleDecFlipDirection = () => {
    const visible = decHasFifthBand ? decBands.slice(0, 5) : decBands.slice(0, 4);
    const reversed = [...visible].reverse();
    if (!decHasFifthBand) {
      reversed.push(decBands[4] ?? 'black');
    }
    setDecBands(reversed);
  };

  const appendHistory = (
    nextCount: BandCount,
    nextBands: ResistorColorId[],
    nextFinish: BodyFinish,
    source: 'camera' | 'manual',
  ) => {
    const c = calculateResistor(nextCount, nextBands);
    const entry: ResistorHistoryItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      bandCount: nextCount,
      bands: nextBands,
      bodyFinish: nextFinish,
      kiloOhmsFormatted: c.kiloOhmsFormatted,
      autoValue: c.autoValue,
      autoUnit: c.autoUnit,
      tolerancePercent: c.tolerancePercent,
      source,
      createdAt: Date.now(),
    };
    setHistory((prev) => [entry, ...prev].slice(0, 12));
  };

  const handleDetectedFromPhoto = (
    result: AnalysisResultPayload,
    jobId?: string,
  ) => {
    applyDetectedToWorkbench(result);
    const entry = buildHistoryItemFromAnalysis(result, jobId);
    if (!entry) return;

    setHistory((prev) => {
      if (
        entry.jobId &&
        prev.some((existing) => existing.jobId === entry.jobId)
      ) {
        return prev;
      }
      return [entry, ...prev].slice(0, 12);
    });
  };

  const handleSaveCurrent = () => {
    if (mode === 'code') {
      if (!smdResult.ok) return;
      const entry: ResistorHistoryItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        bandCount: 4,
        bands: safeBands,
        bodyFinish: 'beige',
        kiloOhmsFormatted: smdResult.kiloOhmsFormatted,
        autoValue: smdResult.autoValue,
        autoUnit: smdResult.autoUnit,
        tolerancePercent: smdResult.tolerancePercent,
        source: 'code',
        printedCode: smdResult.normalizedCode,
        createdAt: Date.now(),
      };
      setHistory((prev) => [entry, ...prev].slice(0, 12));
    } else if (mode === 'decorative') {
      const visible = decHasFifthBand ? decBands.slice(0, 5) : decBands.slice(0, 4);
      const entry: ResistorHistoryItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        bandCount: decHasFifthBand ? 5 : 4,
        bands: visible,
        bodyFinish: decBodyFinish,
        kiloOhmsFormatted: decCalc.kiloOhmsFormatted,
        autoValue: decCalc.autoValue,
        autoUnit: decCalc.autoUnit,
        tolerancePercent: decCalc.tolerancePercent,
        source: 'decorative',
        hasFifthBand: decHasFifthBand,
        createdAt: Date.now(),
      };
      setHistory((prev) => [entry, ...prev].slice(0, 12));
    } else {
      appendHistory(bandCount, safeBands, bodyFinish, 'manual');
    }
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 1800);
  };

  const handleApplyColorFromTable = (colorId: ResistorColorId) => {
    const activeRole = roles[clampedActiveIdx].role;
    const valid = getValidColorsForRole(activeRole);
    if (valid.some((c) => c.id === colorId)) {
      handleChangeBandColor(clampedActiveIdx, colorId);
      setMode('colors');
      document
        .getElementById('workbench')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleOpenScanner = () => {
    setActiveView('workbench');
    setMode('camera');
    document
      .getElementById('workbench')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activeBandRoleTitle = roles[clampedActiveIdx]
    ? getBandRoleTitle(roles[clampedActiveIdx].role, lang)
    : '';

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Header
        activeView={activeView}
        onOpenAi={() => {
          setActiveView('ai');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenWorkbench={() => setActiveView('workbench')}
        onOpenScanner={handleOpenScanner}
      />
      <OfflineBanner />

      <main className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8">
        {bgSavedCount > 0 && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/50 px-4 py-3 text-xs text-emerald-950 dark:text-emerald-100">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>
                {isAr
                  ? 'تم إتمام فحص ألوان المقاومة وحفظها في السجل أثناء إغلاق التطبيق.'
                  : 'Background resistor verification completed and saved to your history.'}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href="#history"
                onClick={() => setBgSavedCount(0)}
                className="rounded-md bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700"
              >
                {isAr ? 'عرض المحفوظة' : 'View Saved'}
              </a>
              <button
                type="button"
                onClick={() => setBgSavedCount(0)}
                aria-label={isAr ? 'إغلاق التنبيه' : 'Dismiss'}
                className="rounded-md p-1 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {showDailyBanner && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50 dark:bg-blue-950/40 px-4 py-3 text-xs text-blue-950 dark:text-blue-100">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <Bell className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <span className="font-medium">
                {isAr
                  ? 'تذكير اليوم: هل تريد أن تتحقق من مقاومة اليوم؟'
                  : 'Daily Check: Would you like to check a resistor today?'}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setShowDailyBanner(false);
                  handleOpenScanner();
                }}
                className="rounded-md bg-blue-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                {isAr ? 'تصوير المقاومة' : 'Scan Resistor'}
              </button>
              <button
                type="button"
                onClick={() => setShowDailyBanner(false)}
                aria-label={isAr ? 'إغلاق التذكير' : 'Dismiss reminder'}
                className="rounded-md p-1 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/40 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {activeView === 'ai' ? (
          <AiAssistantPage
            sessions={aiSessions}
            activeSessionId={activeAiSessionId}
            messages={activeAiMessages}
            onChangeMessages={handleChangeAiMessages}
            onSelectSession={handleSelectAiSession}
            onStartNewChat={handleStartNewAiChat}
            onDeleteSession={handleDeleteAiSession}
            onClearAllSessions={handleClearAllAiSessions}
            onBack={() => setActiveView('workbench')}
          />
        ) : (
          <>
            {/* Focused Instrument Hero Intro */}
            <section id="workbench" className="mb-6">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl text-balance">
                {isAr
                  ? 'قراءة المقاومات بالألوان أو بالكاميرا أو بالكود المطبوع'
                  : 'Read Resistors by Color Bands, Camera, or Printed Code'}
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {isAr
                  ? 'حدّد ألوان المقاومة، أو صوّرها بالكاميرا، أو اكتب الرقم المطبوع، أو اختر قسم المقاومات الزخرفية والفيوزية لمعرفة قيمتها الدقيقة بالأوم والكيلو أوم.'
                  : 'Select color bands, scan with your camera, type a printed SMD code, or decode ceramic fusible resistors to get exact Ohm and kilo-Ohm values.'}
              </p>
            </div>

            {/* 4-Option Segmented Mode Switch (Desktop / Tablet) */}
            <div className="hidden md:flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 p-1 shrink-0">
              <button
                type="button"
                onClick={() => setMode('colors')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'colors'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isAr ? 'اختيار الألوان' : 'Color Bands'}</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('camera')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'camera'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isAr ? 'تصوير / رفع صورة' : 'Camera / Photo'}</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('code')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'code'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Hash className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isAr ? 'الرقم المطبوع (SMD)' : 'Printed Code (SMD)'}</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('decorative')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'decorative'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isAr ? 'المقاومات الزخرفية' : 'Fusible Ceramic'}</span>
              </button>
            </div>
          </div>

          {/* Asymmetric Split Console */}
          <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12 items-start">
            {/* Main Stage: Interactive Resistor + Multimeter Readout */}
            <div className="space-y-4 lg:col-span-7">
              <ReadoutPanel
                readout={activeReadout}
                onSaveToHistory={handleSaveCurrent}
                justSaved={justSaved}
                canSave={mode !== 'code' || smdResult.ok}
              />

              {mode === 'code' ? (
                <SmdResistorGraphic
                  displayCode={smdCodeInput}
                  systemLabelAr={
                    smdResult.ok
                      ? smdResult.systemLabelAr
                      : isAr
                        ? 'كود غير مكتمل'
                        : 'Incomplete code'
                  }
                  isValid={smdResult.ok}
                />
              ) : mode === 'decorative' ? (
                <DecorativeResistorGraphic
                  bands={decBands}
                  hasFifthBand={decHasFifthBand}
                  bodyFinish={decBodyFinish}
                  activeBandIndex={decActiveBandIndex}
                  onSelectBand={setDecActiveBandIndex}
                  onFlipDirection={handleDecFlipDirection}
                />
              ) : (
                <ResistorGraphic
                  bandCount={bandCount}
                  bands={safeBands}
                  bodyFinish={bodyFinish}
                  activeBandIndex={clampedActiveIdx}
                  onSelectBand={(idx) => {
                    setActiveBandIndex(idx);
                    setMode('colors');
                  }}
                  onFlipDirection={handleFlipDirection}
                />
              )}
            </div>

            {/* Control Column */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 lg:col-span-5 transition-colors">
              {mode === 'colors' && (
                <ColorControlPanel
                  bandCount={bandCount}
                  bands={safeBands}
                  bodyFinish={bodyFinish}
                  activeBandIndex={clampedActiveIdx}
                  onChangeBandCount={handleChangeBandCount}
                  onChangeBodyFinish={setBodyFinish}
                  onSelectBandIndex={setActiveBandIndex}
                  onChangeBandColor={handleChangeBandColor}
                  onApplyBandSequence={(nextCount, computed) => {
                    setBandCount(nextCount);
                    setBands(computed);
                    if (nextCount >= 5 && bodyFinish === 'beige') {
                      setBodyFinish('blue');
                    }
                    setActiveBandIndex(0);
                  }}
                />
              )}

              {mode === 'camera' && (
                <PhotoScannerPanel onDetected={handleDetectedFromPhoto} />
              )}

              {mode === 'code' && (
                <SmdCodePanel
                  codeInput={smdCodeInput}
                  onChangeCode={setSmdCodeInput}
                  result={smdResult}
                />
              )}

              {mode === 'decorative' && (
                <DecorativeResistorPanel
                  bands={decBands}
                  hasFifthBand={decHasFifthBand}
                  bodyFinish={decBodyFinish}
                  activeBandIndex={decActiveBandIndex}
                  onToggleFifthBand={(enabled) => {
                    setDecHasFifthBand(enabled);
                    if (!enabled && decActiveBandIndex >= 4) {
                      setDecActiveBandIndex(3);
                    }
                  }}
                  onChangeBodyFinish={setDecBodyFinish}
                  onSelectBandIndex={setDecActiveBandIndex}
                  onChangeBandColor={(idx, color) => {
                    setDecBands((prev) => {
                      const next = [...prev];
                      next[idx] = color;
                      return next;
                    });
                  }}
                  onApplyPreset={(nextBands, nextFifth, nextFinish) => {
                    setDecBands(nextBands);
                    setDecHasFifthBand(nextFifth);
                    setDecBodyFinish(nextFinish);
                    setDecActiveBandIndex(0);
                  }}
                />
              )}
            </div>
          </div>
        </section>

        {/* Common Resistors Quick Presets */}
        <section id="presets" className="mt-10">
          <div className="mb-4">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {isAr ? 'قيم المقاومات الأكثر استخداماً' : 'Common Standard Resistor Values'}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {isAr
                ? 'اختر قيمة قياسية لمعاينة ألوانها فوراً على المقاومة.'
                : 'Select a standard value to preview its color bands immediately.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {COMMON_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setBandCount(preset.bandCount);
                  setBands(preset.bands);
                  setBodyFinish(preset.bodyFinish);
                  setActiveBandIndex(0);
                  setMode('colors');
                  document
                    .getElementById('workbench')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="flex min-h-[76px] flex-col items-start justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-start transition-colors hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50/40 dark:hover:bg-blue-950/30 cursor-pointer"
              >
                <div>
                  <span
                    dir="ltr"
                    className="block font-mono text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums"
                  >
                    {preset.label}
                  </span>
                  <span
                    dir="ltr"
                    className="mt-0.5 block font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums"
                  >
                    {preset.subLabel}
                  </span>
                </div>
                <div className="mt-2.5 flex items-center gap-1">
                  {preset.bands.map((cid, idx) => {
                    const def = COLOR_MAP[cid];
                    return (
                      <span
                        key={`${preset.label}-${idx}`}
                        className="h-2.5 w-3 rounded-[2px] border"
                        style={{
                          backgroundColor: def.hex,
                          borderColor: def.borderHex,
                        }}
                      />
                    );
                  })}
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Diagnostic & Engineering Tools (Multimeter Check, Safe Wattage, SMD Sizes) */}
        <EngineeringToolsSection
          activeOhms={
            mode === 'code'
              ? smdResult.ok
                ? smdResult.ohms
                : null
              : mode === 'decorative'
                ? decCalc.ohms
                : calc.ohms
          }
          activeTolerancePercent={activeReadout.tolerancePercent}
        />

        {/* IEC 60062 Color Chart */}
        <ColorChartSection
          onApplyColor={handleApplyColorFromTable}
          activeBandLabel={activeBandRoleTitle}
        />

        {/* Local History */}
        <HistorySection
          items={history}
          onRestore={(item) => {
            if (item.printedCode) {
              setSmdCodeInput(item.printedCode);
              setMode('code');
            } else if (item.source === 'decorative') {
              const padded: ResistorColorId[] = [
                item.bands[0] ?? 'yellow',
                item.bands[1] ?? 'violet',
                item.bands[2] ?? 'gold',
                item.bands[3] ?? 'gold',
                item.bands[4] ?? 'black',
              ];
              setDecBands(padded);
              setDecHasFifthBand(
                item.hasFifthBand ?? item.bands.length >= 5,
              );
              setDecBodyFinish(item.bodyFinish === 'grey' ? 'grey' : 'white');
              setDecActiveBandIndex(0);
              setMode('decorative');
            } else {
              setBandCount(item.bandCount);
              setBands(item.bands);
              setBodyFinish(item.bodyFinish);
              setActiveBandIndex(0);
              setMode('colors');
            }
            document
              .getElementById('workbench')
              ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          onRemove={(id) =>
            setHistory((prev) => prev.filter((entry) => entry.id !== id))
          }
          onClearAll={() => setHistory([])}
        />
          </>
        )}
      </main>

      <footer
        className={`mt-14 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pt-6 transition-colors ${
          activeView === 'workbench' ? 'pb-24 md:pb-6' : 'pb-6'
        }`}
      >
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-500 dark:text-slate-400 sm:px-6">
          <span>
            {isAr
              ? 'مقياس أوم · حساب وفحص المقاومات الكهربائية وفق معيار IEC 60062'
              : 'Ohm Meter · Resistor calculation & scanning per IEC 60062'}
          </span>
          <span>
            {isAr ? 'يعمل على الحاسوب وجميع الهواتف' : 'Works on desktop and mobile'}
          </span>
        </div>
      </footer>

      {/* Mobile Thumb-Zone Fixed Mode Bar */}
      {activeView === 'workbench' && (
        <nav
          aria-label={isAr ? 'أوضاع الفحص' : 'Inspection Modes'}
          className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md md:hidden pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-4">
            {(
              [
                { id: 'colors', label: isAr ? 'الألوان' : 'Colors', Icon: Palette },
                { id: 'camera', label: isAr ? 'الكاميرا' : 'Camera', Icon: Camera },
                { id: 'code', label: 'SMD', Icon: Hash },
                { id: 'decorative', label: isAr ? 'الزخرفية' : 'Fusible', Icon: Shield },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = mode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setMode(id);
                    document
                      .getElementById('workbench')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className={`flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span className="whitespace-nowrap">{label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
