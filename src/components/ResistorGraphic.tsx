import React from 'react';
import { ArrowLeftRight } from 'lucide-react';
import {
  BandCount,
  BodyFinish,
  COLOR_MAP,
  ResistorColorId,
  getBandRoles,
  normalizeBandsForCount,
} from '../lib/resistor';
import { getBandRoleTitle, getColorLabel, useAppSettings } from '../lib/i18n';

interface ResistorGraphicProps {
  bandCount: BandCount;
  bands: ResistorColorId[];
  bodyFinish: BodyFinish;
  activeBandIndex: number;
  onSelectBand: (index: number) => void;
  onFlipDirection: () => void;
}

const BODY_PALETTES: Record<
  BodyFinish,
  { main: string; light: string; dark: string; stroke: string }
> = {
  beige: {
    main: '#DFC59B',
    light: '#F3E3C4',
    dark: '#B89A6D',
    stroke: '#9F8054',
  },
  blue: {
    main: '#3A7CA5',
    light: '#64A6CE',
    dark: '#23577A',
    stroke: '#1B4460',
  },
  green: {
    main: '#3F7D58',
    light: '#63A57E',
    dark: '#285A3D',
    stroke: '#1D442D',
  },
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

const BAND_X_POSITIONS: Record<BandCount, number[]> = {
  4: [222, 274, 326, 442],
  5: [212, 256, 300, 344, 446],
  6: [204, 244, 284, 324, 396, 456],
};

export const ResistorGraphic: React.FC<ResistorGraphicProps> = ({
  bandCount,
  bands,
  bodyFinish,
  activeBandIndex,
  onSelectBand,
  onFlipDirection,
}) => {
  const { theme, lang } = useAppSettings();
  const isAr = lang === 'ar';
  const safeBands = normalizeBandsForCount(bands, bandCount);
  const roles = getBandRoles(bandCount);
  const positions = BAND_X_POSITIONS[bandCount];
  const palette = BODY_PALETTES[bodyFinish];

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 transition-colors">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
          <span>
            {isAr ? 'انقر على أي نطاق لتغيير لونه' : 'Click any band to edit color'}
          </span>
          <span className="hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline">
            {isAr ? 'القراءة من اليسار إلى اليمين' : 'Read left to right'}
          </span>
        </div>
        <button
          type="button"
          onClick={onFlipDirection}
          className="inline-flex min-h-[40px] sm:min-h-0 items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          title={isAr ? 'عكس ترتيب النطاقات' : 'Flip band direction'}
        >
          <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isAr ? 'عكس الاتجاه' : 'Flip Direction'}</span>
        </button>
      </div>

      {/* Technical blueprint grid backdrop */}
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
          aria-label={isAr ? 'رسم تفاعلي للمقاومة الكهربائية' : 'Interactive resistor graphic'}
        >
          <defs>
            <linearGradient id="leadMetal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#94A3B8" />
              <stop offset="35%" stopColor="#F1F5F9" />
              <stop offset="65%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#64748B" />
            </linearGradient>
            <linearGradient id="resistorBodyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.dark} />
              <stop offset="28%" stopColor={palette.light} />
              <stop offset="55%" stopColor={palette.main} />
              <stop offset="100%" stopColor={palette.dark} />
            </linearGradient>
            <linearGradient id="bandGloss" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#000000" stopOpacity="0.18" />
              <stop offset="28%" stopColor="#FFFFFF" stopOpacity="0.28" />
              <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.28" />
            </linearGradient>
          </defs>

          {/* Axial wire leads */}
          <rect
            x="24"
            y="91"
            width="632"
            height="14"
            rx="4"
            fill="url(#leadMetal)"
            stroke="#64748B"
            strokeWidth="0.75"
          />

          {/* Ceramic resistor contoured body */}
          <path
            d="M 155,54
               C 168,48 186,48 206,56
               L 474,56
               C 494,48 512,48 525,54
               C 538,60 544,74 544,98
               C 544,122 538,136 525,142
               C 512,148 494,148 474,140
               L 206,140
               C 186,148 168,148 155,142
               C 142,136 136,122 136,98
               C 136,74 142,60 155,54 Z"
            fill="url(#resistorBodyGrad)"
            stroke={palette.stroke}
            strokeWidth="1.5"
          />

          {/* Color Bands */}
          {safeBands.map((colorId, idx) => {
            const x = positions[idx];
            const colorDef = COLOR_MAP[colorId];
            const isSelected = idx === activeBandIndex;
            const width = 20;
            const yTop = 56;
            const height = 84;
            const roleTitle = roles[idx] ? getBandRoleTitle(roles[idx].role, lang) : '';

            return (
              <g
                key={`${idx}-${colorId}`}
                onClick={() => onSelectBand(idx)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`${roleTitle}: ${getColorLabel(colorDef, lang)}`}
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
                      y1={28}
                      x2={x + width / 2}
                      y2={50}
                      stroke="#3B82F6"
                      strokeWidth="2"
                    />
                    <circle cx={x + width / 2} cy={26} r="4" fill="#3B82F6" />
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
                  stroke={colorDef.id === 'white' ? '#CBD5E1' : 'rgba(15,23,42,0.18)'}
                  strokeWidth="0.75"
                />

                <rect
                  x={x}
                  y={yTop}
                  width={width}
                  height={height}
                  fill="url(#bandGloss)"
                  pointerEvents="none"
                />

                <text
                  x={x + width / 2}
                  y={166}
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

        {/* Bottom legend strip of selected bands */}
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          className="mt-3 flex flex-wrap items-center justify-center gap-2 border-t border-slate-200/80 dark:border-slate-800 pt-3"
        >
          {safeBands.map((colorId, idx) => {
            const def = COLOR_MAP[colorId];
            const role = roles[idx];
            const isSelected = idx === activeBandIndex;
            const roleLabel = role ? getBandRoleTitle(role.role, lang) : '';
            return (
              <button
                key={`legend-${idx}`}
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
                  {idx + 1}. {roleLabel}: {getColorLabel(def, lang)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
