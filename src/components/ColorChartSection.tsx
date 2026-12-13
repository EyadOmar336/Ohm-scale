import React from 'react';
import { RESISTOR_COLORS, ResistorColorId } from '../lib/resistor';
import { getColorLabel, useAppSettings } from '../lib/i18n';

interface ColorChartSectionProps {
  onApplyColor: (colorId: ResistorColorId) => void;
  activeBandLabel: string;
}

export const ColorChartSection: React.FC<ColorChartSectionProps> = ({
  onApplyColor,
  activeBandLabel,
}) => {
  const { lang } = useAppSettings();
  const isAr = lang === 'ar';

  return (
    <section id="color-chart" className="mt-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            {isAr ? 'جدول أكواد الألوان القياسي' : 'Standard Resistor Color Chart'}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isAr
              ? `المرجع القياسي IEC 60062. يمكنك النقر على أي لون لتطبيقه على النطاق المحدد حالياً (${activeBandLabel}).`
              : `IEC 60062 reference. Click any color to apply it to the active band (${activeBandLabel}).`}
          </p>
        </div>
      </div>

      {/* Mobile Tap Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:hidden">
        {RESISTOR_COLORS.map((color) => (
          <button
            key={`mobile-${color.id}`}
            type="button"
            onClick={() => onApplyColor(color.id)}
            className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-start transition-colors active:bg-slate-50 dark:active:bg-slate-800 cursor-pointer min-h-[84px]"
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
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                  {getColorLabel(color, lang)}
                </span>
              </div>
              <span
                dir="ltr"
                className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums shrink-0"
              >
                {color.digit !== null ? color.digit : '—'}
              </span>
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-1 border-t border-slate-100 dark:border-slate-800 pt-2 text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400">
              <span dir="ltr">{color.multiplierLabel}</span>
              <span dir="ltr" className="text-slate-500 dark:text-slate-400">
                {color.toleranceLabel}
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* Desktop / Tablet Technical Table */}
      <div className="hidden sm:block overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <table className="w-full border-collapse text-start text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <th className="px-4 py-3 text-start">{isAr ? 'اللون' : 'Color'}</th>
              <th className="px-4 py-3 text-start">{isAr ? 'الرقم' : 'Digit'}</th>
              <th className="px-4 py-3 text-start">{isAr ? 'المُضاعِف' : 'Multiplier'}</th>
              <th className="px-4 py-3 text-start">{isAr ? 'نسبة السماح' : 'Tolerance'}</th>
              <th className="px-4 py-3 text-start">{isAr ? 'المعامل الحراري' : 'TCR'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {RESISTOR_COLORS.map((color) => (
              <tr
                key={color.id}
                onClick={() => onApplyColor(color.id)}
                className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
              >
                <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-4 w-6 rounded-sm border shrink-0"
                      style={{
                        backgroundColor: color.hex,
                        borderColor: color.borderHex,
                      }}
                    />
                    <span>{getColorLabel(color, lang)}</span>
                    {isAr && (
                      <span className="text-xs text-slate-400 dark:text-slate-500 font-mono">
                        {color.nameEn}
                      </span>
                    )}
                  </div>
                </td>
                <td
                  dir="ltr"
                  className={`px-4 py-2.5 font-mono tabular-nums text-slate-800 dark:text-slate-200 ${
                    isAr ? 'text-right' : 'text-left'
                  }`}
                >
                  {color.digit !== null ? color.digit : '—'}
                </td>
                <td
                  dir="ltr"
                  className={`px-4 py-2.5 font-mono tabular-nums text-slate-800 dark:text-slate-200 ${
                    isAr ? 'text-right' : 'text-left'
                  }`}
                >
                  {color.multiplierLabel}
                </td>
                <td
                  dir="ltr"
                  className={`px-4 py-2.5 font-mono tabular-nums text-slate-800 dark:text-slate-200 ${
                    isAr ? 'text-right' : 'text-left'
                  }`}
                >
                  {color.toleranceLabel}
                </td>
                <td
                  dir="ltr"
                  className={`px-4 py-2.5 font-mono tabular-nums text-slate-600 dark:text-slate-400 ${
                    isAr ? 'text-right' : 'text-left'
                  }`}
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
