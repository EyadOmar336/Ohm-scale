import React from 'react';
import { AlertCircle } from 'lucide-react';
import {
  COMMON_SMD_EXAMPLES,
  PrintedCodeCalculation,
  PrintedCodeError,
} from '../lib/smdCode';
import { useAppSettings } from '../lib/i18n';

interface SmdCodePanelProps {
  codeInput: string;
  onChangeCode: (next: string) => void;
  result: PrintedCodeCalculation | PrintedCodeError;
}

export const SmdCodePanel: React.FC<SmdCodePanelProps> = ({
  codeInput,
  onChangeCode,
  result,
}) => {
  const { lang } = useAppSettings();
  const isAr = lang === 'ar';

  return (
    <div className="space-y-5">
      <div>
        <label
          htmlFor="smd-code-input"
          className="mb-1.5 block text-xs font-semibold text-slate-800 dark:text-slate-100"
        >
          {isAr
            ? 'اكتب الرقم أو الكود المكتوب على المقاومة'
            : 'Enter the Code Printed on the Resistor'}
        </label>
        <input
          id="smd-code-input"
          type="text"
          dir="ltr"
          value={codeInput}
          onChange={(e) => onChangeCode(e.target.value)}
          placeholder="103 / 4702 / 4K7 / R22 / 01C"
          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-3 text-center font-mono text-xl font-bold tracking-wider text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 focus:outline-none"
          autoComplete="off"
        />
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          {isAr
            ? 'يدعم أكواد SMD الثلاثية (103) والرباعية الدقيقة (4702)، وأكواد R/K/M المطبوعة (4K7، R22، 2M2)، وأكواد EIA-96 الدقيقة (01C).'
            : 'Supports 3-digit (103) and 4-digit (4702) SMD codes, R/K/M notation (4K7, R22, 2M2), and EIA-96 precision codes (01C).'}
        </p>
      </div>

      {!result.ok && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/60 p-3 text-xs text-amber-900 dark:text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
          <span>{result.error}</span>
        </div>
      )}

      {result.ok && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-600 dark:text-slate-400">
              {isAr ? 'نظام الكود المكتشف:' : 'Detected System:'}
            </span>
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {result.systemLabelAr}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-200/80 dark:border-slate-700 pt-2">
            <span className="text-slate-600 dark:text-slate-400">
              {isAr ? 'التحليل:' : 'Calculation:'}
            </span>
            <span dir="ltr" className="font-mono font-semibold text-slate-800 dark:text-slate-100 tabular-nums">
              {result.formulaExpression}
            </span>
          </div>
        </div>
      )}

      {/* Quick Examples */}
      <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
        <span className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-300">
          {isAr
            ? 'أمثلة شائعة على المقاومات (انقر للتجربة)'
            : 'Common Printed Codes (Click to Try)'}
        </span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {COMMON_SMD_EXAMPLES.map((ex) => {
            const active = codeInput.trim().toUpperCase() === ex.code;
            return (
              <button
                key={ex.code}
                type="button"
                onClick={() => onChangeCode(ex.code)}
                className={`flex min-h-[52px] flex-col items-center justify-center rounded-lg border px-2.5 py-2 text-center transition-colors cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-950 dark:text-blue-100'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-800 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span dir="ltr" className="font-mono text-sm font-bold">
                  {ex.code}
                </span>
                <span dir="ltr" className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {ex.desc}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
