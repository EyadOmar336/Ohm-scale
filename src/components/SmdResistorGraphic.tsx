import React from 'react';

interface SmdResistorGraphicProps {
  displayCode: string;
  systemLabelAr: string;
  isValid: boolean;
}

export const SmdResistorGraphic: React.FC<SmdResistorGraphicProps> = ({
  displayCode,
  systemLabelAr,
  isValid,
}) => {
  const shown = displayCode.trim() ? displayCode.trim().toUpperCase() : '103';

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="mb-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>معاينة المقاومة السطحية / المطبوعة</span>
          <span aria-hidden="true">·</span>
          <span>{isValid ? systemLabelAr : 'تحقق من الكود المدخل'}</span>
        </div>
      </div>

      <div
        dir="ltr"
        className="relative overflow-hidden rounded-lg border border-slate-200 bg-slate-50 px-4 py-7"
        style={{
          backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      >
        <svg
          viewBox="0 0 680 190"
          className="mx-auto w-full max-w-[540px] select-none"
          role="img"
          aria-label={`مقاومة سطحية مطبوع عليها ${shown}`}
        >
          <defs>
            <linearGradient id="smdCap" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#94A3B8" />
              <stop offset="25%" stopColor="#F1F5F9" />
              <stop offset="55%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#64748B" />
            </linearGradient>
            <linearGradient id="smdSubstrate" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="15%" stopColor="#1E293B" />
              <stop offset="85%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>
          </defs>

          {/* PCB Solder pads */}
          <rect
            x="108"
            y="42"
            width="92"
            height="106"
            rx="8"
            fill="#E2E8F0"
            stroke="#CBD5E1"
            strokeWidth="1.5"
          />
          <rect
            x="480"
            y="42"
            width="92"
            height="106"
            rx="8"
            fill="#E2E8F0"
            stroke="#CBD5E1"
            strokeWidth="1.5"
          />

          {/* Metallic Left & Right End Terminations */}
          <rect
            x="136"
            y="34"
            width="64"
            height="122"
            rx="6"
            fill="url(#smdCap)"
            stroke="#64748B"
            strokeWidth="1.5"
          />
          <rect
            x="480"
            y="34"
            width="64"
            height="122"
            rx="6"
            fill="url(#smdCap)"
            stroke="#64748B"
            strokeWidth="1.5"
          />

          {/* Ceramic Protective Overcoat Body */}
          <rect
            x="184"
            y="34"
            width="312"
            height="122"
            rx="3"
            fill="url(#smdSubstrate)"
            stroke="#0F172A"
            strokeWidth="1.5"
          />

          {/* Inner subtle highlight */}
          <rect
            x="192"
            y="42"
            width="296"
            height="106"
            rx="2"
            fill="none"
            stroke="#475569"
            strokeOpacity="0.4"
            strokeWidth="1"
          />

          {/* Laser-etched white code */}
          <text
            x="340"
            y="112"
            textAnchor="middle"
            fill="#F8FAFC"
            className="font-mono font-bold tracking-widest"
            fontSize={shown.length > 5 ? '42' : '54'}
          >
            {shown}
          </text>
        </svg>
      </div>
    </div>
  );
};
