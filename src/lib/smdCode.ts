import { formatCleanNumber } from './resistor';

const EIA96_VALUES: Record<string, number> = {
  '01': 100, '02': 102, '03': 105, '04': 107, '05': 110, '06': 113, '07': 115, '08': 118,
  '09': 121, '10': 124, '11': 127, '12': 130, '13': 133, '14': 137, '15': 140, '16': 143,
  '17': 147, '18': 150, '19': 154, '20': 158, '21': 162, '22': 165, '23': 169, '24': 174,
  '25': 178, '26': 182, '27': 187, '28': 191, '29': 196, '30': 200, '31': 205, '32': 210,
  '33': 215, '34': 221, '35': 226, '36': 232, '37': 237, '38': 243, '39': 249, '40': 255,
  '41': 261, '42': 267, '43': 274, '44': 280, '45': 287, '46': 294, '47': 301, '48': 309,
  '49': 316, '50': 324, '51': 332, '52': 340, '53': 348, '54': 357, '55': 365, '56': 374,
  '57': 383, '58': 392, '59': 402, '60': 412, '61': 422, '62': 432, '63': 442, '64': 453,
  '65': 464, '66': 475, '67': 487, '68': 499, '69': 511, '70': 523, '71': 536, '72': 549,
  '73': 562, '74': 576, '75': 590, '76': 604, '77': 619, '78': 634, '79': 649, '80': 665,
  '81': 681, '82': 698, '83': 715, '84': 732, '85': 750, '86': 768, '87': 787, '88': 806,
  '89': 825, '90': 845, '91': 866, '92': 887, '93': 909, '94': 931, '95': 953, '96': 976,
};

const EIA96_MULTIPLIERS: Record<string, number> = {
  Z: 0.001,
  Y: 0.01,
  R: 0.01,
  X: 0.1,
  S: 0.1,
  A: 1,
  B: 10,
  H: 10,
  C: 100,
  D: 1_000,
  E: 10_000,
  F: 100_000,
};

const TOLERANCE_LETTERS: Record<string, number> = {
  B: 0.1,
  C: 0.25,
  D: 0.5,
  F: 1,
  G: 2,
  J: 5,
  K: 10,
  M: 20,
};

export interface PrintedCodeCalculation {
  ok: true;
  normalizedCode: string;
  systemLabelAr: string;
  ohms: number;
  kiloOhms: number;
  autoValue: string;
  autoUnit: 'Ω' | 'kΩ' | 'MΩ' | 'GΩ';
  ohmsFormatted: string;
  kiloOhmsFormatted: string;
  tolerancePercent: number | null;
  minOhmsFormatted: string | null;
  maxOhmsFormatted: string | null;
  minKiloOhmsFormatted: string | null;
  maxKiloOhmsFormatted: string | null;
  formulaExpression: string;
}

export interface PrintedCodeError {
  ok: false;
  error: string;
}

function buildSuccess(
  normalizedCode: string,
  systemLabelAr: string,
  ohms: number,
  tolerancePercent: number | null,
  formulaBase: string,
): PrintedCodeCalculation {
  const cleanOhms = Number(ohms.toPrecision(10));
  const kiloOhms = Number((cleanOhms / 1_000).toPrecision(10));
  const megaOhms = Number((cleanOhms / 1_000_000).toPrecision(10));

  let autoValue: string;
  let autoUnit: 'Ω' | 'kΩ' | 'MΩ' | 'GΩ';
  if (cleanOhms >= 1_000_000_000) {
    autoValue = formatCleanNumber(cleanOhms / 1_000_000_000, 4);
    autoUnit = 'GΩ';
  } else if (cleanOhms >= 1_000_000) {
    autoValue = formatCleanNumber(megaOhms, 4);
    autoUnit = 'MΩ';
  } else if (cleanOhms >= 1_000) {
    autoValue = formatCleanNumber(kiloOhms, 4);
    autoUnit = 'kΩ';
  } else {
    autoValue = formatCleanNumber(cleanOhms, 4);
    autoUnit = 'Ω';
  }

  const ohmsFormatted = formatCleanNumber(cleanOhms, 5);
  const kiloOhmsFormatted = formatCleanNumber(kiloOhms, 6);

  let minOhmsFormatted: string | null = null;
  let maxOhmsFormatted: string | null = null;
  let minKiloOhmsFormatted: string | null = null;
  let maxKiloOhmsFormatted: string | null = null;

  if (tolerancePercent !== null && cleanOhms > 0) {
    const minOhms = Number((cleanOhms * (1 - tolerancePercent / 100)).toPrecision(10));
    const maxOhms = Number((cleanOhms * (1 + tolerancePercent / 100)).toPrecision(10));
    minOhmsFormatted = formatCleanNumber(minOhms, 4);
    maxOhmsFormatted = formatCleanNumber(maxOhms, 4);
    minKiloOhmsFormatted = formatCleanNumber(minOhms / 1_000, 5);
    maxKiloOhmsFormatted = formatCleanNumber(maxOhms / 1_000, 5);
  }

  return {
    ok: true,
    normalizedCode,
    systemLabelAr,
    ohms: cleanOhms,
    kiloOhms,
    autoValue,
    autoUnit,
    ohmsFormatted,
    kiloOhmsFormatted,
    tolerancePercent,
    minOhmsFormatted,
    maxOhmsFormatted,
    minKiloOhmsFormatted,
    maxKiloOhmsFormatted,
    formulaExpression: `${formulaBase} = ${ohmsFormatted} Ω = ${kiloOhmsFormatted} kΩ`,
  };
}

export function parsePrintedResistorCode(
  rawInput: string,
  lang: 'ar' | 'en' = 'ar',
): PrintedCodeCalculation | PrintedCodeError {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      ok: false,
      error:
        lang === 'en'
          ? 'Enter the code printed on the resistor (e.g. 103, 4K7, or 01C).'
          : 'أدخل الكود أو الرقم المطبوع على المقاومة (مثل 103 أو 4K7 أو 01C).',
    };
  }

  // Normalize Arabic-Indic digits to ASCII digits if entered
  const asciiDigits = trimmed.replace(/[٠-٩]/g, (d) =>
    String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)),
  );

  // Strip optional wattage prefix like "5W 4K7 J" or "10W" and Ω symbol
  let cleaned = asciiDigits
    .toUpperCase()
    .replace(/\b\d+(?:\.\d+)?\s*W\b/g, ' ')
    .replace(/OHM[S]?/g, '')
    .replace(/Ω/g, '')
    .replace(/\s+/g, '');

  if (!cleaned) {
    return {
      ok: false,
      error:
        lang === 'en'
          ? 'Enter a valid resistor code after the wattage rating.'
          : 'أدخل رمز مقاومة صالحاً بعد قيمة القدرة (الواط).',
    };
  }

  // 1. Zero-ohm jumper (0, 00, 000, 0000)
  if (/^0{1,4}$/.test(cleaned)) {
    return buildSuccess(
      cleaned,
      lang === 'en' ? 'Zero-Ohm Jumper' : 'مقاومة صفرية (Jumper)',
      0,
      null,
      '0 Ω',
    );
  }

  // 2. EIA-96 1% code: exactly 2 digits (01..96) + 1 EIA-96 multiplier letter
  const eiaMatch = /^(\d{2})([ZYRXSABHCDEF])$/.exec(cleaned);
  if (eiaMatch) {
    const [, idxStr, multChar] = eiaMatch;
    const baseVal = EIA96_VALUES[idxStr];
    const mult = EIA96_MULTIPLIERS[multChar];
    if (baseVal !== undefined && mult !== undefined) {
      const ohms = baseVal * mult;
      return buildSuccess(
        cleaned,
        lang === 'en' ? 'EIA-96 Precision Code (±1%)' : 'كود EIA-96 دقيق (±1%)',
        ohms,
        1,
        `${baseVal} × ${formatCleanNumber(mult, 4)}`,
      );
    }
  }

  // Extract optional trailing tolerance letter ONLY when preceded by R/K/M format or numeric with Ω-style suffix (e.g. 4K7J, 100RJ, 10KF)
  // Carefully distinguish 10K (10 kΩ) from 10KJ (10 kΩ ±5%)
  let detectedTol: number | null = null;
  let body = cleaned;

  const rkmWithTolMatch = /^([0-9]*[RKM][0-9]*|[0-9]+(?:\.[0-9]+)?[KM])([BCDFGJKM])$/.exec(
    cleaned,
  );
  if (rkmWithTolMatch) {
    body = rkmWithTolMatch[1];
    detectedTol = TOLERANCE_LETTERS[rkmWithTolMatch[2]] ?? null;
  }

  // 3. R / K / M decimal letter notation (e.g. 4R7, R22, 0R47, 4K7, 10K, K47, 2M2, 1M)
  const rkmMatch = /^(\d*)([RKM])(\d*)$/.exec(body);
  if (rkmMatch) {
    const [, left, unitChar, right] = rkmMatch;
    if (left === '' && right === '') {
      return {
        ok: false,
        error:
          lang === 'en'
            ? 'Incomplete format. Example: 4R7, 4K7, or 10K.'
            : 'الصيغة غير مكتملة. مثال: 4R7 أو 4K7 أو 10K.',
      };
    }
    const numStr = `${left || '0'}.${right || '0'}`;
    const baseNum = Number(numStr);
    if (!Number.isFinite(baseNum)) {
      return {
        ok: false,
        error:
          lang === 'en'
            ? 'Could not parse digits in code.'
            : 'تعذر قراءة الرقم داخل الكود.',
      };
    }
    const unitMult = unitChar === 'K' ? 1_000 : unitChar === 'M' ? 1_000_000 : 1;
    const ohms = baseNum * unitMult;
    const formulaLabel =
      unitChar === 'K'
        ? `${baseNum} × 1,000`
        : unitChar === 'M'
          ? `${baseNum} × 1,000,000`
          : `${baseNum} × 1`;

    return buildSuccess(
      cleaned,
      lang === 'en' ? 'R/K/M Letter Notation' : 'ترميز حرفي (R/K/M)',
      ohms,
      detectedTol,
      formulaLabel,
    );
  }

  // 4. Plain decimal with K or M suffix (e.g. 4.7K, 2.2M, 4.7R)
  const decUnitMatch = /^(\d+\.\d+)([RKM])$/.exec(body);
  if (decUnitMatch) {
    const num = Number(decUnitMatch[1]);
    const unitChar = decUnitMatch[2];
    const unitMult = unitChar === 'K' ? 1_000 : unitChar === 'M' ? 1_000_000 : 1;
    const ohms = num * unitMult;
    return buildSuccess(
      cleaned,
      lang === 'en' ? 'Direct R/K/M Value' : 'قيمة مباشرة بترميز R/K/M',
      ohms,
      detectedTol,
      `${num} × ${formatCleanNumber(unitMult, 0)}`,
    );
  }

  // 5. 3-digit SMD code (e.g. 103, 472, 221, 100)
  if (/^\d{3}$/.test(cleaned)) {
    const sig = Number(cleaned.slice(0, 2));
    const exp = Number(cleaned[2]);
    const mult = Math.pow(10, exp);
    const ohms = sig * mult;
    return buildSuccess(
      cleaned,
      lang === 'en' ? '3-Digit SMD Code (±5%)' : 'كود SMD ثلاثي الأرقام (±5%)',
      ohms,
      5,
      `${sig} × 10^${exp}`,
    );
  }

  // 6. 4-digit SMD code (e.g. 1002, 4701, 4992, 1000)
  if (/^\d{4}$/.test(cleaned)) {
    const sig = Number(cleaned.slice(0, 3));
    const exp = Number(cleaned[3]);
    const mult = Math.pow(10, exp);
    const ohms = sig * mult;
    return buildSuccess(
      cleaned,
      lang === 'en' ? '4-Digit Precision SMD (±1%)' : 'كود SMD رباعي دقيق (±1%)',
      ohms,
      1,
      `${sig} × 10^${exp}`,
    );
  }

  // 7. Direct numeric Ohms (e.g. 47, 10, 4.7)
  if (/^\d+(?:\.\d+)?$/.test(cleaned)) {
    const val = Number(cleaned);
    if (Number.isFinite(val) && val >= 0) {
      return buildSuccess(
        cleaned,
        lang === 'en' ? 'Direct Ohm Value' : 'قيمة أوم مباشرة',
        val,
        null,
        `${formatCleanNumber(val, 4)} Ω`,
      );
    }
  }

  return {
    ok: false,
    error:
      lang === 'en'
        ? 'Unrecognized code format. Examples: 103, 4702, 4K7, R22, 2M2, 01C, 10K.'
        : 'صيغة الكود غير معروفة. أمثلة صحيحة: 103، 4702، 4K7، R22، 2M2، 01C، 10K.',
  };
}

export const COMMON_SMD_EXAMPLES: { code: string; desc: string }[] = [
  { code: '103', desc: '10 kΩ' },
  { code: '472', desc: '4.7 kΩ' },
  { code: '102', desc: '1 kΩ' },
  { code: '221', desc: '220 Ω' },
  { code: '4702', desc: '47 kΩ (1%)' },
  { code: '4K7', desc: '4.7 kΩ' },
  { code: 'R22', desc: '0.22 Ω' },
  { code: '01C', desc: '10 kΩ (EIA-96)' },
];
