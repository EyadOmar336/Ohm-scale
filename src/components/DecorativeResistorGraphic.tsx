import React from 'react';
import { ArrowLeftRight } from 'lucide-react';
import {
  COLOR_MAP,
  FIFTH_SPECIAL_BAND_LABELS,
  ResistorColorId,
} from '../lib/resistor';
import {
  FIFTH_SPECIAL_BAND_LABELS_EN,
  getColorLabel,
  useAppSettings,
} from '../lib/i18n';

interface DecorativeResistorGraphicProps {
  bands: ResistorColorId[];
  hasFifthBand: boolean;
  bodyFinish: 'white' | 'grey';
  activeBandIndex: number;
  onSelectBand: (index: number) => void;
  onFlipDirection: () => void;
}

const DECORATIVE_PALETTES = {
  white: {
    main: '#EAE7DF',
    light: '#F8F7F3',
    dark: '#C9C4B8',
    stroke: '#A8A295',
  },
  grey: {
    main: '#D4D6DA',
    light: '#ECEEF1',
    dark: '#A1A6AE',
    stroke: '#7E848E',
  },
};

export const DecorativeResistorGraphic: React.FC<
  DecorativeResistorGraphicProps
> = ({
  bands,
  hasFifthBand,
  bodyFinish,
  activeBandIndex,
  onSelectBand,
  onFlipDirection,
}) => {
  const { theme, lang } = useAppSettings();
  const isAr = lang === 'ar';
  const palette = DECORATIVE_PALETTES[bodyFinish];
  const visibleCount = hasFifthBand ? 5 : 4;
  const visibleBands = bands.slice(0, visibleCount);
  const positions = hasFifthBand
    ? [206, 254, 304, 366, 448]
    : [220, 274, 328, 438];

  const roleLabels = isAr
    ? hasFifthBand
      ? ['الرقم الأول', 'الرقم الثاني', 'المُضاعِف', 'نسبة السماح', 'النطاق الفيوزي']
      : ['الرقم الأول', 'الرقم الثاني', 'المُضاعِف', 'نسبة السماح']
    : hasFifthBand
      ? ['Digit 1', 'Digit 2', 'Multiplier', 'Tolerance', 'Fusible Band']
      : ['Digit 1', 'Digit 2', 'Multiplier', 'Tolerance'];

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 transition-colors">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
          <span>
            {isAr
              ? 'مقاومة زخرفية / فيوزية (جسم خزفي)'
              : 'Decorative / Fusible Resistor (Ceramic Body)'}
          </span>
          <span className="hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline">
            {isAr ? 'انقر على أي نطاق لتعديله' : 'Click any band to edit'}
          </span>
        </div>
        <button
          type="button"
          onClick={onFlipDirection}
          className="inline-flex min-h-[40px] sm:min-h-0 items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          title={isAr ? 'عكس ترتيب الألوان' : 'Flip band direction'}
        >
          <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isAr ? 'عكس الاتجاه' : 'Flip Direction'}</span>
        </button>
      </div>

      <div
        dir="ltr"
        className="relative overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-2 py-4 sm:px-6 sm:py-6"
        style={{
          backgroundImage:
            theme === 'dark'
              ? 'radial-gradient(#334155 1px, transparent 1px)'
              : 'radial-gradient(#cbd5e1 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      >
        <svg
          viewBox="0 0 680 190"
          className="mx-auto w-full max-w-[640px] select-none"
          role="img"
          aria-label={
            isAr
              ? 'رسم تفاعلي للمقاومة الزخرفية الخزفية'
              : 'Interactive ceramic fusible resistor graphic'
          }
        >
          <defs>
            <linearGradient id="decLeadMetal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#94A3B8" />
              <stop offset="35%" stopColor="#F1F5F9" />
              <stop offset="65%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#64748B" />
            </linearGradient>
            <linearGradient id="decCeramicBody" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.dark} />
              <stop offset="28%" stopColor={palette.light} />
              <stop offset="58%" stopColor={palette.main} />
              <stop offset="100%" stopColor={palette.dark} />
            </linearGradient>
            <linearGradient id="decBandGloss" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#000000" stopOpacity="0.16" />
              <stop offset="30%" stopColor="#FFFFFF" stopOpacity="0.25" />
              <stop offset="60%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.25" />
            </linearGradient>
          </defs>

          {/* Axial wire leads */}
          <rect
            x="24"
            y="90"
            width="632"
            height="16"
            rx="4"
            fill="url(#decLeadMetal)"
            stroke="#64748B"
            strokeWidth="0.75"
          />

          {/* Ceramic fusible body */}
          <path
            d="M 142,46
               C 158,38 182,38 202,48
               L 478,48
               C 498,38 522,38 538,46
               C 552,54 558,72 558,98
               C 558,124 552,142 538,150
               C 522,158 498,158 478,148
               L 202,148
               C 182,158 158,158 142,150
               C 128,142 122,124 122,98
               C 122,72 128,54 142,46 Z"
            fill="url(#decCeramicBody)"
            stroke={palette.stroke}
            strokeWidth="1.6"
          />

          <line
            x1="194"
            y1="50"
            x2="194"
            y2="146"
            stroke={palette.stroke}
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <line
            x1="486"
            y1="50"
            x2="486"
            y2="146"
            stroke={palette.stroke}
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />

          {/* Color Bands */}
          {visibleBands.map((colorId, idx) => {
            const x = positions[idx];
            const colorDef = COLOR_MAP[colorId];
            const isSelected = idx === activeBandIndex;
            const width = 22;
            const yTop = 48;
            const height = 100;

            return (
              <g
                key={`dec-${idx}-${colorId}`}
                onClick={() => onSelectBand(idx)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`${roleLabels[idx]}: ${getColorLabel(colorDef, lang)}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectBand(idx);
                  }
                }}
              >
                <rect
                  x={x - 8}
                  y={yTop - 10}
                  width={width + 16}
                  height={height + 20}
                  fill="transparent"
                />

                {isSelected && (
                  <>
                    <line
                      x1={x + width / 2}
                      y1={24}
                      x2={x + width / 2}
                      y2={42}
                      stroke="#3B82F6"
                      strokeWidth="2"
                    />
                    <circle cx={x + width / 2} cy={22} r="4" fill="#3B82F6" />
                    <rect
                      x={x - 3}
                      y={yTop - 4}
                      width={width + 6}
                      height={height + 8}
                      rx="3"
                      fill="none"
                      stroke="#3B82F6"
                      strokeWidth="2.2"
                    />
                  </>
                )}

                <rect
                  x={x}
                  y={yTop}
                  width={width}
                  height={height}
                  fill={colorDef.hex}
                  stroke={colorDef.id === 'white' ? '#94A3B8' : 'rgba(15,23,42,0.2)'}
                  strokeWidth="0.9"
                />

                <rect
                  x={x}
                  y={yTop}
                  width={width}
                  height={height}
                  fill="url(#decBandGloss)"
                  pointerEvents="none"
                />

                <text
                  x={x + width / 2}
                  y={172}
                  textAnchor="middle"
                  className="font-mono text-[11px] font-semibold"
                  fill={isSelected ? '#3B82F6' : theme === 'dark' ? '#94A3B8' : '#64748B'}
                >
                  {idx + 1}
                </text>
              </g>
            );
          })}
        </svg>

        <div
          dir={isAr ? 'rtl' : 'ltr'}
          className="mt-3 flex flex-wrap items-center justify-center gap-2 border-t border-slate-200/80 dark:border-slate-800 pt-3"
        >
          {visibleBands.map((colorId, idx) => {
            const def = COLOR_MAP[colorId];
            const isSelected = idx === activeBandIndex;
            const extraName =
              idx === 4
                ? isAr
                  ? FIFTH_SPECIAL_BAND_LABELS[colorId] ?? def.nameAr
                  : FIFTH_SPECIAL_BAND_LABELS_EN[colorId] ?? def.nameEn
                : getColorLabel(def, lang);

            return (
              <button
                key={`dec-legend-${idx}`}
                type="button"
                onClick={() => onSelectBand(idx)}
                className={`inline-flex max-w-full min-h-[38px] sm:min-h-0 items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200 font-semibold'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <span
                  className="h-3.5 w-3.5 rounded-sm border shrink-0"
                  style={{
                    backgroundColor: def.hex,
                    borderColor: def.borderHex,
                  }}
                />
                <span className="truncate">
                  {idx + 1}. {roleLabels[idx]}: {extraName}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
