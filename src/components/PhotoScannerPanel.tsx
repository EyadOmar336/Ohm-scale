import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
  RotateCw,
  Upload,
  VideoOff,
  X,
} from 'lucide-react';
import { BandCount, BodyFinish, ResistorColorId } from '../lib/resistor';

export interface AnalysisResultPayload {
  resistorDetected: boolean;
  bandCount: BandCount;
  isFusibleFiveBand?: boolean;
  bands: ResistorColorId[];
  bodyType: BodyFinish;
  confidence: 'high' | 'medium' | 'low';
  noteAr: string;
}

interface PhotoScannerPanelProps {
  onDetected: (result: AnalysisResultPayload) => void;
}

export const PhotoScannerPanel: React.FC<PhotoScannerPanelProps> = ({
  onDetected,
}) => {
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [previewMimeType, setPreviewMimeType] = useState<string>('image/jpeg');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<AnalysisResultPayload | null>(null);
  const [dragOver, setDragOver] = useState(false);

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
        // Ignore AbortError when media is paused or removed from DOM before playback starts
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        if (isMountedRef.current) {
          setCameraError('تعذر تشغيل بث الكاميرا في المتصفح.');
        }
      });
    }
  }, [cameraActive]);

  const startCamera = async () => {
    setCameraError(null);
    setAnalysisError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'المتصفح الحالي لا يدعم الوصول المباشر للكاميرا. يمكنك رفع صورة من الجهاز بدلاً من ذلك.',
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
          'تعذر فتح الكاميرا (قد تكون الصلاحية مرفوضة أو لا توجد كاميرا متصلة). يمكنك رفع صورة المقاومة مباشرة.',
        );
        setCameraActive(false);
      }
    }
  };

  const captureFromVideo = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const canvas = document.createElement('canvas');
    const maxDim = 1280;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    setPreviewDataUrl(dataUrl);
    setPreviewMimeType('image/jpeg');
    setLastResult(null);
    setAnalysisError(null);
    stopCamera();
    void runAnalysis(dataUrl, 'image/jpeg');
  };

  const loadImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setAnalysisError('يرجى اختيار ملف صورة صالح (JPG أو PNG أو WEBP).');
      return;
    }
    stopCamera();
    setAnalysisError(null);
    setLastResult(null);

    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      // Downscale very large phone photos to keep upload fast & crisp
      const img = new Image();
      img.onload = () => {
        const maxDim = 1400;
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
        const compressed = canvas.toDataURL('image/jpeg', 0.92);
        setPreviewDataUrl(compressed);
        setPreviewMimeType('image/jpeg');
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  };

  const rotatePreview90 = () => {
    if (!previewDataUrl) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.height;
      canvas.height = img.width;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);
      const rotated = canvas.toDataURL('image/jpeg', 0.92);
      setPreviewDataUrl(rotated);
      setPreviewMimeType('image/jpeg');
    };
    img.src = previewDataUrl;
  };

  const runAnalysis = async (dataUrlOverride?: string, mimeOverride?: string) => {
    const targetDataUrl = dataUrlOverride || previewDataUrl;
    const targetMime = mimeOverride || previewMimeType;
    if (!targetDataUrl) return;

    setIsAnalyzing(true);
    setAnalysisError(null);
    setLastResult(null);

    try {
      const res = await fetch('/api/analyze-resistor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: targetDataUrl,
          mimeType: targetMime,
        }),
      });

      const data = (await res.json()) as Partial<AnalysisResultPayload> & {
        error?: string;
      };

      if (!res.ok) {
        setAnalysisError(
          data.error || 'تعذر تحليل الصورة. تأكد من الإضاءة وحاول مرة أخرى.',
        );
        return;
      }

      const payload: AnalysisResultPayload = {
        resistorDetected: Boolean(data.resistorDetected),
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
        noteAr: data.noteAr || '',
      };

      setLastResult(payload);
      if (payload.resistorDetected && payload.bands.length >= 4) {
        onDetected(payload);
      }
    } catch {
      setAnalysisError('حدث خطأ في الاتصال بالخادم أثناء تحليل الصورة.');
    } finally {
      setIsAnalyzing(false);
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
    [],
  );

  const confidenceLabel = (conf: 'high' | 'medium' | 'low') => {
    if (conf === 'high') return 'دقة قراءة عالية';
    if (conf === 'medium') return 'دقة قراءة متوسطة';
    return 'دقة قراءة منخفضة';
  };

  return (
    <div className="space-y-4" onPaste={handlePaste}>
      <p className="text-xs leading-relaxed text-slate-600">
        صوّر المقاومة أفقياً على خلفية فاتحة وبإضاءة واضحة، أو ارفع صورة لها وسيتم التعرف على الألوان وحساب القيمة بالكيلو أوم تلقائياً.
      </p>

      {/* Action buttons for Camera / Upload */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={cameraActive ? stopCamera : startCamera}
          className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            cameraActive
              ? 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'
              : 'border-blue-600 bg-blue-600 text-white hover:bg-blue-700'
          }`}
        >
          {cameraActive ? (
            <>
              <VideoOff className="h-4 w-4" aria-hidden="true" />
              <span>إغلاق الكاميرا</span>
            </>
          ) : (
            <>
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>فتح الكاميرا</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 cursor-pointer whitespace-nowrap"
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          <span>رفع صورة</span>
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
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <span>{cameraError}</span>
        </div>
      )}

      {/* Live Camera Viewfinder */}
      {cameraActive && (
        <div className="overflow-hidden rounded-lg border border-slate-300 bg-slate-950">
          <div className="relative aspect-[4/3] sm:aspect-video w-full">
            <video
              ref={videoRef}
              playsInline
              muted
              className="h-full w-full object-cover"
            />
            {/* Optical resistor alignment reticle */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="h-16 w-4/5 max-w-[280px] rounded-md border-2 border-dashed border-white/85 bg-black/15 flex items-center justify-center">
                <span className="text-[11px] font-medium text-white drop-shadow">
                  ضع المقاومة أفقياً داخل الإطار
                </span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 px-3 py-2.5">
            <span className="text-[11px] text-slate-300">
              اقترب بوضوح مع تجنب الانعكاس القوي
            </span>
            <button
              type="button"
              onClick={captureFromVideo}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer whitespace-nowrap"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>التقاط وتحليل</span>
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
              ? 'border-blue-500 bg-blue-50/70'
              : 'border-slate-300 bg-slate-50 hover:border-slate-400 hover:bg-slate-100/70'
          }`}
        >
          <Upload className="mb-2 h-6 w-6 text-slate-400" aria-hidden="true" />
          <span className="text-xs font-semibold text-slate-700">
            اسحب صورة المقاومة هنا أو انقر للاختيار
          </span>
          <span className="mt-1 text-[11px] text-slate-500">
            يدعم الكاميرا المباشرة، رفع الملفات، أو اللصق السريع (Ctrl+V)
          </span>
        </div>
      )}

      {/* Preview Image & Analyze Button */}
      {!cameraActive && previewDataUrl && (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <div className="relative overflow-hidden rounded-md border border-slate-200 bg-white">
            <img
              src={previewDataUrl}
              alt="معاينة المقاومة المراد فحصها"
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
              aria-label="إزالة الصورة"
              className="absolute top-2 left-2 rounded-md bg-slate-900/75 p-1.5 text-white transition-colors hover:bg-slate-900 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={rotatePreview90}
              disabled={isAnalyzing}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>تدوير 90°</span>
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
                  <span>جاري قراءة الألوان...</span>
                </>
              ) : (
                <>
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>قراءة قيمة المقاومة</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Analysis Error */}
      {analysisError && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <div className="flex items-start gap-2 min-w-0 flex-1">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{analysisError}</span>
          </div>
          {previewDataUrl && (
            <button
              type="button"
              onClick={() => void runAnalysis()}
              disabled={isAnalyzing}
              className="min-h-[36px] rounded-md border border-rose-300 bg-white px-3 py-1 text-xs font-semibold text-rose-800 hover:bg-rose-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              إعادة المحاولة
            </button>
          )}
        </div>
      )}

      {/* Analysis Feedback */}
      {lastResult && (
        <div
          className={`rounded-lg border p-3 text-xs ${
            lastResult.resistorDetected
              ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
              : 'border-amber-200 bg-amber-50 text-amber-950'
          }`}
        >
          <div className="mb-1 flex items-center gap-1.5 font-semibold">
            {lastResult.resistorDetected ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 text-amber-700 shrink-0" aria-hidden="true" />
            )}
            <span>
              {lastResult.resistorDetected
                ? `تم التعرف على مقاومة ${lastResult.bandCount} نطاقات · ${confidenceLabel(lastResult.confidence)}`
                : 'لم يتم رصد مقاومة واضحة'}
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
