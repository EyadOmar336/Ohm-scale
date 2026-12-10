import React, { useState } from 'react';
import { BookmarkPlus, Check, Copy } from 'lucide-react';

type DisplayUnitFocus = 'both' | 'kohm' | 'ohm';

export interface UnifiedReadout {
  subtitleAr: string;
  autoValue: string;
  autoUnit: 'Ω' | 'kΩ' | 'MΩ' | 'GΩ';
  kiloOhmsFormatted: string;
  ohmsFormatted: string;
  tolerancePercent: number | null;
  minOhmsFormatted: string | null;
  maxOhmsFormatted: string | null;
  minKiloOhmsFormatted: string | null;
  maxKiloOhmsFormatted: string | null;
  formulaExpression: string;
}

interface ReadoutPanelProps {
  readout: UnifiedReadout;
  onSaveToHistory: () => void;
  justSaved: boolean;
  canSave?: boolean;
}

export const ReadoutPanel: React.FC<ReadoutPanelProps> = ({
  readout,
  onSaveToHistory,
  justSaved,
  canSave = true,
}) => {
  const [copied, setCopied] = useState(false);
  const [unitFocus, setUnitFocus] = useState<DisplayUnitFocus>('both');

  const handleCopy = async () => {
    const tolPart =
      readout.tolerancePercent !== null ? ` ±${readout.tolerancePercent}%` : '';
    const summary = `${readout.ohmsFormatted} Ω (${readout.kiloOhmsFormatted} kΩ)${tolPart}`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="mb-4 flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900">
            القيمة الدقيقة للمقاومة
          </h2>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
            {readout.subtitleAr}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
          {/* Unit Display Focus Switch */}
          <div className="flex items-center gap-0.5 rounded-lg bg-slate-100 p-1">
            {(
              [
                { id: 'both', label: 'Ω + kΩ' },
                { id: 'kohm', label: 'كيلو أوم' },
                { id: 'ohm', label: 'أوم' },
              ] as { id: DisplayUnitFocus; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setUnitFocus(opt.id)}
                className={`min-h-[36px] sm:min-h-0 rounded-md px-2.5 py-1.5 sm:py-1 text-xs sm:text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  unitFocus === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[40px] sm:min-h-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span>تم النسخ</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>نسخ</span>
                </>
              )}
            </button>

            {canSave && (
              <button
                type="button"
                onClick={onSaveToHistory}
                className="inline-flex min-h-[40px] sm:min-h-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {justSaved ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    <span>محفوظة</span>
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>حفظ</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Primary Metrics Grid */}
      <div
        className={`grid grid-cols-1 gap-3 sm:gap-4 ${
          unitFocus === 'both' ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
        }`}
      >
        {/* Kilo-Ohm Readout */}
        {(unitFocus === 'both' || unitFocus === 'kohm') && (
          <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-3.5 sm:p-4 min-w-0">
            <span className="block text-xs font-medium text-blue-900">
              القيمة الدقيقة بالكيلو أوم
            </span>
            <div
              dir="ltr"
              className="mt-1.5 flex items-baseline justify-end gap-1.5 font-mono tabular-nums"
            >
              <span className="truncate text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                {readout.kiloOhmsFormatted}
              </span>
              <span className="text-sm font-semibold text-blue-700 shrink-0">kΩ</span>
            </div>
            <span className="mt-1 block text-[11px] text-slate-600">
              كيلو أوم مباشر
            </span>
          </div>
        )}

        {/* Exact Ohm Readout */}
        {(unitFocus === 'both' || unitFocus === 'ohm') && (
          <div
            className={`rounded-lg border p-3.5 sm:p-4 min-w-0 ${
              unitFocus === 'ohm'
                ? 'border-blue-200 bg-blue-50/50'
                : 'border-slate-200 bg-slate-50/70'
            }`}
          >
            <span
              className={`block text-xs font-medium ${
                unitFocus === 'ohm' ? 'text-blue-900' : 'text-slate-600'
              }`}
            >
              القيمة الدقيقة بالأوم
            </span>
            <div
              dir="ltr"
              className="mt-1.5 flex items-baseline justify-end gap-1.5 font-mono tabular-nums"
            >
              <span className="truncate text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                {readout.ohmsFormatted}
              </span>
              <span
                className={`text-sm font-semibold shrink-0 ${
                  unitFocus === 'ohm' ? 'text-blue-700' : 'text-slate-500'
                }`}
              >
                Ω
              </span>
            </div>
            <span
              dir="ltr"
              className="mt-1 block text-right font-mono text-[11px] text-slate-500 tabular-nums"
            >
              {readout.autoValue} {readout.autoUnit}
            </span>
          </div>
        )}

        {/* Tolerance Min-Max Range */}
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 sm:p-4 min-w-0">
          <span className="block text-xs font-medium text-slate-600">
            {readout.tolerancePercent !== null
              ? `المدى الفعلي المقبول (±${readout.tolerancePercent}%)`
              : 'ملاحظة القياس'}
          </span>
          {readout.minKiloOhmsFormatted && readout.maxKiloOhmsFormatted ? (
            <>
              <div
                dir="ltr"
                className="mt-2 font-mono text-sm font-semibold text-slate-900 tabular-nums text-right break-words"
              >
                {unitFocus === 'ohm'
                  ? `${readout.minOhmsFormatted} – ${readout.maxOhmsFormatted} Ω`
                  : `${readout.minKiloOhmsFormatted} – ${readout.maxKiloOhmsFormatted} kΩ`}
              </div>
              <div
                dir="ltr"
                className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums text-right break-words"
              >
                {unitFocus === 'ohm'
                  ? `${readout.minKiloOhmsFormatted} – ${readout.maxKiloOhmsFormatted} kΩ`
                  : `${readout.minOhmsFormatted} – ${readout.maxOhmsFormatted} Ω`}
              </div>
            </>
          ) : (
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              لم يتضمن الكود حرف نسبة السماح، وتعتمد الدقة على نوع القطعة المطبوعة.
            </p>
          )}
        </div>
      </div>

      {/* Exact Calculation Formula Strip */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
        <span>معادلة الحساب الدقيق:</span>
        <span
          dir="ltr"
          className="font-mono font-semibold text-slate-800 tabular-nums break-all"
        >
          {readout.formulaExpression}
        </span>
      </div>
    </div>
  );
};
