import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Camera,
  CheckCircle2,
  Loader2,
  RotateCw,
  Upload,
  VideoOff,
  X,
} from 'lucide-react';
import { BandCount, BodyFinish, ResistorColorId } from '../lib/resistor';
import { useAppSettings } from '../lib/i18n';
import {
  AnalysisResultPayload,
  ackScanJobsOnServer,
  removeCompletedScansFromIdb,
  requestAndEnableNotifications,
  startResilientResistorScan,
} from '../lib/scanStore';

export type { AnalysisResultPayload };

interface PhotoScannerPanelProps {
  onDetected: (result: AnalysisResultPayload, jobId?: string) => void;
}

export const PhotoScannerPanel: React.FC<PhotoScannerPanelProps> = ({
  onDetected,
}) => {
  const { lang } = useAppSettings();
  const isAr = lang === 'ar';

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [previewMimeType, setPreviewMimeType] = useState<string>('image/jpeg');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<AnalysisResultPayload | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(
    () =>
      typeof window !== 'undefined' && 'Notification' in window
        ? Notification.permission
        : 'unsupported',
  );
  const [enablingNotif, setEnablingNotif] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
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
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        if (isMountedRef.current) {
          setCameraError(
            isAr
              ? 'تعذر تشغيل بث الكاميرا في المتصفح.'
              : 'Could not start camera preview in browser.',
          );
        }
      });
    }
  }, [cameraActive, isAr]);

  const startCamera = async () => {
    setCameraError(null);
    setAnalysisError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        isAr
          ? 'المتصفح الحالي لا يدعم الوصول المباشر للكاميرا. يمكنك رفع صورة من الجهاز بدلاً من ذلك.'
          : 'This browser does not support direct camera access. You can upload an image instead.',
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
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;
      setPreviewDataUrl(null);
      setLastResult(null);
      setCameraActive(true);
    } catch {
      if (isMountedRef.current) {
        setCameraError(
          isAr
            ? 'تعذر فتح الكاميرا (قد تكون الصلاحية مرفوضة أو لا توجد كاميرا متصلة). يمكنك رفع صورة المقاومة مباشرة.'
            : 'Could not open camera (permission denied or no camera available). You can upload a photo directly.',
        );
        setCameraActive(false);
      }
    }
  };

  const captureFromVideo = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const canvas = document.createElement('canvas');
    const maxDim = 768;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
    setPreviewDataUrl(dataUrl);
    setPreviewMimeType('image/jpeg');
    setLastResult(null);
    setAnalysisError(null);
    stopCamera();
    void runAnalysis(dataUrl, 'image/jpeg');
  };

  const loadImageFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setAnalysisError(
        isAr
          ? 'يرجى اختيار ملف صورة صالح (JPG أو PNG أو WEBP).'
          : 'Please choose a valid image file (JPG, PNG, or WEBP).',
      );
      return;
    }
    stopCamera();
    setAnalysisError(null);
    setLastResult(null);

    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        const maxDim = 800;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setPreviewDataUrl(rawUrl);
          setPreviewMimeType(file.type || 'image/jpeg');
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.78);
        setPreviewDataUrl(compressed);
        setPreviewMimeType('image/jpeg');
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  }, [isAr, stopCamera]);

  const rotatePreview90 = () => {
    if (!previewDataUrl) return;
    const img = new Image();
    img.onload = () => {
      const maxDim = 800;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.height * scale);
      canvas.height = Math.round(img.width * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(
        img,
        (-img.width * scale) / 2,
        (-img.height * scale) / 2,
        img.width * scale,
        img.height * scale,
      );
      const rotated = canvas.toDataURL('image/jpeg', 0.8);
      setPreviewDataUrl(rotated);
      setPreviewMimeType('image/jpeg');
    };
    img.src = previewDataUrl;
  };

  const handleEnableNotifications = async () => {
    setEnablingNotif(true);
    try {
      const res = await requestAndEnableNotifications(lang);
      if (isMountedRef.current) {
        setNotifPermission(
          typeof window !== 'undefined' && 'Notification' in window
            ? Notification.permission
            : res.granted
              ? 'granted'
              : 'denied',
        );
      }
    } finally {
      if (isMountedRef.current) {
        setEnablingNotif(false);
      }
    }
  };

  const runAnalysis = async (dataUrlOverride?: string, mimeOverride?: string) => {
    const targetDataUrl = dataUrlOverride || previewDataUrl;
    const targetMime = mimeOverride || previewMimeType;
    if (!targetDataUrl) return;

    const jobId = `scan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setIsAnalyzing(true);
    setAnalysisError(null);
    setLastResult(null);

    try {
      const data = await startResilientResistorScan({
        jobId,
        imageBase64: targetDataUrl,
        mimeType: targetMime,
        lang,
      });

      const payload: AnalysisResultPayload = {
        resistorDetected: Boolean(data.resistorDetected),
        resistorKind: data.resistorKind === 'smd' ? 'smd' : 'bands',
        printedCode: typeof data.printedCode === 'string' ? data.printedCode.trim() : '',
        bandCount:
          data.bandCount === 5 || data.bandCount === 6 ? data.bandCount : 4,
        isFusibleFiveBand: Boolean(data.isFusibleFiveBand),
        bands: Array.isArray(data.bands) ? (data.bands as ResistorColorId[]) : [],
        bodyType:
          data.bodyType === 'blue' ||
          data.bodyType === 'green' ||
          data.bodyType === 'white' ||
          data.bodyType === 'grey'
            ? data.bodyType
            : 'beige',
        confidence:
          data.confidence === 'high' ||
          data.confidence === 'medium' ||
          data.confidence === 'low'
            ? data.confidence
            : 'medium',
        ohms: data.ohms,
        noteAr: data.noteAr || '',
      };

      if (isMountedRef.current) {
        setLastResult(payload);
      }
      const isValidDetection =
        payload.resistorDetected &&
        (payload.resistorKind === 'smd'
          ? Boolean(payload.printedCode)
          : payload.bands.length >= 4);
      if (isValidDetection) {
        onDetected(payload, jobId);
        void removeCompletedScansFromIdb([jobId]);
        void ackScanJobsOnServer([jobId]);
      }
    } catch (err: unknown) {
      if (isMountedRef.current) {
        const message = err instanceof Error ? err.message : '';
        setAnalysisError(
          message && message !== 'Analysis failed'
            ? message
            : isAr
              ? 'حدث خطأ في الاتصال بالخادم أثناء تحليل الصورة.'
              : 'Network error while analyzing image.',
        );
      }
    } finally {
      if (isMountedRef.current) {
        setIsAnalyzing(false);
      }
    }
  };

  const handlePaste = useCallback(
    (e: React.ClipboardEvent<HTMLDivElement>) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) loadImageFile(file);
          break;
        }
      }
    },
    [loadImageFile],
  );

  const confidenceLabel = (conf: 'high' | 'medium' | 'low') => {
    if (isAr) {
      if (conf === 'high') return 'دقة قراءة عالية';
      if (conf === 'medium') return 'دقة قراءة متوسطة';
      return 'دقة قراءة منخفضة';
    }
    if (conf === 'high') return 'High confidence';
    if (conf === 'medium') return 'Medium confidence';
    return 'Low confidence';
  };

  return (
    <div className="space-y-4" onPaste={handlePaste}>
      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
        {isAr
          ? 'صوّر المقاومة أفقياً على خلفية فاتحة وبإضاءة واضحة (أو قرّب الكاميرا من كود مقاومة الـ SMD المطبوع)، وسيتم التعرف على الألوان أو الكود وحساب القيمة تلقائياً.'
          : 'Take a clear photo of a color-banded resistor or a printed SMD resistor chip to detect its bands or printed code automatically.'}
      </p>

      {notifPermission === 'default' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/40 px-3 py-2 text-xs">
          <div className="flex items-center gap-2 text-blue-900 dark:text-blue-200 min-w-0 flex-1">
            <Bell className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <span className="leading-snug">
              {isAr
                ? 'فعّل الإشعارات ليصلك تنبيه عند انتهاء الفحص حتى لو أغلقت التطبيق، مع تذكير يومي.'
                : 'Enable notifications to get alerted when a scan finishes even if closed, plus a daily check reminder.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void handleEnableNotifications()}
            disabled={enablingNotif}
            className="rounded-md bg-blue-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {enablingNotif
              ? isAr
                ? 'جارٍ التفعيل...'
                : 'Enabling...'
              : isAr
                ? 'تفعيل الإشعارات'
                : 'Enable Alerts'}
          </button>
        </div>
      )}

      {/* Action buttons for Camera / Upload */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={cameraActive ? stopCamera : startCamera}
          className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            cameraActive
              ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-900/60'
              : 'border-blue-600 bg-blue-600 text-white hover:bg-blue-700'
          }`}
        >
          {cameraActive ? (
            <>
              <VideoOff className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? 'إغلاق الكاميرا' : 'Close Camera'}</span>
            </>
          ) : (
            <>
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? 'فتح الكاميرا' : 'Open Camera'}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span>{isAr ? 'رفع صورة' : 'Upload Photo'}</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) loadImageFile(file);
            e.target.value = '';
          }}
        />
      </div>

      {cameraError && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/60 p-3 text-xs text-amber-900 dark:text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
          <span>{cameraError}</span>
        </div>
      )}

      {/* Live Camera Viewfinder */}
      {cameraActive && (
        <div className="overflow-hidden rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-950">
          <div className="relative aspect-[4/3] sm:aspect-video w-full">
            <video
              ref={videoRef}
              playsInline
              muted
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="h-16 w-4/5 max-w-[280px] rounded-md border-2 border-dashed border-white/85 bg-black/15 flex items-center justify-center">
                <span className="text-[11px] font-medium text-white drop-shadow">
                  {isAr ? 'ضع المقاومة أفقياً داخل الإطار' : 'Align resistor horizontally inside frame'}
                </span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 px-3 py-2.5">
            <span className="text-[11px] text-slate-300">
              {isAr ? 'قرّب الكاميرا بوضوح وتجنّب الانعكاس القوي' : 'Get close clearly and avoid glare'}
            </span>
            <button
              type="button"
              onClick={captureFromVideo}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer whitespace-nowrap"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? 'التقاط وتحليل' : 'Capture & Scan'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Drag & Drop / Preview Box */}
      {!cameraActive && !previewDataUrl && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const file = e.dataTransfer.files?.[0];
            if (file) loadImageFile(file);
          }}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-4 py-8 text-center transition-colors ${
            dragOver
              ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/40'
              : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 hover:border-slate-400 dark:hover:border-slate-600 hover:bg-slate-100/70 dark:hover:bg-slate-800'
          }`}
        >
          <Upload className="mb-2 h-6 w-6 text-slate-400" aria-hidden="true" />
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            {isAr
              ? 'اسحب صورة المقاومة هنا أو انقر للاختيار'
              : 'Drag a resistor photo here or tap to select'}
          </span>
          <span className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {isAr
              ? 'يدعم التصوير المباشر بالكاميرا، أو رفع الملفات، أو اللصق السريع (Ctrl+V)'
              : 'Supports live camera, file upload, or clipboard paste (Ctrl+V)'}
          </span>
        </div>
      )}

      {/* Preview Image & Analyze Button */}
      {!cameraActive && previewDataUrl && (
        <div className="space-y-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3">
          <div className="relative overflow-hidden rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950">
            <img
              src={previewDataUrl}
              alt={isAr ? 'معاينة المقاومة المراد فحصها' : 'Resistor photo preview'}
              referrerPolicy="no-referrer"
              className="mx-auto max-h-56 w-full object-contain"
            />
            <button
              type="button"
              onClick={() => {
                setPreviewDataUrl(null);
                setLastResult(null);
                setAnalysisError(null);
              }}
              aria-label={isAr ? 'إزالة الصورة' : 'Remove photo'}
              className={`absolute top-2 ${isAr ? 'left-2' : 'right-2'} rounded-md bg-slate-900/75 p-1.5 text-white transition-colors hover:bg-slate-900 cursor-pointer`}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={rotatePreview90}
              disabled={isAnalyzing}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isAr ? 'تدوير 90°' : 'Rotate 90°'}</span>
            </button>

            <button
              type="button"
              onClick={() => void runAnalysis()}
              disabled={isAnalyzing}
              className="flex-1 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>{isAr ? 'جارٍ قراءة المقاومة...' : 'Analyzing resistor...'}</span>
                </>
              ) : (
                <>
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>{isAr ? 'قراءة قيمة المقاومة' : 'Read Resistor Value'}</span>
                </>
              )}
            </button>
          </div>

          {isAnalyzing && (
            <p className="text-[11px] leading-relaxed text-blue-700 dark:text-blue-300">
              {isAr
                ? 'يستمر الفحص في الخلفية حتى عند إغلاق الموقع أو التطبيق، وسيُحفَظ القياس في السجل ويصلك إشعار فور الانتهاء.'
                : 'Verification continues in the background even if you close the app; the resistor will be saved and notified once complete.'}
            </p>
          )}
        </div>
      )}

      {/* Analysis Error */}
      {analysisError && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/50 p-3 text-xs text-rose-800 dark:text-rose-200">
          <div className="flex items-start gap-2 min-w-0 flex-1">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
            <span>{analysisError}</span>
          </div>
          {previewDataUrl && (
            <button
              type="button"
              onClick={() => void runAnalysis()}
              disabled={isAnalyzing}
              className="min-h-[36px] rounded-md border border-rose-300 dark:border-rose-700 bg-white dark:bg-slate-900 px-3 py-1 text-xs font-semibold text-rose-800 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-900/40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAr ? 'إعادة المحاولة' : 'Retry'}
            </button>
          )}
        </div>
      )}

      {/* Analysis Feedback */}
      {lastResult && (
        <div
          className={`rounded-lg border p-3 text-xs ${
            lastResult.resistorDetected
              ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-100'
              : 'border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/50 text-amber-950 dark:text-amber-100'
          }`}
        >
          <div className="mb-1 flex items-center gap-1.5 font-semibold">
            {lastResult.resistorDetected ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 text-amber-700 dark:text-amber-400 shrink-0" aria-hidden="true" />
            )}
            <span>
              {lastResult.resistorDetected
                ? lastResult.resistorKind === 'smd' && lastResult.printedCode
                  ? isAr
                    ? `تم التعرف على كود SMD (${lastResult.printedCode}) · ${confidenceLabel(lastResult.confidence)}`
                    : `Detected SMD code (${lastResult.printedCode}) · ${confidenceLabel(lastResult.confidence)}`
                  : isAr
                    ? `تم التعرف على مقاومة ${lastResult.bandCount} نطاقات · ${confidenceLabel(lastResult.confidence)}`
                    : `Detected ${lastResult.bandCount}-band resistor · ${confidenceLabel(lastResult.confidence)}`
                : isAr
                  ? 'لم يتم رصد مقاومة واضحة'
                  : 'No resistor clearly detected'}
            </span>
          </div>
          {lastResult.noteAr && (
            <p className="leading-relaxed opacity-90">{lastResult.noteAr}</p>
          )}
        </div>
      )}
    </div>
  );
};
