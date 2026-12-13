export type ResistorColorId =
  | 'black'
  | 'brown'
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'blue'
  | 'violet'
  | 'grey'
  | 'white'
  | 'gold'
  | 'silver';

export type BandCount = 4 | 5 | 6;
export type BodyFinish = 'beige' | 'blue' | 'green' | 'white' | 'grey';

export interface ResistorColorDef {
  id: ResistorColorId;
  nameAr: string;
  nameEn: string;
  hex: string;
  shineHex: string;
  textHex: string;
  borderHex: string;
  digit: number | null;
  multiplier: number | null;
  multiplierLabel: string;
  tolerance: number | null;
  toleranceLabel: string;
  tcr: number | null;
  tcrLabel: string;
}

export const RESISTOR_COLORS: ResistorColorDef[] = [
  {
    id: 'black',
    nameAr: 'أسود',
    nameEn: 'Black',
    hex: '#18181B',
    shineHex: '#3F3F46',
    textHex: '#FFFFFF',
    borderHex: '#09090B',
    digit: 0,
    multiplier: 1,
    multiplierLabel: '×1 Ω',
    tolerance: null,
    toleranceLabel: '—',
    tcr: 250,
    tcrLabel: '250 ppm/K',
  },
  {
    id: 'brown',
    nameAr: 'بني',
    nameEn: 'Brown',
    hex: '#78350F',
    shineHex: '#92400E',
    textHex: '#FFFFFF',
    borderHex: '#451A03',
    digit: 1,
    multiplier: 10,
    multiplierLabel: '×10 Ω',
    tolerance: 1,
    toleranceLabel: '±1%',
    tcr: 100,
    tcrLabel: '100 ppm/K',
  },
  {
    id: 'red',
    nameAr: 'أحمر',
    nameEn: 'Red',
    hex: '#DC2626',
    shineHex: '#EF4444',
    textHex: '#FFFFFF',
    borderHex: '#991B1B',
    digit: 2,
    multiplier: 100,
    multiplierLabel: '×100 Ω',
    tolerance: 2,
    toleranceLabel: '±2%',
    tcr: 50,
    tcrLabel: '50 ppm/K',
  },
  {
    id: 'orange',
    nameAr: 'برتقالي',
    nameEn: 'Orange',
    hex: '#EA580C',
    shineHex: '#F97316',
    textHex: '#FFFFFF',
    borderHex: '#9A3412',
    digit: 3,
    multiplier: 1_000,
    multiplierLabel: '×1 kΩ',
    tolerance: 0.05,
    toleranceLabel: '±0.05%',
    tcr: 15,
    tcrLabel: '15 ppm/K',
  },
  {
    id: 'yellow',
    nameAr: 'أصفر',
    nameEn: 'Yellow',
    hex: '#EAB308',
    shineHex: '#FACC15',
    textHex: '#0F172A',
    borderHex: '#A16207',
    digit: 4,
    multiplier: 10_000,
    multiplierLabel: '×10 kΩ',
    tolerance: 0.02,
    toleranceLabel: '±0.02%',
    tcr: 25,
    tcrLabel: '25 ppm/K',
  },
  {
    id: 'green',
    nameAr: 'أخضر',
    nameEn: 'Green',
    hex: '#16A34A',
    shineHex: '#22C55E',
    textHex: '#FFFFFF',
    borderHex: '#166534',
    digit: 5,
    multiplier: 100_000,
    multiplierLabel: '×100 kΩ',
    tolerance: 0.5,
    toleranceLabel: '±0.5%',
    tcr: 20,
    tcrLabel: '20 ppm/K',
  },
  {
    id: 'blue',
    nameAr: 'أزرق',
    nameEn: 'Blue',
    hex: '#2563EB',
    shineHex: '#3B82F6',
    textHex: '#FFFFFF',
    borderHex: '#1E40AF',
    digit: 6,
    multiplier: 1_000_000,
    multiplierLabel: '×1 MΩ',
    tolerance: 0.25,
    toleranceLabel: '±0.25%',
    tcr: 10,
    tcrLabel: '10 ppm/K',
  },
  {
    id: 'violet',
    nameAr: 'بنفسجي',
    nameEn: 'Violet',
    hex: '#7C3AED',
    shineHex: '#8B5CF6',
    textHex: '#FFFFFF',
    borderHex: '#5B21B6',
    digit: 7,
    multiplier: 10_000_000,
    multiplierLabel: '×10 MΩ',
    tolerance: 0.1,
    toleranceLabel: '±0.1%',
    tcr: 5,
    tcrLabel: '5 ppm/K',
  },
  {
    id: 'grey',
    nameAr: 'رمادي',
    nameEn: 'Grey',
    hex: '#64748B',
    shineHex: '#94A3B8',
    textHex: '#FFFFFF',
    borderHex: '#334155',
    digit: 8,
    multiplier: 100_000_000,
    multiplierLabel: '×100 MΩ',
    tolerance: 0.01,
    toleranceLabel: '±0.01%',
    tcr: 1,
    tcrLabel: '1 ppm/K',
  },
  {
    id: 'white',
    nameAr: 'أبيض',
    nameEn: 'White',
    hex: '#F8FAFC',
    shineHex: '#FFFFFF',
    textHex: '#0F172A',
    borderHex: '#CBD5E1',
    digit: 9,
    multiplier: 1_000_000_000,
    multiplierLabel: '×1 GΩ',
    tolerance: null,
    toleranceLabel: '—',
    tcr: null,
    tcrLabel: '—',
  },
  {
    id: 'gold',
    nameAr: 'ذهبي',
    nameEn: 'Gold',
    hex: '#D4AF37',
    shineHex: '#F3E5AB',
    textHex: '#0F172A',
    borderHex: '#9A7B1C',
    digit: null,
    multiplier: 0.1,
    multiplierLabel: '×0.1 Ω',
    tolerance: 5,
    toleranceLabel: '±5%',
    tcr: null,
    tcrLabel: '—',
  },
  {
    id: 'silver',
    nameAr: 'فضي',
    nameEn: 'Silver',
    hex: '#CBD5E1',
    shineHex: '#F1F5F9',
    textHex: '#0F172A',
    borderHex: '#94A3B8',
    digit: null,
    multiplier: 0.01,
    multiplierLabel: '×0.01 Ω',
    tolerance: 10,
    toleranceLabel: '±10%',
    tcr: null,
    tcrLabel: '—',
  },
];

export const COLOR_MAP: Record<ResistorColorId, ResistorColorDef> = RESISTOR_COLORS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ResistorColorId, ResistorColorDef>,
);

export type BandRole = 'digit1' | 'digit2' | 'digit3' | 'multiplier' | 'tolerance' | 'tcr';

export function getBandRoles(bandCount: BandCount): { role: BandRole; labelAr: string }[] {
  if (bandCount === 4) {
    return [
      { role: 'digit1', labelAr: 'الرقم الأول' },
      { role: 'digit2', labelAr: 'الرقم الثاني' },
      { role: 'multiplier', labelAr: 'المُضاعِف' },
      { role: 'tolerance', labelAr: 'نسبة السماح' },
    ];
  }
  if (bandCount === 5) {
    return [
      { role: 'digit1', labelAr: 'الرقم الأول' },
      { role: 'digit2', labelAr: 'الرقم الثاني' },
      { role: 'digit3', labelAr: 'الرقم الثالث' },
      { role: 'multiplier', labelAr: 'المُضاعِف' },
      { role: 'tolerance', labelAr: 'نسبة السماح' },
    ];
  }
  return [
    { role: 'digit1', labelAr: 'الرقم الأول' },
    { role: 'digit2', labelAr: 'الرقم الثاني' },
    { role: 'digit3', labelAr: 'الرقم الثالث' },
    { role: 'multiplier', labelAr: 'المُضاعِف' },
    { role: 'tolerance', labelAr: 'نسبة السماح' },
    { role: 'tcr', labelAr: 'المعامل الحراري' },
  ];
}

export function getValidColorsForRole(role: BandRole): ResistorColorDef[] {
  switch (role) {
    case 'digit1':
      return RESISTOR_COLORS.filter((c) => c.digit !== null && c.digit > 0);
    case 'digit2':
    case 'digit3':
      return RESISTOR_COLORS.filter((c) => c.digit !== null);
    case 'multiplier':
      return RESISTOR_COLORS.filter((c) => c.multiplier !== null);
    case 'tolerance':
      return RESISTOR_COLORS.filter((c) => c.tolerance !== null);
    case 'tcr':
      return RESISTOR_COLORS.filter((c) => c.tcr !== null);
  }
}

export function normalizeBandsForCount(
  currentBands: ResistorColorId[],
  targetCount: BandCount,
): ResistorColorId[] {
  if (targetCount === 4) {
    if (currentBands.length >= 5) {
      return [currentBands[0], currentBands[1], currentBands[3], currentBands[4]];
    }
    return currentBands.slice(0, 4);
  }
  if (targetCount === 5) {
    if (currentBands.length === 4) {
      return [currentBands[0], currentBands[1], 'black', currentBands[2], currentBands[3]];
    }
    return currentBands.slice(0, 5);
  }
  // 6 bands
  if (currentBands.length === 4) {
    return [currentBands[0], currentBands[1], 'black', currentBands[2], currentBands[3], 'brown'];
  }
  if (currentBands.length === 5) {
    return [...currentBands, 'brown'];
  }
  return currentBands.slice(0, 6);
}

export interface ResistorCalculation {
  ohms: number;
  kiloOhms: number;
  megaOhms: number;
  significantDigits: number;
  multiplierValue: number;
  multiplierLabel: string;
  autoValue: string;
  autoUnit: 'Ω' | 'kΩ' | 'MΩ' | 'GΩ';
  kiloOhmsFormatted: string;
  ohmsFormatted: string;
  tolerancePercent: number;
  minOhms: number;
  maxOhms: number;
  minOhmsFormatted: string;
  maxOhmsFormatted: string;
  minKiloOhmsFormatted: string;
  maxKiloOhmsFormatted: string;
  tcrPpm: number | null;
  codeNotation: string;
  formulaExpression: string;
}

export function formatCleanNumber(value: number, maxDecimals = 4): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Number(value.toPrecision(10));
  if (rounded === 0) return '0';
  if (Math.abs(rounded) >= 1000 && Number.isInteger(rounded)) {
    return rounded.toLocaleString('en-US');
  }
  const fixed = Number(rounded.toFixed(maxDecimals));
  return fixed.toLocaleString('en-US', {
    maximumFractionDigits: maxDecimals,
  });
}

export function calculateResistor(
  bandCount: BandCount,
  bands: ResistorColorId[],
): ResistorCalculation {
  const safeBands = normalizeBandsForCount(bands, bandCount);
  const roles = getBandRoles(bandCount);

  let significant = 0;
  let mult = 1;
  let multLabel = '×1 Ω';
  let tol = 5;
  let tcr: number | null = null;

  if (bandCount === 4) {
    const d1 = COLOR_MAP[safeBands[0]]?.digit ?? 4;
    const d2 = COLOR_MAP[safeBands[1]]?.digit ?? 7;
    significant = d1 * 10 + d2;
    mult = COLOR_MAP[safeBands[2]]?.multiplier ?? 100;
    multLabel = COLOR_MAP[safeBands[2]]?.multiplierLabel ?? '×100 Ω';
    tol = COLOR_MAP[safeBands[3]]?.tolerance ?? 5;
  } else {
    const d1 = COLOR_MAP[safeBands[0]]?.digit ?? 4;
    const d2 = COLOR_MAP[safeBands[1]]?.digit ?? 7;
    const d3 = COLOR_MAP[safeBands[2]]?.digit ?? 0;
    significant = d1 * 100 + d2 * 10 + d3;
    mult = COLOR_MAP[safeBands[3]]?.multiplier ?? 10;
    multLabel = COLOR_MAP[safeBands[3]]?.multiplierLabel ?? '×10 Ω';
    tol = COLOR_MAP[safeBands[4]]?.tolerance ?? 1;
    if (bandCount === 6 && roles[5]) {
      tcr = COLOR_MAP[safeBands[5]]?.tcr ?? 100;
    }
  }

  const ohms = Number((significant * mult).toPrecision(10));
  const kiloOhms = Number((ohms / 1_000).toPrecision(10));
  const megaOhms = Number((ohms / 1_000_000).toPrecision(10));

  let autoValue: string;
  let autoUnit: 'Ω' | 'kΩ' | 'MΩ' | 'GΩ';
  if (ohms >= 1_000_000_000) {
    autoValue = formatCleanNumber(ohms / 1_000_000_000, 4);
    autoUnit = 'GΩ';
  } else if (ohms >= 1_000_000) {
    autoValue = formatCleanNumber(megaOhms, 4);
    autoUnit = 'MΩ';
  } else if (ohms >= 1_000) {
    autoValue = formatCleanNumber(kiloOhms, 4);
    autoUnit = 'kΩ';
  } else {
    autoValue = formatCleanNumber(ohms, 4);
    autoUnit = 'Ω';
  }

  const kiloOhmsFormatted = formatCleanNumber(kiloOhms, 6);
  const ohmsFormatted = formatCleanNumber(ohms, 4);

  const minOhms = Number((ohms * (1 - tol / 100)).toPrecision(10));
  const maxOhms = Number((ohms * (1 + tol / 100)).toPrecision(10));

  const codeNotation = `${autoValue}${autoUnit.replace('Ω', '')}`;
  const formulaExpression = `${significant} ${multLabel} = ${ohmsFormatted} Ω = ${kiloOhmsFormatted} kΩ`;

  return {
    ohms,
    kiloOhms,
    megaOhms,
    significantDigits: significant,
    multiplierValue: mult,
    multiplierLabel: multLabel,
    autoValue,
    autoUnit,
    kiloOhmsFormatted,
    ohmsFormatted,
    tolerancePercent: tol,
    minOhms,
    maxOhms,
    minOhmsFormatted: formatCleanNumber(minOhms, 4),
    maxOhmsFormatted: formatCleanNumber(maxOhms, 4),
    minKiloOhmsFormatted: formatCleanNumber(minOhms / 1_000, 5),
    maxKiloOhmsFormatted: formatCleanNumber(maxOhms / 1_000, 5),
    tcrPpm: tcr,
    codeNotation,
    formulaExpression,
  };
}

const COLOR_TEXT_ALIASES: Record<string, ResistorColorId> = {
  // Arabic & Egyptian dialect variants
  اسود: 'black',
  أسود: 'black',
  بني: 'brown',
  بنى: 'brown',
  احمر: 'red',
  أحمر: 'red',
  برتقالي: 'orange',
  برتقالى: 'orange',
  اورانج: 'orange',
  أورانج: 'orange',
  اصفر: 'yellow',
  أصفر: 'yellow',
  اخضر: 'green',
  أخضر: 'green',
  ازرق: 'blue',
  أزرق: 'blue',
  لبني: 'blue',
  بنفسجي: 'violet',
  بنفسجى: 'violet',
  موف: 'violet',
  ارجواني: 'violet',
  رمادي: 'grey',
  رمادى: 'grey',
  رصاصي: 'grey',
  رصاصى: 'grey',
  ابيض: 'white',
  أبيض: 'white',
  ذهبي: 'gold',
  ذهبى: 'gold',
  دهبي: 'gold',
  دهبى: 'gold',
  فضي: 'silver',
  فضى: 'silver',
  فضه: 'silver',
  // English
  black: 'black',
  brown: 'brown',
  red: 'red',
  orange: 'orange',
  yellow: 'yellow',
  green: 'green',
  blue: 'blue',
  violet: 'violet',
  purple: 'violet',
  grey: 'grey',
  gray: 'grey',
  white: 'white',
  gold: 'gold',
  silver: 'silver',
};

export function parseColorsFromText(
  rawText: string,
  lang: 'ar' | 'en' = 'ar',
): { bandCount: BandCount; bands: ResistorColorId[]; error?: string } {
  const cleaned = rawText
    .trim()
    .toLowerCase()
    .replace(/[،,;+\-/\\|]+/g, ' ');
  const tokens = cleaned.split(/\s+/).filter(Boolean);

  if (tokens.length === 0) {
    return {
      bandCount: 4,
      bands: [],
      error:
        lang === 'en'
          ? 'Enter color names separated by spaces.'
          : 'اكتب أسماء الألوان مفصولة بمسافة.',
    };
  }

  const mapped: ResistorColorId[] = [];
  const unknown: string[] = [];

  for (const token of tokens) {
    const match = COLOR_TEXT_ALIASES[token];
    if (match) {
      mapped.push(match);
    } else {
      unknown.push(token);
    }
  }

  if (unknown.length > 0) {
    return {
      bandCount: 4,
      bands: [],
      error:
        lang === 'en'
          ? `Unknown color: "${unknown[0]}". Try names like: brown, black, red, orange, gold.`
          : `لون غير معروف: «${unknown[0]}». استخدم أسماء مثل: بني، أسود، أحمر، برتقالي، ذهبي.`,
    };
  }

  if (mapped.length < 3) {
    return {
      bandCount: 4,
      bands: [],
      error:
        lang === 'en'
          ? 'Enter at least 3 colors (or 4, 5, or 6 colors in order).'
          : 'أدخل 3 ألوان على الأقل (أو 4 أو 5 أو 6 ألوان كاملة بالترتيب).',
    };
  }

  let bandCount: BandCount = 4;
  const finalBands = [...mapped];

  if (finalBands.length === 3) {
    finalBands.push('gold');
    bandCount = 4;
  } else if (finalBands.length === 4) {
    bandCount = 4;
  } else if (finalBands.length === 5) {
    bandCount = 5;
  } else {
    bandCount = 6;
  }

  const trimmed = finalBands.slice(0, bandCount);

  // Validate digit positions
  const digitSlots = bandCount === 4 ? 2 : 3;
  for (let i = 0; i < digitSlots; i++) {
    const c = COLOR_MAP[trimmed[i]];
    if (!c || c.digit === null) {
      return {
        bandCount,
        bands: [],
        error:
          lang === 'en'
            ? `Color "${c?.nameEn ?? trimmed[i]}" cannot be used as a digit (Band ${i + 1}).`
            : `اللون «${c?.nameAr ?? trimmed[i]}» لا يُستخدم في نطاق الأرقام (النطاق ${i + 1}).`,
      };
    }
  }
  if (COLOR_MAP[trimmed[0]]?.digit === 0) {
    return {
      bandCount,
      bands: [],
      error:
        lang === 'en'
          ? 'Band 1 cannot be black.'
          : 'لا يمكن أن يكون النطاق الأول باللون الأسود.',
    };
  }

  const tolIdx = bandCount === 4 ? 3 : 4;
  if (COLOR_MAP[trimmed[tolIdx]]?.tolerance === null) {
    return {
      bandCount,
      bands: [],
      error:
        lang === 'en'
          ? `Color "${COLOR_MAP[trimmed[tolIdx]]?.nameEn}" cannot be used as tolerance in Band ${tolIdx + 1}.`
          : `اللون «${COLOR_MAP[trimmed[tolIdx]]?.nameAr}» لا يُستخدم لتحديد نسبة السماح في النطاق ${tolIdx + 1}.`,
    };
  }

  return { bandCount, bands: trimmed };
}

export function bandsFromOhms(
  targetOhms: number,
  bandCount: BandCount,
): ResistorColorId[] | null {
  if (!Number.isFinite(targetOhms) || targetOhms <= 0) return null;

  const digitsNeeded = bandCount === 4 ? 2 : 3;
  const minVal = digitsNeeded === 2 ? 0.1 : 1;
  const maxVal = digitsNeeded === 2 ? 99_000_000_000 : 999_000_000_000;
  const clamped = Math.min(Math.max(targetOhms, minVal), maxVal);

  const multiplierOptions = RESISTOR_COLORS.filter((c) => c.multiplier !== null).sort(
    (a, b) => (a.multiplier ?? 0) - (b.multiplier ?? 0),
  );

  let bestDiff = Infinity;
  let bestBands: ResistorColorId[] | null = null;

  const minSig = digitsNeeded === 2 ? 10 : 100;
  const maxSig = digitsNeeded === 2 ? 99 : 999;

  for (const multColor of multiplierOptions) {
    const mult = multColor.multiplier!;
    const rawSig = Math.round(clamped / mult);
    if (rawSig < minSig || rawSig > maxSig) continue;

    const candidateOhms = rawSig * mult;
    const diff = Math.abs(candidateOhms - clamped);
    if (diff < bestDiff) {
      bestDiff = diff;
      const digitsStr = String(rawSig);
      const digitColors = digitsStr.split('').map((ch) => {
        const num = Number(ch);
        return RESISTOR_COLORS.find((c) => c.digit === num)?.id ?? 'brown';
      });
      if (bandCount === 4) {
        bestBands = [...digitColors, multColor.id, 'gold'];
      } else if (bandCount === 5) {
        bestBands = [...digitColors, multColor.id, 'brown'];
      } else {
        bestBands = [...digitColors, multColor.id, 'brown', 'brown'];
      }
    }
  }

  return bestBands;
}

export interface ResistorPreset {
  label: string;
  subLabel: string;
  bandCount: BandCount;
  bands: ResistorColorId[];
  bodyFinish: BodyFinish;
}

export const COMMON_PRESETS: ResistorPreset[] = [
  {
    label: '220 Ω',
    subLabel: '0.22 kΩ',
    bandCount: 4,
    bands: ['red', 'red', 'brown', 'gold'],
    bodyFinish: 'beige',
  },
  {
    label: '330 Ω',
    subLabel: '0.33 kΩ',
    bandCount: 4,
    bands: ['orange', 'orange', 'brown', 'gold'],
    bodyFinish: 'beige',
  },
  {
    label: '1 kΩ',
    subLabel: '1 kΩ',
    bandCount: 4,
    bands: ['brown', 'black', 'red', 'gold'],
    bodyFinish: 'beige',
  },
  {
    label: '4.7 kΩ',
    subLabel: '4.7 kΩ',
    bandCount: 4,
    bands: ['yellow', 'violet', 'red', 'gold'],
    bodyFinish: 'beige',
  },
  {
    label: '10 kΩ',
    subLabel: '10 kΩ',
    bandCount: 4,
    bands: ['brown', 'black', 'orange', 'gold'],
    bodyFinish: 'beige',
  },
  {
    label: '47 kΩ',
    subLabel: '47 kΩ',
    bandCount: 4,
    bands: ['yellow', 'violet', 'orange', 'gold'],
    bodyFinish: 'beige',
  },
  {
    label: '100 kΩ',
    subLabel: '100 kΩ',
    bandCount: 4,
    bands: ['brown', 'black', 'yellow', 'gold'],
    bodyFinish: 'beige',
  },
  {
    label: '1 MΩ',
    subLabel: '1,000 kΩ',
    bandCount: 5,
    bands: ['brown', 'black', 'black', 'yellow', 'brown'],
    bodyFinish: 'blue',
  },
];

export const FIFTH_SPECIAL_BAND_LABELS: Partial<Record<ResistorColorId, string>> = {
  black: 'أسود (فيوزية / مانعة للحريق)',
  white: 'أبيض (غير حثية / عازلة)',
  blue: 'أزرق (موثوقية عالية)',
  yellow: 'أصفر (تحمّل نبضات)',
  red: 'أحمر (حراري خاص)',
};

export interface DecorativePreset {
  label: string;
  subLabel: string;
  hasFifthBand: boolean;
  bands: ResistorColorId[];
  bodyFinish: 'white' | 'grey';
}

export const DECORATIVE_PRESETS: DecorativePreset[] = [
  {
    label: '4.7 Ω',
    subLabel: '0.0047 kΩ',
    hasFifthBand: true,
    bands: ['yellow', 'violet', 'gold', 'gold', 'black'],
    bodyFinish: 'white',
  },
  {
    label: '0.22 Ω',
    subLabel: '0.00022 kΩ',
    hasFifthBand: true,
    bands: ['red', 'red', 'silver', 'gold', 'black'],
    bodyFinish: 'white',
  },
  {
    label: '0.47 Ω',
    subLabel: '0.00047 kΩ',
    hasFifthBand: true,
    bands: ['yellow', 'violet', 'silver', 'gold', 'black'],
    bodyFinish: 'white',
  },
  {
    label: '1 Ω',
    subLabel: '0.001 kΩ',
    hasFifthBand: true,
    bands: ['brown', 'black', 'gold', 'gold', 'black'],
    bodyFinish: 'white',
  },
  {
    label: '2.2 Ω',
    subLabel: '0.0022 kΩ',
    hasFifthBand: true,
    bands: ['red', 'red', 'gold', 'gold', 'black'],
    bodyFinish: 'white',
  },
  {
    label: '10 Ω',
    subLabel: '0.01 kΩ',
    hasFifthBand: true,
    bands: ['brown', 'black', 'black', 'gold', 'black'],
    bodyFinish: 'grey',
  },
  {
    label: '22 Ω',
    subLabel: '0.022 kΩ',
    hasFifthBand: true,
    bands: ['red', 'red', 'black', 'gold', 'black'],
    bodyFinish: 'grey',
  },
  {
    label: '47 Ω',
    subLabel: '0.047 kΩ',
    hasFifthBand: false,
    bands: ['yellow', 'violet', 'black', 'gold', 'black'],
    bodyFinish: 'white',
  },
];

export function calculateDecorativeResistor(
  bands: ResistorColorId[],
  hasFifthBand: boolean,
): ResistorCalculation & { fifthBandNoteAr: string | null } {
  const baseCalc = calculateResistor(4, bands.slice(0, 4));
  const fifthId = hasFifthBand ? bands[4] : undefined;
  const fifthBandNoteAr = fifthId
    ? FIFTH_SPECIAL_BAND_LABELS[fifthId] ?? COLOR_MAP[fifthId]?.nameAr ?? null
    : null;

  return {
    ...baseCalc,
    fifthBandNoteAr,
  };
}

