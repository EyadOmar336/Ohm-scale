import { useEffect, useMemo, useState } from 'react';
import { Camera, Hash, Palette, Shield } from 'lucide-react';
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
import {
  HistorySection,
  ResistorHistoryItem,
} from './components/HistorySection';
import { OfflineBanner } from './components/OfflineBanner';
import {
  BandCount,
  BodyFinish,
  COMMON_PRESETS,
  COLOR_MAP,
  ResistorColorId,
  calculateDecorativeResistor,
  calculateResistor,
  getBandRoles,
  getValidColorsForRole,
  normalizeBandsForCount,
} from './lib/resistor';
import { parsePrintedResistorCode } from './lib/smdCode';

type WorkbenchMode = 'colors' | 'camera' | 'code' | 'decorative';

const HISTORY_STORAGE_KEY = 'ohm-meter-resistor-history-v1';

export default function App() {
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
    () => parsePrintedResistorCode(smdCodeInput),
    [smdCodeInput],
  );

  const activeReadout: UnifiedReadout = useMemo(() => {
    if (mode === 'code' && smdResult.ok) {
      return {
        subtitleAr: `${smdResult.systemLabelAr} · الكود ${smdResult.normalizedCode}${
          smdResult.tolerancePercent !== null
            ? ` · سماح ±${smdResult.tolerancePercent}%`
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
        subtitleAr: 'في انتظار إدخال كود مقاومة صحيح',
        autoValue: '—',
        autoUnit: 'Ω',
        kiloOhmsFormatted: '—',
        ohmsFormatted: '—',
        tolerancePercent: null,
        minOhmsFormatted: null,
        maxOhmsFormatted: null,
        minKiloOhmsFormatted: null,
        maxKiloOhmsFormatted: null,
        formulaExpression: 'أدخل كوداً مثل 103 أو 4K7 أو 01C',
      };
    }

    if (mode === 'decorative') {
      return {
        subtitleAr: `مقاومة زخرفية خزفية (${
          decHasFifthBand ? '5 نطاقات' : '4 نطاقات'
        }) · سماح ±${decCalc.tolerancePercent}%${
          decCalc.fifthBandNoteAr ? ` · النطاق 5: ${decCalc.fifthBandNoteAr}` : ''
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
      subtitleAr: `مقاومة ${
        bandCount === 4
          ? '4 نطاقات قياسية'
          : bandCount === 5
            ? '5 نطاقات دقيقة'
            : '6 نطاقات حرارية'
      } · سماح ±${calc.tolerancePercent}%${
        calc.tcrPpm !== null ? ` · معامل حراري ${calc.tcrPpm} ppm/K` : ''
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
  }, [mode, smdResult, decHasFifthBand, decCalc, bandCount, calc]);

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

  const handleDetectedFromPhoto = (result: AnalysisResultPayload) => {
    if (
      result.isFusibleFiveBand ||
      result.bodyType === 'white' ||
      result.bodyType === 'grey'
    ) {
      const hasFifth = result.bands.length >= 5;
      const padded: ResistorColorId[] = [
        result.bands[0] ?? 'yellow',
        result.bands[1] ?? 'violet',
        result.bands[2] ?? 'gold',
        result.bands[3] ?? 'gold',
        result.bands[4] ?? 'black',
      ];
      setDecBands(padded);
      setDecHasFifthBand(hasFifth);
      setDecBodyFinish(result.bodyType === 'grey' ? 'grey' : 'white');
      setDecActiveBandIndex(0);
      setMode('decorative');

      const c = calculateDecorativeResistor(padded, hasFifth);
      const entry: ResistorHistoryItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        bandCount: hasFifth ? 5 : 4,
        bands: hasFifth ? padded : padded.slice(0, 4),
        bodyFinish: result.bodyType === 'grey' ? 'grey' : 'white',
        kiloOhmsFormatted: c.kiloOhmsFormatted,
        autoValue: c.autoValue,
        autoUnit: c.autoUnit,
        tolerancePercent: c.tolerancePercent,
        source: 'camera',
        hasFifthBand: hasFifth,
        createdAt: Date.now(),
      };
      setHistory((prev) => [entry, ...prev].slice(0, 12));
      return;
    }

    const nextBands = normalizeBandsForCount(result.bands, result.bandCount);
    setBandCount(result.bandCount);
    setBands(nextBands);
    setBodyFinish(result.bodyType);
    setActiveBandIndex(0);
    appendHistory(result.bandCount, nextBands, result.bodyType, 'camera');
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
    setMode('camera');
    document
      .getElementById('workbench')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <Header onOpenScanner={handleOpenScanner} />
      <OfflineBanner />

      <main className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8">
        {/* Focused Instrument Hero Intro */}
        <section id="workbench" className="mb-6">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
                قراءة المقاومات بالألوان أو بالكاميرا أو بالكود المطبوع
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                حدّد ألوان المقاومة، أو صوّرها بالكاميرا، أو اكتب الرقم المطبوع، أو اختر خانة المقاومات الزخرفية والفيوزية لمعرفة قيمتها الدقيقة بالأوم والكيلو أوم.
              </p>
            </div>

            {/* 4-Option Segmented Mode Switch (Desktop / Tablet) */}
            <div className="hidden md:flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 shrink-0">
              <button
                type="button"
                onClick={() => setMode('colors')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'colors'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                <span>اختيار الألوان</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('camera')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'camera'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>تصوير / رفع صورة</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('code')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'code'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Hash className="h-3.5 w-3.5" aria-hidden="true" />
                <span>الرقم المطبوع (SMD)</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('decorative')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'decorative'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                <span>المقاومات الزخرفية</span>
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
                    smdResult.ok ? smdResult.systemLabelAr : 'كود غير مكتمل'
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
            <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 lg:col-span-5">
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
            <h2 className="text-xl font-bold text-slate-900">
              قيم المقاومات الأكثر استخداماً
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              اختر قيمة قياسية لمعاينة ألوانها فوراً على المقاومة.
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
                className="flex min-h-[76px] flex-col items-start justify-between rounded-xl border border-slate-200 bg-white p-3 text-right transition-colors hover:border-blue-400 hover:bg-blue-50/40 cursor-pointer"
              >
                <div>
                  <span
                    dir="ltr"
                    className="block font-mono text-sm font-bold text-slate-900 tabular-nums"
                  >
                    {preset.label}
                  </span>
                  <span
                    dir="ltr"
                    className="mt-0.5 block font-mono text-[11px] text-slate-500 tabular-nums"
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

        {/* IEC 60062 Color Chart */}
        <ColorChartSection
          onApplyColor={handleApplyColorFromTable}
          activeBandLabel={roles[clampedActiveIdx]?.labelAr ?? ''}
        />

        {/* Local History */}
        <HistorySection
          items={history}
          onRestore={(item) => {
            if (item.source === 'code' && item.printedCode) {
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
      </main>

      <footer className="mt-14 border-t border-slate-200 bg-white pt-6 pb-24 md:pb-6">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:px-6">
          <span>مقياس أوم · حساب وفحص المقاومات الكهربائية وفق معيار IEC 60062</span>
          <span>يعمل على الحاسوب وجميع الهواتف</span>
        </div>
      </footer>

      {/* Mobile Thumb-Zone Fixed Mode Bar */}
      <nav
        aria-label="أوضاع الفحص"
        className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4">
          {(
            [
              { id: 'colors', label: 'الألوان', Icon: Palette },
              { id: 'camera', label: 'الكاميرا', Icon: Camera },
              { id: 'code', label: 'SMD', Icon: Hash },
              { id: 'decorative', label: 'الزخرفية', Icon: Shield },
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
                    ? 'text-blue-600'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="whitespace-nowrap">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
