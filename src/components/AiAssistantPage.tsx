import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bot,
  Camera,
  Check,
  Copy,
  History,
  Image as ImageIcon,
  ImagePlus,
  Loader2,
  MessageSquarePlus,
  Search,
  Send,
  Trash2,
  VideoOff,
  X,
} from 'lucide-react';
import { formatArabicCount, useAppSettings } from '../lib/i18n';
import type { AiChatMessage, AiChatSession } from '../lib/aiHistoryStore';

export type { AiChatMessage, AiChatSession };

interface AiAssistantPageProps {
  sessions: AiChatSession[];
  activeSessionId: string | null;
  messages: AiChatMessage[];
  onChangeMessages: React.Dispatch<React.SetStateAction<AiChatMessage[]>>;
  onSelectSession: (sessionId: string) => void;
  onStartNewChat: () => void;
  onDeleteSession: (sessionId: string) => void;
  onClearAllSessions: () => void;
  onBack: () => void;
}

const STARTER_QUESTIONS_AR = [
  'لدي مصدر جهد 12 فولت وأريد تحويله إلى 3 فولت، ما قيمة المقاومة أو المنظّم المناسب؟',
  'هذا المكثف منتفخ أو تالف، كيف أعرف قيمته وأختار مكثفاً بديلاً مناسباً؟',
  'كيف أحسب مقاومة الحماية لمصباح LED على بطارية 12 فولت حتى لا يحترق؟',
  'لدي مقاومة محترقة على اللوحة الإلكترونية وألوانها غير واضحة، كيف أتصرف؟',
];

const STARTER_QUESTIONS_EN = [
  'I have a 12V supply and want 3V — what resistor or regulator should I use?',
  'This capacitor looks bulged or damaged — how do I pick the right replacement?',
  'How do I calculate a protective resistor for an LED on a 12V battery?',
  'I have a burnt resistor on a PCB with faded bands — how can I identify it?',
];

function renderFormattedText(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    const segments = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    const renderedSegments = segments.map((seg, segIdx) => {
      if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
        return (
          <strong key={segIdx} className="font-semibold text-slate-900 dark:text-white">
            {seg.slice(2, -2)}
          </strong>
        );
      }
      if (seg.startsWith('`') && seg.endsWith('`') && seg.length > 2) {
        return (
          <code
            key={segIdx}
            dir="ltr"
            className="mx-0.5 rounded bg-slate-200/80 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[12px] text-slate-900 dark:text-slate-100"
          >
            {seg.slice(1, -1)}
          </code>
        );
      }
      return <React.Fragment key={segIdx}>{seg}</React.Fragment>;
    });

    return (
      <React.Fragment key={lineIdx}>
        {renderedSegments}
        {lineIdx < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });
}

function formatSessionTimestamp(timestamp: number, isAr: boolean): string {
  const date = new Date(timestamp);
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (sameDay) {
    return date.toLocaleTimeString(isAr ? 'ar-EG' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  return date.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export const AiAssistantPage: React.FC<AiAssistantPageProps> = ({
  sessions,
  activeSessionId,
  messages,
  onChangeMessages,
  onSelectSession,
  onStartNewChat,
  onDeleteSession,
  onClearAllSessions,
  onBack,
}) => {
  const { lang } = useAppSettings();
  const isAr = lang === 'ar';

  const [input, setInput] = useState('');
  const [attachedImageUrl, setAttachedImageUrl] = useState<string | null>(null);
  const [attachedMimeType, setAttachedMimeType] = useState<string>('image/jpeg');
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [historyQuery, setHistoryQuery] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const isMountedRef = useRef(true);

  const stopCamera = useCallback(() => {
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.srcObject = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (isMountedRef.current) {
      setCameraActive(false);
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      abortControllerRef.current?.abort();
      const video = videoRef.current;
      if (video) {
        video.pause();
        video.srcObject = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!cameraActive || !streamRef.current || !videoRef.current) return;
    const video = videoRef.current;
    video.srcObject = streamRef.current;
    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (isMountedRef.current) {
          setCameraError(
            isAr
              ? 'تعذر تشغيل بث الكاميرا في المتصفح.'
              : 'Could not start camera preview.',
          );
        }
      });
    }
  }, [cameraActive, isAr]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isStreaming]);

  useEffect(() => {
    if (!confirmClearAll) return;
    const timer = setTimeout(() => setConfirmClearAll(false), 3500);
    return () => clearTimeout(timer);
  }, [confirmClearAll]);

  const filteredSessions = useMemo(() => {
    const q = historyQuery.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.messages.some((m) => m.text.toLowerCase().includes(q)),
    );
  }, [sessions, historyQuery]);

  const compressImageDataUrl = useCallback(
    (sourceUrl: string, onDone: (compressedUrl: string) => void) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          onDone(sourceUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        onDone(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = sourceUrl;
    },
    [],
  );

  const handleImageFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        setErrorMsg(
          isAr
            ? 'يرجى اختيار ملف صورة صالح (JPG أو PNG أو WEBP).'
            : 'Please select a valid image file (JPG, PNG, or WEBP).',
        );
        return;
      }
      stopCamera();
      setErrorMsg(null);
      const reader = new FileReader();
      reader.onload = () => {
        const rawUrl = String(reader.result || '');
        compressImageDataUrl(rawUrl, (compressed) => {
          setAttachedImageUrl(compressed);
          setAttachedMimeType('image/jpeg');
        });
      };
      reader.readAsDataURL(file);
    },
    [compressImageDataUrl, isAr, stopCamera],
  );

  const startCamera = async () => {
    setCameraError(null);
    setErrorMsg(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        isAr
          ? 'المتصفح لا يدعم فتح الكاميرا مباشرة. استخدم زر إرفاق صورة لاختيار صورة أو التقاطها.'
          : 'Browser does not support direct camera preview. Use Attach Photo instead.',
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      if (!isMountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      setCameraActive(true);
    } catch {
      if (isMountedRef.current) {
        setCameraError(
          isAr
            ? 'تعذر فتح الكاميرا (الصلاحية مرفوضة أو لا توجد كاميرا). يمكنك إرفاق صورة من الجهاز.'
            : 'Could not open camera. You can attach a photo from your device.',
        );
      }
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const maxDim = 900;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    setAttachedImageUrl(dataUrl);
    setAttachedMimeType('image/jpeg');
    stopCamera();
  };

  const sendMessage = async (overrideText?: string) => {
    if (isStreaming) return;
    const textToSend = (overrideText !== undefined ? overrideText : input).trim();
    const imgToSend = overrideText !== undefined ? null : attachedImageUrl;
    const mimeToSend = attachedMimeType;

    if (!textToSend && !imgToSend) return;

    setErrorMsg(null);
    stopCamera();
    setMobileHistoryOpen(false);

    const userMsg: AiChatMessage = {
      id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      text: textToSend,
      imageDataUrl: imgToSend || undefined,
      imageMimeType: imgToSend ? mimeToSend : undefined,
      createdAt: Date.now(),
    };

    const assistantId = `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const placeholderAssistant: AiChatMessage = {
      id: assistantId,
      role: 'model',
      text: '',
      createdAt: Date.now(),
    };

    const nextHistory = [...messages, userMsg];
    onChangeMessages([...nextHistory, placeholderAssistant]);

    if (overrideText === undefined) {
      setInput('');
      setAttachedImageUrl(null);
    }

    setIsStreaming(true);
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const apiMessages = nextHistory.map((m) => ({
        role: m.role,
        text: m.text,
        imageBase64: m.imageDataUrl,
        mimeType: m.imageMimeType,
      }));

      const res = await fetch('/api/ai-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: apiMessages,
          lang,
        }),
      });

      if (!res.ok) {
        let serverErr = isAr
          ? 'تعذر الحصول على رد من المساعد الذكي حالياً.'
          : 'Could not get a response from AI Assistant.';
        try {
          const errJson = (await res.json()) as { error?: string };
          if (errJson.error) serverErr = errJson.error;
        } catch {
          // Keep default error
        }
        throw new Error(serverErr);
      }

      const reader = res.body?.getReader();
      if (!reader) {
        throw new Error(
          isAr ? 'تعذر قراءة بث الرد.' : 'Could not read response stream.',
        );
      }

      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const parts = buffer.split('\n\n');
        buffer = parts.pop() || '';

        for (const chunk of parts) {
          const lines = chunk.split('\n');
          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const rawJson = line.slice(6).trim();
            if (!rawJson) continue;
            try {
              const evt = JSON.parse(rawJson) as {
                delta?: string;
                done?: boolean;
                error?: string;
              };
              if (evt.error) {
                throw new Error(evt.error);
              }
              if (evt.delta) {
                accumulated += evt.delta;
                onChangeMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantId ? { ...m, text: accumulated } : m,
                  ),
                );
              }
            } catch (parseErr) {
              if (parseErr instanceof Error && parseErr.message !== 'Unexpected end of JSON input') {
                if (!rawJson.startsWith('{')) continue;
                throw parseErr;
              }
            }
          }
        }
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const message =
        err instanceof Error && err.message
          ? err.message
          : isAr
            ? 'حدث خطأ أثناء الاتصال بالذكاء الاصطناعي.'
            : 'Error communicating with AI Assistant.';
      setErrorMsg(message);
      onChangeMessages((prev) =>
        prev.filter((m) => !(m.id === assistantId && !m.text)),
      );
    } finally {
      if (isMountedRef.current) {
        setIsStreaming(false);
      }
      abortControllerRef.current = null;
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          handleImageFile(file);
        }
        break;
      }
    }
  };

  const handleSelectSavedSession = (sessionId: string) => {
    if (isStreaming) {
      abortControllerRef.current?.abort();
      setIsStreaming(false);
    }
    setErrorMsg(null);
    stopCamera();
    onSelectSession(sessionId);
    setMobileHistoryOpen(false);
  };

  const handleNewChatClick = () => {
    if (isStreaming) {
      abortControllerRef.current?.abort();
      setIsStreaming(false);
    }
    setErrorMsg(null);
    stopCamera();
    onStartNewChat();
    setMobileHistoryOpen(false);
  };

  const starterQuestions = isAr ? STARTER_QUESTIONS_AR : STARTER_QUESTIONS_EN;

  const renderHistoryPanel = () => (
    <aside
      aria-label={isAr ? 'سجل محادثات الذكاء الاصطناعي' : 'AI Chat History'}
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden transition-colors"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
            {isAr ? 'سجل المحادثات' : 'Saved Conversations'}
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {isAr
              ? sessions.length > 0
                ? formatArabicCount(
                    sessions.length,
                    'محادثة واحدة محفوظة تلقائياً',
                    'محادثتان محفوظتان تلقائياً',
                    'محادثات محفوظة تلقائياً',
                    'محادثة محفوظة تلقائياً',
                  )
                : 'تُحفظ محادثاتك تلقائياً هنا'
              : sessions.length > 0
                ? `${sessions.length} auto-saved chats`
                : 'Your chats auto-save here'}
          </p>
        </div>

        {sessions.length > 0 && (
          <button
            type="button"
            onClick={() => {
              if (!confirmClearAll) {
                setConfirmClearAll(true);
                return;
              }
              setConfirmClearAll(false);
              onClearAllSessions();
            }}
            className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              confirmClearAll
                ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-700 dark:hover:text-rose-300'
            }`}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {confirmClearAll
                ? isAr
                  ? 'تأكيد المسح؟'
                  : 'Confirm?'
                : isAr
                  ? 'مسح السجل'
                  : 'Clear All'}
            </span>
          </button>
        )}
      </div>

      {sessions.length >= 3 && (
        <div className="border-b border-slate-100 dark:border-slate-800 px-3 py-2.5">
          <div className="relative flex items-center">
            <Search
              className={`pointer-events-none absolute h-3.5 w-3.5 text-slate-400 ${
                isAr ? 'right-3' : 'left-3'
              }`}
              aria-hidden="true"
            />
            <input
              type="search"
              value={historyQuery}
              onChange={(e) => setHistoryQuery(e.target.value)}
              placeholder={isAr ? 'ابحث في المحادثات المحفوظة...' : 'Search saved chats...'}
              className={`w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none ${
                isAr ? 'pr-8 pl-3' : 'pl-8 pr-3'
              }`}
            />
          </div>
        </div>
      )}

      <div className="max-h-[380px] lg:max-h-[540px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
        {sessions.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              {isAr ? 'لا توجد محادثات محفوظة بعد' : 'No saved conversations yet'}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              {isAr
                ? 'ابدأ بطرح أي سؤال أو إرسال صورة مكوّن وسيتم حفظ المحادثة تلقائياً للرجوع إليها في أي وقت.'
                : 'Ask any question or send a component photo and it will be saved here automatically.'}
            </p>
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
            {isAr ? 'لا توجد نتائج مطابقة للبحث.' : 'No matching conversations found.'}
          </div>
        ) : (
          filteredSessions.map((session) => {
            const isActive = session.id === activeSessionId;
            const lastMsg = session.messages[session.messages.length - 1];
            const hasImage = session.messages.some((m) => Boolean(m.imageDataUrl));
            const previewText = lastMsg?.text?.trim().replace(/\s+/g, ' ') || '';
            const timeLabel = formatSessionTimestamp(session.updatedAt, isAr);

            return (
              <div
                key={session.id}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 transition-colors ${
                  isActive
                    ? 'bg-blue-50/80 dark:bg-blue-950/40'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectSavedSession(session.id)}
                  className="min-w-0 flex-1 py-1 text-start cursor-pointer"
                >
                  <div className="flex items-center gap-1.5">
                    {hasImage && (
                      <ImageIcon
                        className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`block truncate text-xs font-semibold ${
                        isActive
                          ? 'text-blue-700 dark:text-blue-300'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {session.title}
                    </span>
                  </div>

                  {previewText && (
                    <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {previewText}
                    </p>
                  )}

                  <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                    <span>
                      {isAr
                        ? formatArabicCount(
                            session.messages.length,
                            'رسالة واحدة',
                            'رسالتان',
                            'رسائل',
                            'رسالة',
                          )
                        : `${session.messages.length} msgs`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{timeLabel}</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteSession(session.id)}
                  aria-label={isAr ? 'حذف المحادثة' : 'Delete conversation'}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200/70 dark:hover:bg-slate-700 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer shrink-0"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );

  return (
    <section
      aria-label={isAr ? 'مساعد الإلكترونيات بالذكاء الاصطناعي' : 'AI Electronics Assistant'}
      className="mx-auto max-w-[1200px]"
      onPaste={handlePaste}
    >
      {/* Top Page Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isAr ? (
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{isAr ? 'العودة للحاسبة' : 'Back'}</span>
          </button>

          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white truncate">
              {isAr ? 'مساعد الإلكترونيات الذكي (AI)' : 'AI Electronics Assistant'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {isAr
                ? 'اسأل أي سؤال إلكتروني أو أرسل صورة مكثف أو مقاومة أو دائرة لفحصها وحفظها'
                : 'Ask electronics questions or send component photos with automatic history saving'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileHistoryOpen((prev) => !prev)}
            aria-expanded={mobileHistoryOpen}
            className={`lg:hidden inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mobileHistoryOpen
                ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <History className="h-4 w-4" aria-hidden="true" />
            <span>
              {isAr
                ? `السجل (${sessions.length})`
                : `History (${sessions.length})`}
            </span>
          </button>

          <button
            type="button"
            onClick={handleNewChatClick}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? 'محادثة جديدة' : 'New Chat'}</span>
          </button>
        </div>
      </div>

      {/* Mobile Collapsible Saved History Drawer */}
      {mobileHistoryOpen && (
        <div className="mb-4 lg:hidden">{renderHistoryPanel()}</div>
      )}

      {/* Main Split Workspace: Saved History (4 cols desktop) + Active Conversation (8 cols desktop) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        <div className="hidden lg:block lg:col-span-4">{renderHistoryPanel()}</div>

        <div className="lg:col-span-8">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden transition-colors">
            <div className="min-h-[380px] max-h-[60vh] overflow-y-auto p-4 sm:p-6 space-y-4">
              {messages.length === 0 ? (
                <div className="py-3 space-y-6">
                  <div className="max-w-xl">
                    <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
                      <Bot className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white text-balance">
                      {isAr
                        ? 'كيف يمكنني مساعدتك في الإلكترونيات اليوم؟'
                        : 'How can I help with your electronics today?'}
                    </h2>
                    <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {isAr
                        ? 'يمكنك كتابة سؤالك أو إرفاق صورة لأي مكوّن (مثل مكثف منتفخ، مقاومة، دايود، أو لوحة إلكترونية) وسيتم حفظ المحادثة تلقائياً في السجل.'
                        : 'Type a question or attach a photo of any component (bulging capacitor, resistor, diode, or PCB). Your conversations are saved automatically in history.'}
                    </p>
                  </div>

                  <div>
                    <span className="mb-2.5 block text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {isAr ? 'أسئلة سريعة للتجربة:' : 'Try asking:'}
                    </span>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {starterQuestions.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => void sendMessage(q)}
                          className="min-h-[48px] rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 px-3.5 py-2.5 text-start text-xs leading-relaxed font-medium text-slate-800 dark:text-slate-200 transition-colors hover:border-blue-400 dark:hover:border-blue-600 hover:bg-blue-50/50 dark:hover:bg-blue-950/30 cursor-pointer"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.map((msg) => {
                    const isUser = msg.role === 'user';
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[90%] sm:max-w-[82%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                            isUser
                              ? 'bg-blue-600 text-white'
                              : 'border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          {msg.imageDataUrl && (
                            <div className="mb-2.5 overflow-hidden rounded-lg border border-black/10 dark:border-white/10 bg-black/5">
                              <img
                                src={msg.imageDataUrl}
                                alt={isAr ? 'صورة مرفقة للسؤال' : 'Attached component photo'}
                                referrerPolicy="no-referrer"
                                className="max-h-56 w-auto rounded-lg object-contain"
                              />
                            </div>
                          )}

                          {msg.text ? (
                            <div className="whitespace-pre-wrap break-words text-[13px] sm:text-sm">
                              {isUser ? msg.text : renderFormattedText(msg.text)}
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                              <span>{isAr ? 'جارٍ التحليل وكتابة الإجابة...' : 'Analyzing and typing...'}</span>
                            </div>
                          )}

                          {!isUser && msg.text && (
                            <div className="mt-2.5 flex justify-end border-t border-slate-200/70 dark:border-slate-700/60 pt-2">
                              <button
                                type="button"
                                onClick={() => void handleCopy(msg.id, msg.text)}
                                className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-700 hover:text-slate-800 dark:hover:text-slate-100 cursor-pointer"
                              >
                                {copiedId === msg.id ? (
                                  <>
                                    <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                                    <span>{isAr ? 'تم النسخ' : 'Copied'}</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" aria-hidden="true" />
                                    <span>{isAr ? 'نسخ' : 'Copy'}</span>
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            {/* Live Camera Capture Preview inside AI page */}
            {cameraActive && (
              <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-950 p-3">
                <div className="mx-auto max-w-md overflow-hidden rounded-lg border border-slate-700">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="aspect-video w-full object-cover"
                  />
                  <div className="flex items-center justify-between gap-2 bg-slate-900 px-3 py-2">
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                    >
                      <VideoOff className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isAr ? 'إلغاء' : 'Cancel'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={capturePhoto}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
                    >
                      <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isAr ? 'التقاط وإرفاق' : 'Capture & Attach'}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {(errorMsg || cameraError) && (
              <div className="border-t border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/50 px-4 py-2.5 text-xs text-rose-800 dark:text-rose-200 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                <span>{errorMsg || cameraError}</span>
              </div>
            )}

            {/* Composer Area */}
            <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/80 p-3 sm:p-4">
              {attachedImageUrl && (
                <div className="mb-3 flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 w-fit">
                  <img
                    src={attachedImageUrl}
                    alt={isAr ? 'معاينة الصورة المرفقة' : 'Attached image preview'}
                    referrerPolicy="no-referrer"
                    className="h-14 w-14 rounded object-cover"
                  />
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    {isAr ? 'صورة جاهزة للإرسال' : 'Photo ready to send'}
                  </div>
                  <button
                    type="button"
                    onClick={() => setAttachedImageUrl(null)}
                    aria-label={isAr ? 'إزالة الصورة' : 'Remove photo'}
                    className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}

              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={cameraActive ? stopCamera : startCamera}
                    disabled={isStreaming}
                    aria-label={isAr ? 'تصوير بالكاميرا' : 'Take Photo'}
                    title={isAr ? 'تصوير بالكاميرا' : 'Take Photo'}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Camera className="h-4 w-4" aria-hidden="true" />
                    <span className="sm:hidden">{isAr ? 'كاميرا' : 'Camera'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isStreaming}
                    aria-label={isAr ? 'إرفاق صورة' : 'Attach Photo'}
                    title={isAr ? 'إرفاق صورة' : 'Attach Photo'}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    <span className="sm:hidden">{isAr ? 'صورة' : 'Photo'}</span>
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImageFile(file);
                      e.target.value = '';
                    }}
                  />
                </div>

                <div className="flex flex-1 items-end gap-2">
                  <textarea
                    rows={2}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void sendMessage();
                      }
                    }}
                    placeholder={
                      isAr
                        ? 'اكتب سؤالك هنا (مثلاً: لدي 12 فولت وأريد تحويلها إلى 3 فولت، أو اسأل عن الصورة)...'
                        : 'Type your question (e.g., 12V to 3V conversion, or ask about the photo)...'
                    }
                    className="min-h-[44px] max-h-32 flex-1 resize-y rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                  />

                  <button
                    type="button"
                    onClick={() => void sendMessage()}
                    disabled={isStreaming || (!input.trim() && !attachedImageUrl)}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {isStreaming ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>{isAr ? 'إرسال' : 'Send'}</span>
                  </button>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
                <span>
                  {activeSessionId
                    ? isAr
                      ? 'هذه المحادثة محفوظة تلقائياً في سجل الذكاء الاصطناعي'
                      : 'Conversation auto-saved to AI history'
                    : isAr
                      ? 'تُحفظ المحادثة في السجل تلقائياً بمجرد الإرسال'
                      : 'Chats save automatically once sent'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
