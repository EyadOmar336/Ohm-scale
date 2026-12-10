import React from 'react';
import { Camera } from 'lucide-react';

interface HeaderProps {
  onOpenScanner: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenScanner }) => {
  return (
    <header className="relative md:sticky md:top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 sm:gap-8 px-4 py-3 sm:px-6">
        <a
          href="#workbench"
          className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          <img
            src="/src/assets/images/ohm_app_icon_1796923924499.jpg"
            alt="أيقونة تطبيق مقياس أوم"
            referrerPolicy="no-referrer"
            className="h-8 w-8 rounded-lg object-cover shadow-xs ring-1 ring-slate-200/80"
          />
          <span>مقياس أوم</span>
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <a
            href="#workbench"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            حاسبة الألوان
          </a>
          <a
            href="#presets"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            القيم الشائعة
          </a>
          <a
            href="#color-chart"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            جدول الألوان
          </a>
          <a
            href="#history"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            السجل
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenScanner}
            className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>تصوير المقاومة</span>
          </button>
        </div>
      </div>
    </header>
  );
};
