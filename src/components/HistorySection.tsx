import React from 'react';
import { Trash2 } from 'lucide-react';
import {
  BandCount,
  BodyFinish,
  COLOR_MAP,
  ResistorColorId,
} from '../lib/resistor';

export interface ResistorHistoryItem {
  id: string;
  bandCount: BandCount;
  bands: ResistorColorId[];
  bodyFinish: BodyFinish;
  kiloOhmsFormatted: string;
  autoValue: string;
  autoUnit: string;
  tolerancePercent: number | null;
  source: 'camera' | 'manual' | 'code' | 'decorative';
  hasFifthBand?: boolean;
  printedCode?: string;
  createdAt: number;
}

interface HistorySectionProps {
  items: ResistorHistoryItem[];
  onRestore: (item: ResistorHistoryItem) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
}

export const HistorySection: React.FC<HistorySectionProps> = ({
  items,
  onRestore,
  onRemove,
  onClearAll,
}) => {
  return (
    <section id="history" className="mt-10">
      <div className="mb-4 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">سجل القياسات</h2>
          <p className="mt-1 text-sm text-slate-600">
            المقاومات التي قمت بفحصها بالكاميرا أو بالألوان أو بالكود المطبوع للرجوع إليها سريعاً.
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>مسح السجل</span>
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-700">
            لا توجد قياسات محفوظة بعد
          </p>
          <p className="mt-1 text-xs text-slate-500">
            عند فحص مقاومة بالكاميرا أو الضغط على «حفظ» ستظهر نتائجك هنا تلقائياً.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const timeStr = new Date(item.createdAt).toLocaleTimeString('ar-EG', {
              hour: '2-digit',
              minute: '2-digit',
            });

            const sourceLabel =
              item.source === 'camera'
                ? 'فحص بالكاميرا'
                : item.source === 'code'
                  ? 'كود مطبوع'
                  : item.source === 'decorative'
                    ? 'مقاومة زخرفية'
                    : 'تحديد يدوي';

            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300"
              >
                <button
                  type="button"
                  onClick={() => onRestore(item)}
                  className="flex-1 text-right cursor-pointer min-w-0"
                >
                  <div className="flex items-baseline gap-2">
                    <span
                      dir="ltr"
                      className="font-mono text-lg font-bold text-slate-900 tabular-nums"
                    >
                      {item.kiloOhmsFormatted} kΩ
                    </span>
                    <span
                      dir="ltr"
                      className="font-mono text-xs text-slate-500 tabular-nums"
                    >
                      ({item.autoValue} {item.autoUnit})
                    </span>
                  </div>

                  {item.source === 'code' && item.printedCode ? (
                    <div className="mt-1.5">
                      <span
                        dir="ltr"
                        className="inline-block rounded bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white"
                      >
                        {item.printedCode}
                      </span>
                    </div>
                  ) : (
                    <div className="mt-1.5 flex items-center gap-1.5">
                      {item.bands.map((colorId, idx) => {
                        const def = COLOR_MAP[colorId];
                        return (
                          <span
                            key={`${item.id}-${idx}`}
                            title={def?.nameAr}
                            className="h-3 w-4 rounded-[2px] border"
                            style={{
                              backgroundColor: def?.hex ?? '#ccc',
                              borderColor: def?.borderHex ?? '#999',
                            }}
                          />
                        );
                      })}
                    </div>
                  )}

                  <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
                    <span>{sourceLabel}</span>
                    {item.tolerancePercent !== null && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>±{item.tolerancePercent}%</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{timeStr}</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  aria-label="حذف من السجل"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-rose-600 cursor-pointer shrink-0"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
