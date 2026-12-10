import React from 'react';
import { RESISTOR_COLORS, ResistorColorId } from '../lib/resistor';

interface ColorChartSectionProps {
  onApplyColor: (colorId: ResistorColorId) => void;
  activeBandLabel: string;
}

export const ColorChartSection: React.FC<ColorChartSectionProps> = ({
  onApplyColor,
  activeBandLabel,
}) => {
  return (
    <section id="color-chart" className="mt-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            جدول أكواد الألوان القياسي
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            المرجع القياسي IEC 60062. يمكنك النقر على أي لون لتطبيقه على النطاق المحدد حالياً ({activeBandLabel}).
          </p>
        </div>
      </div>

      {/* Mobile Tap Cards (no horizontal scroll needed on phones) */}
      <div className="grid grid-cols-2 gap-2.5 sm:hidden">
        {RESISTOR_COLORS.map((color) => (
          <button
            key={`mobile-${color.id}`}
            type="button"
            onClick={() => onApplyColor(color.id)}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3 text-right transition-colors active:bg-slate-50 cursor-pointer min-h-[84px]"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-4 w-5 rounded-sm border shrink-0"
                  style={{
                    backgroundColor: color.hex,
                    borderColor: color.borderHex,
                  }}
                />
                <span className="text-xs font-bold text-slate-900 truncate">
                  {color.nameAr}
                </span>
              </div>
              <span
                dir="ltr"
                className="font-mono text-xs font-semibold text-slate-700 tabular-nums shrink-0"
              >
                {color.digit !== null ? color.digit : '—'}
              </span>
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-1 border-t border-slate-100 pt-2 text-[11px] font-mono tabular-nums text-slate-600">
              <span dir="ltr">{color.multiplierLabel}</span>
              <span dir="ltr" className="text-slate-500">
                {color.toleranceLabel}
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* Desktop / Tablet Technical Table */}
      <div className="hidden sm:block overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full border-collapse text-right text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <th className="px-4 py-3">اللون</th>
              <th className="px-4 py-3">الرقم</th>
              <th className="px-4 py-3">المُضاعِف</th>
              <th className="px-4 py-3">نسبة السماح</th>
              <th className="px-4 py-3">المعامل الحراري</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {RESISTOR_COLORS.map((color) => (
              <tr
                key={color.id}
                onClick={() => onApplyColor(color.id)}
                className="transition-colors hover:bg-slate-50 cursor-pointer"
              >
                <td className="px-4 py-2.5 font-medium text-slate-900">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-4 w-6 rounded-sm border shrink-0"
                      style={{
                        backgroundColor: color.hex,
                        borderColor: color.borderHex,
                      }}
                    />
                    <span>{color.nameAr}</span>
                    <span className="text-xs text-slate-400 font-mono">
                      {color.nameEn}
                    </span>
                  </div>
                </td>
                <td
                  dir="ltr"
                  className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-800"
                >
                  {color.digit !== null ? color.digit : '—'}
                </td>
                <td
                  dir="ltr"
                  className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-800"
                >
                  {color.multiplierLabel}
                </td>
                <td
                  dir="ltr"
                  className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-800"
                >
                  {color.toleranceLabel}
                </td>
                <td
                  dir="ltr"
                  className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600"
                >
                  {color.tcrLabel}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
