import React from 'react';
import { AlertCircle } from 'lucide-react';
import {
  COMMON_SMD_EXAMPLES,
  PrintedCodeCalculation,
  PrintedCodeError,
} from '../lib/smdCode';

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
  return (
    <div className="space-y-5">
      <div>
        <label
          htmlFor="smd-code-input"
          className="mb-1.5 block text-xs font-semibold text-slate-800"
        >
          اكتب الرقم أو الكود المكتوب على المقاومة
        </label>
        <input
          id="smd-code-input"
          type="text"
          dir="ltr"
          value={codeInput}
          onChange={(e) => onChangeCode(e.target.value)}
          placeholder="103 / 4702 / 4K7 / R22 / 01C"
          className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-center font-mono text-xl font-bold tracking-wider text-slate-900 focus:border-blue-600 focus:outline-none"
          autoComplete="off"
        />
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
          يدعم أكواد SMD الثلاثية (103) والرباعية الدقيقة (4702)، وأكواد R/K/M المطبوعة (4K7، R22، 2M2)، وأكواد EIA-96 الدقيقة (01C).
        </p>
      </div>

      {!result.ok && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <span>{result.error}</span>
        </div>
      )}

      {result.ok && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-600">نظام الكود المكتشف:</span>
            <span className="font-semibold text-slate-900">
              {result.systemLabelAr}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-200/80 pt-2">
            <span className="text-slate-600">التحليل:</span>
            <span dir="ltr" className="font-mono font-semibold text-slate-800 tabular-nums">
              {result.formulaExpression}
            </span>
          </div>
        </div>
      )}

      {/* Quick Examples */}
      <div className="border-t border-slate-200 pt-4">
        <span className="mb-2 block text-xs font-medium text-slate-600">
          أمثلة شائعة على المقاومات (انقر للتجربة)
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
                    ? 'border-blue-600 bg-blue-50 text-blue-950'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span dir="ltr" className="font-mono text-sm font-bold">
                  {ex.code}
                </span>
                <span dir="ltr" className="mt-0.5 font-mono text-[11px] text-slate-500">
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
