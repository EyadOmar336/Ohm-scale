import React, { createContext, useContext, useEffect, useState } from 'react';
import { BandRole, ResistorColorDef, ResistorColorId } from './resistor';

export type AppTheme = 'light' | 'dark';
export type AppLang = 'ar' | 'en';

const THEME_STORAGE_KEY = 'ohm-meter-theme-v1';
const LANG_STORAGE_KEY = 'ohm-meter-lang-v1';

interface AppSettingsContextValue {
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
  lang: AppLang;
  setLang: (lang: AppLang) => void;
}

const AppSettingsContext = createContext<AppSettingsContextValue>({
  theme: 'light',
  setTheme: () => {},
  lang: 'ar',
  setLang: () => {},
});

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [theme, setTheme] = useState<AppTheme>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [lang, setLang] = useState<AppLang>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'en' ? 'en' : 'ar';
    } catch {
      return 'ar';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.dataset.theme = theme;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', theme === 'dark' ? '#0F172A' : '#2563EB');
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title =
      lang === 'ar'
        ? 'مقياس أوم — فحص وحساب المقاومات'
        : 'Ohm Meter — Resistor Scanner & Calculator';
  }, [lang]);

  return (
    <AppSettingsContext.Provider value={{ theme, setTheme, lang, setLang }}>
      {children}
    </AppSettingsContext.Provider>
  );
};

export function useAppSettings() {
  return useContext(AppSettingsContext);
}

export function getColorLabel(def: ResistorColorDef | undefined, lang: AppLang): string {
  if (!def) return '';
  return lang === 'ar' ? def.nameAr : def.nameEn;
}

export function getBandRoleTitle(role: BandRole, lang: AppLang): string {
  if (lang === 'ar') {
    switch (role) {
      case 'digit1':
        return 'الرقم الأول';
      case 'digit2':
        return 'الرقم الثاني';
      case 'digit3':
        return 'الرقم الثالث';
      case 'multiplier':
        return 'المُضاعِف';
      case 'tolerance':
        return 'نسبة السماح';
      case 'tcr':
        return 'المعامل الحراري';
    }
  }
  switch (role) {
    case 'digit1':
      return 'Digit 1';
    case 'digit2':
      return 'Digit 2';
    case 'digit3':
      return 'Digit 3';
    case 'multiplier':
      return 'Multiplier';
    case 'tolerance':
      return 'Tolerance';
    case 'tcr':
      return 'Temp. Coeff.';
  }
}

export const FIFTH_SPECIAL_BAND_LABELS_EN: Partial<Record<ResistorColorId, string>> = {
  black: 'Black (Fusible / Flameproof)',
  white: 'White (Non-inductive / Insulated)',
  blue: 'Blue (High Reliability)',
  yellow: 'Yellow (Pulse Withstand)',
  red: 'Red (Special Thermal)',
};

export function formatArabicCount(
  count: number,
  singularOne: string,
  dualTwo: string,
  plural3To10: string,
  singular11Plus: string,
): string {
  if (count === 1) return singularOne;
  if (count === 2) return dualTwo;
  const mod100 = count % 100;
  if (mod100 >= 3 && mod100 <= 10) {
    return `${count} ${plural3To10}`;
  }
  return `${count} ${singular11Plus}`;
}
