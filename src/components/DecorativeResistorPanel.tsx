import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  COLOR_MAP,
  DECORATIVE_PRESETS,
  FIFTH_SPECIAL_BAND_LABELS,
  RESISTOR_COLORS,
  ResistorColorId,
  getValidColorsForRole,
} from '../lib/resistor';

interface DecorativeResistorPanelProps {
  bands: ResistorColorId[];
  hasFifthBand: boolean;
  bodyFinish: 'white' | 'grey';
  activeBandIndex: number;
  onToggleFifthBand: (enabled: boolean) => void;
  onChangeBodyFinish: (finish: 'white' | 'grey') => void;
  onSelectBandIndex: (index: number) => void;
  onChangeBandColor: (index: number, color: ResistorColorId) => void;
  onApplyPreset: (
    bands: ResistorColorId[],
    hasFifthBand: boolean,
    bodyFinish: 'white' | 'grey',
  ) => void;
}

const FIFTH_BAND_COLORS: ResistorColorId[] = [
  'black',
  'white',
  'blue',
  'yellow',
  'red',
];

export const DecorativeResistorPanel: React.FC<
  DecorativeResistorPanelProps
> = ({
  bands,
  hasFifthBand,
  bodyFinish,
  activeBandIndex,
  onToggleFifthBand,
  onChangeBodyFinish,
  onSelectBandIndex,
  onChangeBandColor,
  onApplyPreset,
}) => {
  const [autoAdvance, setAutoAdvance] = useState(true);

  const slotCount = hasFifthBand ? 5 : 4;
  const clampedIdx = Math.min(activeBandIndex, slotCount - 1);

  const roles = hasFifthBand
    ? [
        { labelAr: 'الرقم الأول', type: 'digit1' as const },
        { labelAr: 'الرقم الثاني', type: 'digit2' as const },
        { labelAr: 'المُضاعِف', type: 'multiplier' as const },
        { labelAr: 'نسبة السماح', type: 'tolerance' as const },
        { labelAr: 'النطاق الفيوزي', type: 'fifth' as const },
      ]
    : [
        { labelAr: 'الرقم الأول', type: 'digit1' as const },
        { labelAr: 'الرقم الثاني', type: 'digit2' as const },
        { labelAr: 'المُضاعِف', type: 'multiplier' as const },
        { labelAr: 'نسبة السماح', type: 'tolerance' as const },
      ];

  const activeRole = roles[clampedIdx];
  const currentColorId = bands[clampedIdx] ?? 'yellow';

  const validColors =
    activeRole.type === 'fifth'
      ? RESISTOR_COLORS.filter((c) => FIFTH_BAND_COLORS.includes(c.id))
      : getValidColorsForRole(activeRole.type);

  const getRoleDetail = (colorId: ResistorColorId): string => {
    const def = COLOR_MAP[colorId];
    switch (activeRole.type) {
      case 'digit1':
      case 'digit2':
        return String(def.digit ?? '');
      case 'multiplier':
        return def.multiplierLabel;
      case 'tolerance':
        return def.toleranceLabel;
      case 'fifth':
        if (colorId === 'black') return 'فيوزية';
        if (colorId === 'white') return 'غير حثية';
        if (colorId === 'blue') return 'موثوقية';
        if (colorId === 'yellow') return 'نبضية';
        return 'حرارية';
    }
  };

  const handlePickColor = (colorId: ResistorColorId) => {
    onChangeBandColor(clampedIdx, colorId);
    if (autoAdvance && clampedIdx < slotCount - 1) {
      onSelectBandIndex(clampedIdx + 1);
    }
  };

  return (
    <div className="space-y-5">
      <p className="text-xs leading-relaxed text-slate-600">
        مخصصة للمقاومات الخزفية والفيوزية ذات الجسم الأبيض أو الرمادي (مثل دوائر الباور والشاشات)، حيث يأتي النطاق الثالث ذهبياً أو فضياً مع نطاق خامس أسود أو أبيض في النهاية.
      </p>

      {/* Band Count & Body Color */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <span className="mb-1.5 block text-xs font-medium text-slate-600">
            نظام النطاقات
          </span>
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => onToggleFifthBand(true)}
              className={`min-h-[40px] sm:min-h-0 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                hasFifthBand
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              5 نطاقات (فيوزية)
            </button>
            <button
              type="button"
              onClick={() => onToggleFifthBand(false)}
              className={`min-h-[40px] sm:min-h-0 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !hasFifthBand
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              4 نطاقات
            </button>
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-medium text-slate-600">
            لون الجسم الخزفي
          </span>
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => onChangeBodyFinish('white')}
              className={`min-h-[40px] sm:min-h-0 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                bodyFinish === 'white'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              أبيض خزفي
            </button>
            <button
              type="button"
              onClick={() => onChangeBodyFinish('grey')}
              className={`min-h-[40px] sm:min-h-0 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                bodyFinish === 'grey'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              رمادي مطفي
            </button>
          </div>
        </div>
      </div>

      {/* Band Slots */}
      <div>
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-600">
            اختر النطاق المراد تعديله
          </span>
          <div className="flex items-center gap-3">
            <label className="inline-flex min-h-[36px] sm:min-h-0 items-center gap-1.5 text-xs sm:text-[11px] text-slate-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoAdvance}
                onChange={(e) => setAutoAdvance(e.target.checked)}
                className="h-4 w-4 sm:h-3.5 sm:w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>انتقال تلقائي للتالي</span>
            </label>
            <button
              type="button"
              onClick={() => onSelectBandIndex(0)}
              className="inline-flex min-h-[36px] sm:min-h-0 items-center gap-1 text-xs sm:text-[11px] font-medium text-blue-600 hover:text-blue-700 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5 sm:h-3 sm:w-3" aria-hidden="true" />
              <span>من الأول</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:gap-1.5 sm:grid-cols-3">
          {roles.map((roleObj, idx) => {
            const cid = bands[idx] ?? 'black';
            const cDef = COLOR_MAP[cid];
            const active = idx === clampedIdx;
            return (
              <button
                key={`dec-slot-${idx}`}
                type="button"
                onClick={() => onSelectBandIndex(idx)}
                className={`flex min-h-[44px] sm:min-h-0 items-center gap-2 rounded-lg border px-2.5 py-2 text-right text-xs transition-colors cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-blue-50/70 text-blue-950 font-semibold'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <span
                  className="h-4 w-4 rounded-sm border shrink-0"
                  style={{ backgroundColor: cDef.hex, borderColor: cDef.borderHex }}
                />
                <span className="truncate">
                  {idx + 1}. {roleObj.labelAr}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Color Matrix */}
      <div>
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-800">
            ألوان {activeRole.labelAr} (النطاق {clampedIdx + 1})
          </span>
          <span className="text-slate-500">
            المحدد:{' '}
            {activeRole.type === 'fifth'
              ? FIFTH_SPECIAL_BAND_LABELS[currentColorId] ?? COLOR_MAP[currentColorId]?.nameAr
              : COLOR_MAP[currentColorId]?.nameAr}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {validColors.map((color) => {
            const selected = color.id === currentColorId;
            return (
              <button
                key={color.id}
                type="button"
                onClick={() => handlePickColor(color.id)}
                className={`flex min-h-[44px] sm:min-h-0 items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs transition-colors cursor-pointer ${
                  selected
                    ? 'border-blue-600 bg-blue-50 text-blue-950 font-semibold ring-1 ring-blue-600'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-4 w-4 rounded-sm border shrink-0"
                    style={{
                      backgroundColor: color.hex,
                      borderColor: color.borderHex,
                    }}
                  />
                  <span className="truncate">{color.nameAr}</span>
                </span>
                <span
                  dir="ltr"
                  className="font-mono tabular-nums text-[11px] font-medium text-slate-500 shrink-0"
                >
                  {getRoleDetail(color.id)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Common Fusible/Ceramic Presets */}
      <div className="border-t border-slate-200 pt-4">
        <span className="mb-2 block text-xs font-medium text-slate-600">
          قيم شائعة للمقاومات الزخرفية والفيوزية
        </span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {DECORATIVE_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() =>
                onApplyPreset(
                  preset.bands,
                  preset.hasFifthBand,
                  preset.bodyFinish,
                )
              }
              className="flex flex-col items-start rounded-lg border border-slate-200 bg-white p-2.5 text-right transition-colors hover:border-blue-400 hover:bg-blue-50/40 cursor-pointer"
            >
              <span
                dir="ltr"
                className="font-mono text-xs font-bold text-slate-900 tabular-nums"
              >
                {preset.label}
              </span>
              <div className="mt-1.5 flex items-center gap-1">
                {preset.bands
                  .slice(0, preset.hasFifthBand ? 5 : 4)
                  .map((cid, idx) => {
                    const def = COLOR_MAP[cid];
                    return (
                      <span
                        key={`${preset.label}-${idx}`}
                        className="h-2 w-2.5 rounded-[1px] border"
                        style={{
                          backgroundColor: def.hex,
                          borderColor: def.borderHex,
                        }}
                      />
                    );
                  })}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
