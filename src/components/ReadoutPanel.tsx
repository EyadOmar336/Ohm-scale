import React, { useState } from 'react';
import { BookmarkPlus, Check, Copy } from 'lucide-react';
import { useAppSettings } from '../lib/i18n';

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
  const { lang } = useAppSettings();
  const isAr = lang === 'ar';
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
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 transition-colors">
      <div className="mb-4 flex flex-col gap-3 border-b border-slate-100 dark:border-slate-800 pb-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {isAr ? 'القيمة الدقيقة للمقاومة' : 'Exact Resistance Value'}
          </h2>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {readout.subtitleAr}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
          {/* Unit Display Focus Switch */}
          <div className="flex items-center gap-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
            {(
              [
                { id: 'both', label: 'Ω + kΩ' },
                { id: 'kohm', label: isAr ? 'كيلو أوم' : 'kΩ' },
                { id: 'ohm', label: isAr ? 'أوم' : 'Ω' },
              ] as { id: DisplayUnitFocus; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setUnitFocus(opt.id)}
                className={`min-h-[36px] sm:min-h-0 rounded-md px-2.5 py-1.5 sm:py-1 text-xs sm:text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  unitFocus === opt.id
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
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
              className="inline-flex min-h-[40px] sm:min-h-0 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>{isAr ? 'تم النسخ' : 'Copied'}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isAr ? 'نسخ' : 'Copy'}</span>
                </>
              )}
            </button>

            {canSave && (
              <button
                type="button"
                onClick={onSaveToHistory}
                className="inline-flex min-h-[40px] sm:min-h-0 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-100 transition-colors hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {justSaved ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>{isAr ? 'محفوظة' : 'Saved'}</span>
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isAr ? 'حفظ' : 'Save'}</span>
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
          <div className="rounded-lg border border-blue-200 dark:border-blue-900/70 bg-blue-50/50 dark:bg-blue-950/35 p-3.5 sm:p-4 min-w-0">
            <span className="block text-xs font-medium text-blue-900 dark:text-blue-200">
              {isAr ? 'القيمة الدقيقة بالكيلو أوم' : 'Value in Kilo-Ohms'}
            </span>
            <div
              dir="ltr"
              className={`mt-1.5 flex items-baseline gap-1.5 font-mono tabular-nums ${
                isAr ? 'justify-end' : 'justify-start'
              }`}
            >
              <span className="truncate text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {readout.kiloOhmsFormatted}
              </span>
              <span className="text-sm font-semibold text-blue-700 dark:text-blue-400 shrink-0">kΩ</span>
            </div>
            <span className="mt-1 block text-[11px] text-slate-600 dark:text-slate-400">
              {isAr ? 'كيلو أوم مباشر' : 'Direct kΩ reading'}
            </span>
          </div>
        )}

        {/* Exact Ohm Readout */}
        {(unitFocus === 'both' || unitFocus === 'ohm') && (
          <div
            className={`rounded-lg border p-3.5 sm:p-4 min-w-0 ${
              unitFocus === 'ohm'
                ? 'border-blue-200 dark:border-blue-900/70 bg-blue-50/50 dark:bg-blue-950/35'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60'
            }`}
          >
            <span
              className={`block text-xs font-medium ${
                unitFocus === 'ohm'
                  ? 'text-blue-900 dark:text-blue-200'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {isAr ? 'القيمة الدقيقة بالأوم' : 'Exact Value in Ohms'}
            </span>
            <div
              dir="ltr"
              className={`mt-1.5 flex items-baseline gap-1.5 font-mono tabular-nums ${
                isAr ? 'justify-end' : 'justify-start'
              }`}
            >
              <span className="truncate text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {readout.ohmsFormatted}
              </span>
              <span
                className={`text-sm font-semibold shrink-0 ${
                  unitFocus === 'ohm'
                    ? 'text-blue-700 dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Ω
              </span>
            </div>
            <span
              dir="ltr"
              className={`mt-1 block font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums ${
                isAr ? 'text-right' : 'text-left'
              }`}
            >
              {readout.autoValue} {readout.autoUnit}
            </span>
          </div>
        )}

        {/* Tolerance Min-Max Range */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 p-3.5 sm:p-4 min-w-0">
          <span className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            {readout.tolerancePercent !== null
              ? isAr
                ? `المدى الفعلي المقبول (±${readout.tolerancePercent}%)`
                : `Tolerance Range (±${readout.tolerancePercent}%)`
              : isAr
                ? 'ملاحظة القياس'
                : 'Measurement Note'}
          </span>
          {readout.minKiloOhmsFormatted && readout.maxKiloOhmsFormatted ? (
            <>
              <div
                dir="ltr"
                className={`mt-2 font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums break-words ${
                  isAr ? 'text-right' : 'text-left'
                }`}
              >
                {unitFocus === 'ohm'
                  ? `${readout.minOhmsFormatted} – ${readout.maxOhmsFormatted} Ω`
                  : `${readout.minKiloOhmsFormatted} – ${readout.maxKiloOhmsFormatted} kΩ`}
              </div>
              <div
                dir="ltr"
                className={`mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums break-words ${
                  isAr ? 'text-right' : 'text-left'
                }`}
              >
                {unitFocus === 'ohm'
                  ? `${readout.minKiloOhmsFormatted} – ${readout.maxKiloOhmsFormatted} kΩ`
                  : `${readout.minOhmsFormatted} – ${readout.maxOhmsFormatted} Ω`}
              </div>
            </>
          ) : (
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {isAr
                ? 'لم يتضمن الكود حرف نسبة السماح، وتعتمد الدقة على مواصفات القطعة.'
                : 'No tolerance letter included in code; accuracy depends on component spec.'}
            </p>
          )}
        </div>
      </div>

      {/* Exact Calculation Formula Strip */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-3 text-xs text-slate-600 dark:text-slate-400">
        <span>{isAr ? 'معادلة الحساب الدقيق:' : 'Formula:'}</span>
        <span
          dir="ltr"
          className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums break-all"
        >
          {readout.formulaExpression}
        </span>
      </div>
    </div>
  );
};
