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
import { getBandRoleTitle, getColorLabel, useAppSettings } from '../lib/i18n';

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
  const { lang } = useAppSettings();
  const isAr = lang === 'ar';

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
  const activeRoleLabel = getBandRoleTitle(activeRole.role, lang);

  const handleSelectColor = (colorId: ResistorColorId) => {
    onChangeBandColor(clampedIdx, colorId);
    if (autoAdvance && clampedIdx < roles.length - 1) {
      onSelectBandIndex(clampedIdx + 1);
    }
  };

  const handleTextColorsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseColorsFromText(textColorsInput, lang);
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
      setReverseError(
        isAr
          ? 'أدخل قيمة مقاومة صحيحة أكبر من صفر.'
          : 'Enter a valid resistance greater than zero.',
      );
      return;
    }
    const mult = reverseUnit === 'kΩ' ? 1_000 : reverseUnit === 'MΩ' ? 1_000_000 : 1;
    const computed = bandsFromOhms(numeric * mult, bandCount);
    if (!computed) {
      setReverseError(
        isAr
          ? 'القيمة خارج نطاق التمثيل القياسي للألوان.'
          : 'Value is outside the standard color band range.',
      );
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
          <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
            {isAr ? 'نوع المقاومة (عدد نطاقات الألوان)' : 'Resistor Type (Color Bands)'}
          </span>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
            {([
              { count: 4, label: isAr ? '4 قياسية' : '4-Band Std' },
              { count: 5, label: isAr ? '5 دقيقة' : '5-Band Prec' },
              { count: 6, label: isAr ? '6 حرارية' : '6-Band TCR' },
            ] as { count: BandCount; label: string }[]).map((opt) => (
              <button
                key={opt.count}
                type="button"
                onClick={() => onChangeBandCount(opt.count)}
                className={`min-h-[40px] sm:min-h-0 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  bandCount === opt.count
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
            {isAr ? 'لون جسم المقاومة' : 'Resistor Body Color'}
          </span>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
            {(
              [
                { id: 'beige', label: isAr ? 'بيج (كربون)' : 'Beige (Carbon)' },
                { id: 'blue', label: isAr ? 'أزرق (دقيقة)' : 'Blue (Metal)' },
                { id: 'green', label: isAr ? 'أخضر' : 'Green' },
              ] as { id: BodyFinish; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeBodyFinish(item.id)}
                className={`min-h-[40px] sm:min-h-0 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  bodyFinish === item.id
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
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
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {isAr ? 'اختر النطاق المراد تعديله' : 'Select Band to Edit'}
          </span>
          <div className="flex items-center gap-3">
            <label className="inline-flex min-h-[36px] sm:min-h-0 items-center gap-1.5 text-xs sm:text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoAdvance}
                onChange={(e) => setAutoAdvance(e.target.checked)}
                className="h-4 w-4 sm:h-3.5 sm:w-3.5 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
              />
              <span>{isAr ? 'انتقال تلقائي للتالي' : 'Auto-advance'}</span>
            </label>
            <button
              type="button"
              onClick={() => onSelectBandIndex(0)}
              className="inline-flex min-h-[36px] sm:min-h-0 items-center gap-1 text-xs sm:text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5 sm:h-3 sm:w-3" aria-hidden="true" />
              <span>{isAr ? 'من البداية' : 'Reset'}</span>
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
                className={`flex min-h-[44px] sm:min-h-0 items-center gap-2 rounded-lg border px-2.5 py-2 text-start text-xs transition-colors cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/60 text-blue-950 dark:text-blue-100 font-semibold'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <span
                  className="h-4 w-4 rounded-sm border shrink-0"
                  style={{ backgroundColor: cDef.hex, borderColor: cDef.borderHex }}
                />
                <span className="truncate">
                  {idx + 1}. {getBandRoleTitle(roleObj.role, lang)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Color Matrix for Active Band */}
      <div>
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-800 dark:text-slate-100">
            {isAr
              ? `ألوان ${activeRoleLabel} (النطاق ${clampedIdx + 1})`
              : `${activeRoleLabel} Colors (Band ${clampedIdx + 1})`}
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            {isAr ? 'المحدد:' : 'Selected:'}{' '}
            {getColorLabel(COLOR_MAP[currentColorId], lang)}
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
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-950 dark:text-blue-100 font-semibold ring-1 ring-blue-600'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800'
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
                  <span className="truncate">{getColorLabel(color, lang)}</span>
                </span>
                <span
                  dir="ltr"
                  className="font-mono tabular-nums text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0"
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
        className="border-t border-slate-200 dark:border-slate-800 pt-4"
      >
        <label
          htmlFor="text-colors-input"
          className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-200"
        >
          {isAr
            ? 'إدخال الألوان كتابةً بالترتيب (4 أو 5 أو 6 ألوان)'
            : 'Type Colors in Order (4, 5, or 6 bands)'}
        </label>
        <div className="flex items-center gap-2">
          <input
            id="text-colors-input"
            type="text"
            value={textColorsInput}
            onChange={(e) => setTextColorsInput(e.target.value)}
            className="min-h-[44px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-base sm:text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 focus:outline-none"
            placeholder={
              isAr
                ? 'مثال: أصفر بنفسجي أسود بني بني'
                : 'e.g. yellow violet black brown brown'
            }
          />
          <button
            type="submit"
            className="min-h-[44px] rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isAr ? 'حساب' : 'Calculate'}
          </button>
        </div>
        {textColorsError && (
          <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
            {textColorsError}
          </p>
        )}
      </form>

      {/* Reverse Calculator: Value -> Colors */}
      <form
        onSubmit={handleReverseSubmit}
        className="border-t border-slate-200 dark:border-slate-800 pt-4"
      >
        <label
          htmlFor="reverse-ohms-input"
          className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-200"
        >
          {isAr
            ? 'حساب عكسي: أدخل قيمة المقاومة لمعرفة ألوانها'
            : 'Reverse Lookup: Enter Value to Find Color Bands'}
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
            className="min-h-[44px] w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
            placeholder="4.7"
          />
          <select
            aria-label={isAr ? 'وحدة المقاومة' : 'Resistance Unit'}
            dir="ltr"
            value={reverseUnit}
            onChange={(e) => setReverseUnit(e.target.value as 'Ω' | 'kΩ' | 'MΩ')}
            className="min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 font-mono text-base sm:text-sm font-medium text-slate-800 dark:text-slate-100 focus:border-blue-600 focus:outline-none cursor-pointer"
          >
            <option value="Ω">Ω</option>
            <option value="kΩ">kΩ</option>
            <option value="MΩ">MΩ</option>
          </select>
          <button
            type="submit"
            className="min-h-[44px] rounded-lg bg-slate-900 dark:bg-slate-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:hover:bg-slate-600 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isAr ? 'تطبيق' : 'Apply'}
          </button>
        </div>
        {reverseError && (
          <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
            {reverseError}
          </p>
        )}
      </form>
    </div>
  );
};
