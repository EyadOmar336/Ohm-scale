import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  BandCount,
  BodyFinish,
  COLOR_MAP,
  ResistorColorId,
  bandsFromOhms,
  getBandRoles,
  getValidColorsForRole,
  normalizeBandsForCount,
  parseColorsFromText,
} from '../lib/resistor';

interface ColorControlPanelProps {
  bandCount: BandCount;
  bands: ResistorColorId[];
  bodyFinish: BodyFinish;
  activeBandIndex: number;
  onChangeBandCount: (count: BandCount) => void;
  onChangeBodyFinish: (finish: BodyFinish) => void;
  onSelectBandIndex: (index: number) => void;
  onChangeBandColor: (index: number, color: ResistorColorId) => void;
  onApplyBandSequence: (count: BandCount, bands: ResistorColorId[]) => void;
}

export const ColorControlPanel: React.FC<ColorControlPanelProps> = ({
  bandCount,
  bands,
  bodyFinish,
  activeBandIndex,
  onChangeBandCount,
  onChangeBodyFinish,
  onSelectBandIndex,
  onChangeBandColor,
  onApplyBandSequence,
}) => {
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [textColorsInput, setTextColorsInput] = useState('');
  const [textColorsError, setTextColorsError] = useState<string | null>(null);
  const [reverseInput, setReverseInput] = useState('4.7');
  const [reverseUnit, setReverseUnit] = useState<'Ω' | 'kΩ' | 'MΩ'>('kΩ');
  const [reverseError, setReverseError] = useState<string | null>(null);

  const safeBands = normalizeBandsForCount(bands, bandCount);
  const roles = getBandRoles(bandCount);
  const clampedIdx = Math.min(activeBandIndex, roles.length - 1);
  const activeRole = roles[clampedIdx];
  const validColors = getValidColorsForRole(activeRole.role);
  const currentColorId = safeBands[clampedIdx];

  const handleSelectColor = (colorId: ResistorColorId) => {
    onChangeBandColor(clampedIdx, colorId);
    if (autoAdvance && clampedIdx < roles.length - 1) {
      onSelectBandIndex(clampedIdx + 1);
    }
  };

  const handleTextColorsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseColorsFromText(textColorsInput);
    if (parsed.error) {
      setTextColorsError(parsed.error);
      return;
    }
    setTextColorsError(null);
    onApplyBandSequence(parsed.bandCount, parsed.bands);
    onSelectBandIndex(0);
  };

  const handleReverseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(reverseInput);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setReverseError('أدخل قيمة مقاومة صحيحة أكبر من صفر.');
      return;
    }
    const mult = reverseUnit === 'kΩ' ? 1_000 : reverseUnit === 'MΩ' ? 1_000_000 : 1;
    const computed = bandsFromOhms(numeric * mult, bandCount);
    if (!computed) {
      setReverseError('القيمة خارج نطاق التمثيل القياسي للألوان.');
      return;
    }
    setReverseError(null);
    onApplyBandSequence(bandCount, computed);
  };

  const getRoleDetail = (colorId: ResistorColorId): string => {
    const def = COLOR_MAP[colorId];
    switch (activeRole.role) {
      case 'digit1':
      case 'digit2':
      case 'digit3':
        return String(def.digit ?? '');
      case 'multiplier':
        return def.multiplierLabel;
      case 'tolerance':
        return def.toleranceLabel;
      case 'tcr':
        return def.tcrLabel;
    }
  };

  return (
    <div className="space-y-5">
      {/* Band Count (Standard vs Precision) & Body Finish Controls */}
      <div className="space-y-3">
        <div>
          <span className="mb-1.5 block text-xs font-medium text-slate-600">
            نوع المقاومة (عدد نطاقات الألوان)
          </span>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
            {([
              { count: 4, label: '4 قياسية' },
              { count: 5, label: '5 دقيقة' },
              { count: 6, label: '6 حرارية' },
            ] as { count: BandCount; label: string }[]).map((opt) => (
              <button
                key={opt.count}
                type="button"
                onClick={() => onChangeBandCount(opt.count)}
                className={`min-h-[40px] sm:min-h-0 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  bandCount === opt.count
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-medium text-slate-600">
            لون جسم المقاومة
          </span>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                { id: 'beige', label: 'بيج (كربون)' },
                { id: 'blue', label: 'أزرق (دقيقة)' },
                { id: 'green', label: 'أخضر' },
              ] as { id: BodyFinish; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeBodyFinish(item.id)}
                className={`min-h-[40px] sm:min-h-0 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  bodyFinish === item.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Band Slot Selector + Auto Advance */}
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
            const cDef = COLOR_MAP[safeBands[idx]];
            const active = idx === clampedIdx;
            return (
              <button
                key={`slot-${idx}`}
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

      {/* Color Matrix for Active Band */}
      <div>
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-800">
            ألوان {activeRole.labelAr} (النطاق {clampedIdx + 1})
          </span>
          <span className="text-slate-500">
            المحدد: {COLOR_MAP[currentColorId]?.nameAr}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {validColors.map((color) => {
            const selected = color.id === currentColorId;
            return (
              <button
                key={color.id}
                type="button"
                onClick={() => handleSelectColor(color.id)}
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

      {/* Direct Color Text Entry */}
      <form
        onSubmit={handleTextColorsSubmit}
        className="border-t border-slate-200 pt-4"
      >
        <label
          htmlFor="text-colors-input"
          className="mb-1.5 block text-xs font-medium text-slate-700"
        >
          إدخال الألوان كتابةً بالترتيب (4 أو 5 أو 6 ألوان)
        </label>
        <div className="flex items-center gap-2">
          <input
            id="text-colors-input"
            type="text"
            value={textColorsInput}
            onChange={(e) => setTextColorsInput(e.target.value)}
            className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base sm:text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
            placeholder="مثال: أصفر بنفسجي أسود بني بني"
          />
          <button
            type="submit"
            className="min-h-[44px] rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            حساب
          </button>
        </div>
        {textColorsError && (
          <p className="mt-1.5 text-xs text-rose-600">{textColorsError}</p>
        )}
      </form>

      {/* Reverse Calculator: Value -> Colors */}
      <form
        onSubmit={handleReverseSubmit}
        className="border-t border-slate-200 pt-4"
      >
        <label
          htmlFor="reverse-ohms-input"
          className="mb-1.5 block text-xs font-medium text-slate-700"
        >
          حساب عكسي: أدخل قيمة المقاومة لمعرفة ألوانها
        </label>
        <div className="flex items-center gap-2">
          <input
            id="reverse-ohms-input"
            type="number"
            step="any"
            min="0.01"
            inputMode="decimal"
            dir="ltr"
            value={reverseInput}
            onChange={(e) => setReverseInput(e.target.value)}
            className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-base sm:text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            placeholder="4.7"
          />
          <select
            aria-label="وحدة المقاومة"
            dir="ltr"
            value={reverseUnit}
            onChange={(e) => setReverseUnit(e.target.value as 'Ω' | 'kΩ' | 'MΩ')}
            className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-base sm:text-sm font-medium text-slate-800 focus:border-blue-600 focus:outline-none cursor-pointer"
          >
            <option value="Ω">Ω</option>
            <option value="kΩ">kΩ</option>
            <option value="MΩ">MΩ</option>
          </select>
          <button
            type="submit"
            className="min-h-[44px] rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            تطبيق
          </button>
        </div>
        {reverseError && (
          <p className="mt-1.5 text-xs text-rose-600">{reverseError}</p>
        )}
      </form>
    </div>
  );
};
