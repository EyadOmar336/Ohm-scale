import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import type { PushSubscription } from 'web-push';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const require = createRequire(import.meta.url);
const webpush = require('web-push') as typeof import('web-push');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const VALID_COLORS = new Set([
  'black',
  'brown',
  'red',
  'orange',
  'yellow',
  'green',
  'blue',
  'violet',
  'grey',
  'white',
  'gold',
  'silver',
]);

const DIGIT_VALUES: Record<string, number> = {
  black: 0,
  brown: 1,
  red: 2,
  orange: 3,
  yellow: 4,
  green: 5,
  blue: 6,
  violet: 7,
  grey: 8,
  white: 9,
};

const MULTIPLIER_VALUES: Record<string, number> = {
  black: 1,
  brown: 10,
  red: 100,
  orange: 1_000,
  yellow: 10_000,
  green: 100_000,
  blue: 1_000_000,
  violet: 10_000_000,
  grey: 100_000_000,
  white: 1_000_000_000,
  gold: 0.1,
  silver: 0.01,
};

function normalizeColorName(raw: string): string {
  const c = raw.trim().toLowerCase();
  if (c === 'gray') return 'grey';
  if (c === 'purple') return 'violet';
  if (c === 'tan' || c === 'beige') return 'brown';
  if (VALID_COLORS.has(c)) return c;
  return 'brown';
}

function computeQuickOhms(bandCount: number, bands: string[]): number | null {
  if (bandCount === 4 && bands.length >= 3) {
    const d1 = DIGIT_VALUES[bands[0]];
    const d2 = DIGIT_VALUES[bands[1]];
    const mult = MULTIPLIER_VALUES[bands[2]];
    if (d1 === undefined || d2 === undefined || mult === undefined) return null;
    return Number(((d1 * 10 + d2) * mult).toPrecision(10));
  }
  if ((bandCount === 5 || bandCount === 6) && bands.length >= 4) {
    const d1 = DIGIT_VALUES[bands[0]];
    const d2 = DIGIT_VALUES[bands[1]];
    const d3 = DIGIT_VALUES[bands[2]];
    const mult = MULTIPLIER_VALUES[bands[3]];
    if (d1 === undefined || d2 === undefined || d3 === undefined || mult === undefined) return null;
    return Number(((d1 * 100 + d2 * 10 + d3) * mult).toPrecision(10));
  }
  return null;
}

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

const SMD_EIA96_VALUES: Record<string, number> = {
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

const SMD_EIA96_MULT: Record<string, number> = {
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

function computeQuickSmdOhms(
  rawCode: string,
): { normalizedCode: string; ohms: number } | null {
  const cleaned = rawCode
    .trim()
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .toUpperCase()
    .replace(/OHM[S]?/g, '')
    .replace(/Ω/g, '')
    .replace(/\s+/g, '');

  if (!cleaned) return null;

  if (/^0{1,4}$/.test(cleaned)) {
    return { normalizedCode: cleaned, ohms: 0 };
  }

  const eiaMatch = /^(\d{2})([ZYRXSABHCDEF])$/.exec(cleaned);
  if (eiaMatch) {
    const baseVal = SMD_EIA96_VALUES[eiaMatch[1]];
    const mult = SMD_EIA96_MULT[eiaMatch[2]];
    if (baseVal !== undefined && mult !== undefined) {
      return {
        normalizedCode: cleaned,
        ohms: Number((baseVal * mult).toPrecision(10)),
      };
    }
  }

  let body = cleaned;
  const rkmTol = /^([0-9]*[RKM][0-9]*|[0-9]+(?:\.[0-9]+)?[KM])([BCDFGJKM])$/.exec(cleaned);
  if (rkmTol) {
    body = rkmTol[1];
  }

  const rkmMatch = /^(\d*)([RKM])(\d*)$/.exec(body);
  if (rkmMatch && (rkmMatch[1] !== '' || rkmMatch[3] !== '')) {
    const baseNum = Number(`${rkmMatch[1] || '0'}.${rkmMatch[3] || '0'}`);
    if (Number.isFinite(baseNum)) {
      const mult = rkmMatch[2] === 'K' ? 1_000 : rkmMatch[2] === 'M' ? 1_000_000 : 1;
      return {
        normalizedCode: cleaned,
        ohms: Number((baseNum * mult).toPrecision(10)),
      };
    }
  }

  const decUnitMatch = /^(\d+\.\d+)([RKM])$/.exec(body);
  if (decUnitMatch) {
    const num = Number(decUnitMatch[1]);
    const mult = decUnitMatch[2] === 'K' ? 1_000 : decUnitMatch[2] === 'M' ? 1_000_000 : 1;
    if (Number.isFinite(num)) {
      return {
        normalizedCode: cleaned,
        ohms: Number((num * mult).toPrecision(10)),
      };
    }
  }

  if (/^\d{3}$/.test(cleaned)) {
    const sig = Number(cleaned.slice(0, 2));
    const exp = Number(cleaned[2]);
    return {
      normalizedCode: cleaned,
      ohms: Number((sig * Math.pow(10, exp)).toPrecision(10)),
    };
  }

  if (/^\d{4}$/.test(cleaned)) {
    const sig = Number(cleaned.slice(0, 3));
    const exp = Number(cleaned[3]);
    return {
      normalizedCode: cleaned,
      ohms: Number((sig * Math.pow(10, exp)).toPrecision(10)),
    };
  }

  if (/^\d+(?:\.\d+)?$/.test(cleaned)) {
    const val = Number(cleaned);
    if (Number.isFinite(val) && val >= 0) {
      return { normalizedCode: cleaned, ohms: Number(val.toPrecision(10)) };
    }
  }

  return null;
}

interface StoredSubscription {
  endpoint: string;
  subscription: PushSubscription;
  clientId: string;
  lang: 'ar' | 'en';
  dailyReminderEnabled: boolean;
  reminderHour: number;
  timezoneOffsetMinutes: number;
  lastDailySentDate?: string;
  updatedAt: number;
}

interface AnalyzedResistorResult {
  resistorDetected: boolean;
  resistorKind?: 'bands' | 'smd';
  printedCode?: string;
  bandCount: 4 | 5 | 6;
  isFusibleFiveBand: boolean;
  bands: string[];
  bodyType: 'beige' | 'blue' | 'green' | 'white' | 'grey';
  confidence: 'high' | 'medium' | 'low';
  ohms?: number | null;
  noteAr: string;
}

interface StoredScanJob {
  jobId: string;
  clientId: string;
  lang: 'ar' | 'en';
  status: 'processing' | 'done' | 'error';
  result?: AnalyzedResistorResult;
  error?: string;
  acked: boolean;
  notified: boolean;
  createdAt: number;
  updatedAt: number;
}

interface PushStoreData {
  vapidKeys: {
    publicKey: string;
    privateKey: string;
  };
  subscriptions: Record<string, StoredSubscription>;
  jobs: Record<string, StoredScanJob>;
}

const DATA_DIR = path.resolve(__dirname, '.data');
const STORE_PATH = path.resolve(DATA_DIR, 'push-store.json');

function loadOrCreateStore(): PushStoreData {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PushStoreData>;
      if (parsed.vapidKeys?.publicKey && parsed.vapidKeys?.privateKey) {
        return {
          vapidKeys: parsed.vapidKeys,
          subscriptions: parsed.subscriptions ?? {},
          jobs: parsed.jobs ?? {},
        };
      }
    }
  } catch (err) {
    console.warn('Could not read push store, creating fresh store:', err);
  }

  const envPub = process.env.VAPID_PUBLIC_KEY;
  const envPriv = process.env.VAPID_PRIVATE_KEY;
  const vapidKeys =
    envPub && envPriv
      ? { publicKey: envPub, privateKey: envPriv }
      : webpush.generateVAPIDKeys();

  const initial: PushStoreData = {
    vapidKeys,
    subscriptions: {},
    jobs: {},
  };
  saveStore(initial);
  return initial;
}

function saveStore(data: PushStoreData): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    // Prune jobs older than 7 days or keep latest 200
    const entries = Object.entries(data.jobs);
    if (entries.length > 200) {
      const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
      const kept = entries
        .filter(([, job]) => job.createdAt >= cutoff)
        .sort((a, b) => b[1].createdAt - a[1].createdAt)
        .slice(0, 200);
      data.jobs = Object.fromEntries(kept);
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Failed to persist push store:', err);
  }
}

const pushStore = loadOrCreateStore();

webpush.setVapidDetails(
  'mailto:www.eyadomar553@gmail.com',
  pushStore.vapidKeys.publicKey,
  pushStore.vapidKeys.privateKey,
);

function formatCompactOhmsLabel(ohms: number | null | undefined): string {
  if (ohms === null || ohms === undefined || !Number.isFinite(ohms)) return '';
  if (ohms >= 1_000_000) return `${Number((ohms / 1_000_000).toPrecision(4))} MΩ`;
  if (ohms >= 1_000) return `${Number((ohms / 1_000).toPrecision(4))} kΩ`;
  return `${Number(ohms.toPrecision(4))} Ω`;
}

async function sendWebPushToClient(
  clientId: string,
  payloadObj: Record<string, unknown>,
): Promise<boolean> {
  const targets = Object.values(pushStore.subscriptions).filter(
    (s) => s.clientId === clientId,
  );
  if (targets.length === 0) return false;

  const payload = JSON.stringify(payloadObj);
  let sentAny = false;
  let storeChanged = false;

  await Promise.all(
    targets.map(async (sub) => {
      try {
        await webpush.sendNotification(sub.subscription, payload, {
          TTL: 60 * 60 * 12,
          urgency: 'high',
        });
        sentAny = true;
      } catch (err: unknown) {
        const statusCode =
          typeof err === 'object' && err !== null && 'statusCode' in err
            ? (err as { statusCode?: number }).statusCode
            : undefined;
        if (statusCode === 404 || statusCode === 410) {
          delete pushStore.subscriptions[sub.endpoint];
          storeChanged = true;
        }
      }
    }),
  );

  if (storeChanged) {
    saveStore(pushStore);
  }
  return sentAny;
}

class AnalysisHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function analyzeResistorImage(
  imageBase64: string,
  rawMimeType?: unknown,
): Promise<AnalyzedResistorResult> {
  if (!ai) {
    throw new AnalysisHttpError(
      500,
      'مفتاح خدمة التحليل غير متوفر حالياً. يرجى التحقق من إعدادات المفاتيح.',
    );
  }

  const mimeType =
    typeof rawMimeType === 'string' && rawMimeType.startsWith('image/')
      ? rawMimeType
      : 'image/jpeg';

  const cleanBase64 = imageBase64.includes(',')
    ? imageBase64.split(',')[1]
    : imageBase64;

  if (!cleanBase64 || cleanBase64.length < 32) {
    throw new AnalysisHttpError(400, 'بيانات الصورة غير مكتملة.');
  }

  const systemInstruction = `Expert IEC 60062 axial resistor color-band AND printed SMD chip resistor reader.
Rules:
1. First decide whether the main resistor in focus is a color-banded resistor (resistorKind: "bands") OR a surface-mount / printed-code resistor chip with alphanumeric markings on top (resistorKind: "smd").
2. When resistorKind is "bands":
   - Ignore glare and body tint (beige, blue, green, white, grey).
   - Read bands from first significant digit to tolerance band (usually gold/silver/spaced at end).
   - Fusible/Flameproof white or grey ceramic 5-band resistors: Band 3 can be gold (x0.1) or silver (x0.01), Band 4 tolerance (gold/silver), Band 5 black/white safety band (e.g. yellow,violet,gold,gold,black = 4.7Ω ±5%). Set isFusibleFiveBand: true.
   - Valid lowercase IDs ONLY: black, brown, red, orange, yellow, green, blue, violet, grey, white, gold, silver. Band 1 cannot be black/gold/silver.
   - Set printedCode: "".
3. When resistorKind is "smd":
   - Read the exact alphanumeric resistance code printed ON TOP of the SMD resistor chip body (examples: 103, 472, 221, 1002, 4701, 4R7, 4K7, R22, 01C, 000, 0).
   - Do NOT mistake PCB silkscreen designators next to the part (such as R1, R12, R24, C3) for the resistor's value code.
   - Return uppercase ASCII characters only in printedCode, set bands: [], bandCount: 4, isFusibleFiveBand: false, bodyType: "beige".
4. If no resistor or readable bands/code are clearly visible, set resistorDetected: false.
5. Return concise, grammatically accurate Arabic noteAr.`;

  const baseSchema = {
    type: Type.OBJECT,
    properties: {
      resistorDetected: { type: Type.BOOLEAN },
      resistorKind: { type: Type.STRING },
      printedCode: { type: Type.STRING },
      bandCount: { type: Type.INTEGER },
      isFusibleFiveBand: { type: Type.BOOLEAN },
      bands: { type: Type.ARRAY, items: { type: Type.STRING } },
      bodyType: { type: Type.STRING },
      confidence: { type: Type.STRING },
      noteAr: { type: Type.STRING },
    },
    required: [
      'resistorDetected',
      'resistorKind',
      'printedCode',
      'bandCount',
      'isFusibleFiveBand',
      'bands',
      'bodyType',
      'confidence',
      'noteAr',
    ],
  };

  const requestContents = {
    parts: [
      {
        inlineData: {
          mimeType,
          data: cleanBase64,
        },
      },
      {
        text: 'Detect whether this resistor uses color bands or a printed SMD code, and extract the exact bands or printedCode in reading order.',
      },
    ],
  };

  const modelsToTry = [
    { model: 'gemini-3.5-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
  ] as const;

  let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
  let lastError: unknown = null;

  for (const { model, thinkingLevel } of modelsToTry) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const candidate = await ai.models.generateContent({
          model,
          contents: requestContents,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: baseSchema,
            thinkingConfig: { thinkingLevel },
          },
        });
        if (candidate) {
          response = candidate;
          break;
        }
      } catch (err: unknown) {
        lastError = err;
        const errMsg = err instanceof Error ? err.message : String(err);
        const isTransient =
          errMsg.includes('503') ||
          errMsg.includes('UNAVAILABLE') ||
          errMsg.includes('500') ||
          errMsg.includes('INTERNAL') ||
          errMsg.includes('fetch failed');
        if (!isTransient) {
          throw err;
        }
        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 350));
        }
      }
    }
    if (response) break;
  }

  if (!response) {
    throw lastError ?? new Error('503 UNAVAILABLE');
  }

  const rawText = (response.text ?? '{}')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const parsed = JSON.parse(rawText) as {
    resistorDetected?: boolean;
    resistorKind?: string;
    printedCode?: string;
    bandCount?: number;
    isFusibleFiveBand?: boolean;
    bands?: string[];
    bodyType?: string;
    confidence?: string;
    noteAr?: string;
  };

  if (!parsed.resistorDetected) {
    return {
      resistorDetected: false,
      resistorKind: 'bands',
      printedCode: '',
      bandCount: 4,
      isFusibleFiveBand: false,
      bands: [],
      bodyType: 'beige',
      confidence: 'low',
      noteAr:
        parsed.noteAr ||
        'لم نتمكن من رؤية مقاومة كهربائية أو كود SMD بوضوح في الصورة. جرّب تقريب الكاميرا مع إضاءة جيدة وخلفية سادة.',
    };
  }

  const rawConf = (parsed.confidence || '').toLowerCase();
  const confidence =
    rawConf === 'high' || rawConf === 'medium' || rawConf === 'low'
      ? rawConf
      : 'medium';

  const rawPrintedCode =
    typeof parsed.printedCode === 'string' ? parsed.printedCode.trim() : '';
  const hasRawBands = Array.isArray(parsed.bands) && parsed.bands.length >= 3;
  const wantsSmd =
    parsed.resistorKind === 'smd' || (Boolean(rawPrintedCode) && !hasRawBands);

  if (wantsSmd) {
    const smdCheck = rawPrintedCode ? computeQuickSmdOhms(rawPrintedCode) : null;
    if (smdCheck) {
      return {
        resistorDetected: true,
        resistorKind: 'smd',
        printedCode: smdCheck.normalizedCode,
        bandCount: 4,
        isFusibleFiveBand: false,
        bands: [],
        bodyType: 'beige',
        confidence,
        ohms: smdCheck.ohms,
        noteAr:
          parsed.noteAr ||
          `تمت قراءة كود مقاومة SMD (${smdCheck.normalizedCode}) بنجاح وإدخاله في حاسبة الأكواد المطبوعة.`,
      };
    }

    if (!hasRawBands) {
      return {
        resistorDetected: false,
        resistorKind: 'smd',
        printedCode: '',
        bandCount: 4,
        isFusibleFiveBand: false,
        bands: [],
        bodyType: 'beige',
        confidence: 'low',
        noteAr:
          parsed.noteAr ||
          'لم نتمكن من قراءة الكود المطبوع على مقاومة SMD بوضوح. قرّب الكاميرا مع إضاءة متوازنة وتجنّب الانعكاس.',
      };
    }
  }

  const rawBands = Array.isArray(parsed.bands) ? parsed.bands.map(normalizeColorName) : [];
  let bandCount: 4 | 5 | 6 = 4;
  if (parsed.bandCount === 5 || rawBands.length === 5) bandCount = 5;
  else if (parsed.bandCount === 6 || rawBands.length === 6) bandCount = 6;

  const normalizedBands = [...rawBands];
  while (normalizedBands.length < bandCount) {
    normalizedBands.push(normalizedBands.length === bandCount - 1 ? 'gold' : 'brown');
  }
  const finalBands = normalizedBands.slice(0, bandCount);

  const isFusibleFiveBand =
    Boolean(parsed.isFusibleFiveBand) ||
    (bandCount === 5 &&
      (finalBands[2] === 'gold' ||
        finalBands[2] === 'silver' ||
        ((parsed.bodyType === 'white' || parsed.bodyType === 'grey') &&
          (finalBands[4] === 'black' || finalBands[4] === 'white'))));

  const digitSlots = bandCount === 4 || isFusibleFiveBand ? 2 : 3;
  for (let i = 0; i < digitSlots; i++) {
    if (finalBands[i] === 'gold' || finalBands[i] === 'silver') {
      finalBands[i] = 'yellow';
    }
  }
  if (finalBands[0] === 'black') {
    finalBands[0] = 'brown';
  }

  const ohms = isFusibleFiveBand
    ? computeQuickOhms(4, finalBands.slice(0, 4))
    : computeQuickOhms(bandCount, finalBands);

  const rawBody = (parsed.bodyType || '').toLowerCase();
  const bodyType =
    rawBody.includes('blue')
      ? 'blue'
      : rawBody.includes('green')
        ? 'green'
        : rawBody.includes('white')
          ? 'white'
          : rawBody.includes('grey') || rawBody.includes('gray')
            ? 'grey'
            : 'beige';

  return {
    resistorDetected: true,
    resistorKind: 'bands',
    printedCode: '',
    bandCount,
    isFusibleFiveBand,
    bands: finalBands,
    bodyType,
    confidence,
    ohms,
    noteAr:
      parsed.noteAr ||
      'تمت قراءة الألوان بنجاح. يمكنك النقر على أي نطاق على الرسم لتعديله يدوياً إذا اختلفت الإضاءة.',
  };
}

function mapAnalysisError(err: unknown): { status: number; message: string } {
  if (err instanceof AnalysisHttpError) {
    return { status: err.status, message: err.message };
  }
  const message = err instanceof Error ? err.message : String(err);
  if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'مفتاح API غير صالح أو غير مُفعّل. يرجى التحقق من Settings > Secrets.',
    };
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return {
      status: 429,
      message: 'تم تجاوز حد الطلبات المؤقت. يرجى الانتظار لحظة والمحاولة مجدداً.',
    };
  }
  if (message.includes('503') || message.includes('UNAVAILABLE')) {
    return {
      status: 503,
      message: 'خدمة تحليل الصور تشهد ضغطاً مؤقتاً حالياً. يرجى الضغط على إعادة المحاولة بعد ثوانٍ.',
    };
  }
  return {
    status: 500,
    message: 'تعذر تحليل الصورة حالياً. تأكد من وضوح الصورة وحاول مرة أخرى.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  const findApkFile = (requestedName?: string): { fileName: string; fullPath: string; sizeBytes: number } | null => {
    const candidateDirs = [
      path.resolve(__dirname, 'public', 'APK145'),
      path.resolve(__dirname, 'dist', 'APK145'),
    ];
    for (const dir of candidateDirs) {
      if (!fs.existsSync(dir)) continue;
      if (requestedName) {
        const safeName = path.basename(requestedName);
        if (!/^[A-Za-z0-9._-]+\.apk$/i.test(safeName)) continue;
        const target = path.resolve(dir, safeName);
        if (target.startsWith(dir + path.sep) && fs.existsSync(target) && fs.statSync(target).isFile()) {
          return { fileName: safeName, fullPath: target, sizeBytes: fs.statSync(target).size };
        }
      } else {
        const entries = fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.apk'));
        const preferred = entries.find((f) => f.toLowerCase() === 'apk145.apk') ?? entries[0];
        if (preferred) {
          const target = path.resolve(dir, preferred);
          if (target.startsWith(dir + path.sep) && fs.statSync(target).isFile()) {
            return { fileName: preferred, fullPath: target, sizeBytes: fs.statSync(target).size };
          }
        }
      }
    }
    return null;
  };

  app.get('/api/apk-info', (_req, res) => {
    const found = findApkFile();
    if (found) {
      return res.json({
        available: true,
        folderName: 'APK145',
        fileName: found.fileName,
        sizeBytes: found.sizeBytes,
        downloadUrl: `/api/apk-download/${encodeURIComponent(found.fileName)}`,
      });
    }
    return res.json({
      available: false,
      folderName: 'APK145',
      fileName: null,
      sizeBytes: null,
      downloadUrl: null,
    });
  });

  app.get('/api/apk-download/:filename', (req, res) => {
    const found = findApkFile(req.params.filename);
    if (!found) {
      return res.status(404).json({
        error: 'ملف APK145.apk غير موجود حالياً داخل مجلد public/APK145.',
      });
    }
    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    return res.download(found.fullPath, found.fileName);
  });

  app.post('/api/analyze-resistor', async (req, res) => {
    try {
      const body = req.body as { imageBase64?: unknown; mimeType?: unknown };
      if (typeof body.imageBase64 !== 'string' || !body.imageBase64.trim()) {
        return res.status(400).json({ error: 'لم يتم إرسال صورة صالحة للتحليل.' });
      }
      const result = await analyzeResistorImage(body.imageBase64, body.mimeType);
      return res.json(result);
    } catch (err: unknown) {
      const mapped = mapAnalysisError(err);
      console.error('Resistor analysis error:', mapped.message);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/scan-jobs', async (req, res) => {
    const body = req.body as {
      jobId?: unknown;
      clientId?: unknown;
      imageBase64?: unknown;
      mimeType?: unknown;
      lang?: unknown;
    };

    const jobId =
      typeof body.jobId === 'string' && body.jobId.trim()
        ? body.jobId.trim()
        : `scan-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const clientId =
      typeof body.clientId === 'string' && body.clientId.trim()
        ? body.clientId.trim()
        : 'default-client';
    const lang: 'ar' | 'en' = body.lang === 'en' ? 'en' : 'ar';

    if (typeof body.imageBase64 !== 'string' || !body.imageBase64.trim()) {
      return res.status(400).json({ error: 'لم يتم إرسال صورة صالحة للتحليل.' });
    }

    const now = Date.now();
    pushStore.jobs[jobId] = {
      jobId,
      clientId,
      lang,
      status: 'processing',
      acked: false,
      notified: false,
      createdAt: now,
      updatedAt: now,
    };
    saveStore(pushStore);

    try {
      const result = await analyzeResistorImage(body.imageBase64, body.mimeType);
      const job = pushStore.jobs[jobId];
      if (job) {
        job.status = 'done';
        job.result = result;
        job.updatedAt = Date.now();
        saveStore(pushStore);

        // If user closed the app/SW before acknowledging, deliver Web Push notification
        const isDetectedValid =
          result.resistorDetected &&
          (result.resistorKind === 'smd'
            ? Boolean(result.printedCode)
            : (result.bands?.length ?? 0) >= 4);
        if (isDetectedValid) {
          setTimeout(() => {
            const current = pushStore.jobs[jobId];
            if (!current || current.acked || current.notified) return;
            const valueLabel = formatCompactOhmsLabel(result.ohms);
            void sendWebPushToClient(clientId, {
              type: 'scan_complete',
              jobId,
              lang,
              valueLabel,
              result,
            }).then((sent) => {
              if (sent && pushStore.jobs[jobId]) {
                pushStore.jobs[jobId].notified = true;
                saveStore(pushStore);
              }
            });
          }, 1800);
        }
      }

      return res.json({ jobId, ...result });
    } catch (err: unknown) {
      const mapped = mapAnalysisError(err);
      const job = pushStore.jobs[jobId];
      if (job) {
        job.status = 'error';
        job.error = mapped.message;
        job.updatedAt = Date.now();
        saveStore(pushStore);
      }
      console.error('Scan job error:', mapped.message);
      return res.status(mapped.status).json({ jobId, error: mapped.message });
    }
  });

  app.get('/api/scan-jobs/status/:jobId', (req, res) => {
    const job = pushStore.jobs[req.params.jobId];
    if (!job) {
      return res.status(404).json({ status: 'not_found' });
    }
    return res.json({
      jobId: job.jobId,
      status: job.status,
      result: job.result,
      error: job.error,
    });
  });

  app.get('/api/scan-jobs/pending', (req, res) => {
    const clientId =
      typeof req.query.clientId === 'string' ? req.query.clientId.trim() : '';
    if (!clientId) {
      return res.json({ jobs: [] });
    }
    const jobs = Object.values(pushStore.jobs)
      .filter(
        (job) =>
          job.clientId === clientId &&
          !job.acked &&
          job.status === 'done' &&
          job.result?.resistorDetected &&
          (job.result.resistorKind === 'smd'
            ? Boolean(job.result.printedCode)
            : (job.result.bands?.length ?? 0) >= 4),
      )
      .sort((a, b) => a.createdAt - b.createdAt)
      .map((job) => ({
        jobId: job.jobId,
        createdAt: job.createdAt,
        result: job.result,
      }));
    return res.json({ jobs });
  });

  app.post('/api/scan-jobs/ack', (req, res) => {
    const body = req.body as { jobIds?: unknown };
    const jobIds = Array.isArray(body.jobIds)
      ? body.jobIds.filter((id): id is string => typeof id === 'string')
      : [];
    let changed = false;
    for (const id of jobIds) {
      if (pushStore.jobs[id]) {
        pushStore.jobs[id].acked = true;
        pushStore.jobs[id].updatedAt = Date.now();
        changed = true;
      }
    }
    if (changed) saveStore(pushStore);
    return res.json({ ok: true });
  });

  app.post('/api/scan-jobs/notified', (req, res) => {
    const body = req.body as { jobId?: unknown };
    if (typeof body.jobId === 'string' && pushStore.jobs[body.jobId]) {
      pushStore.jobs[body.jobId].notified = true;
      pushStore.jobs[body.jobId].updatedAt = Date.now();
      saveStore(pushStore);
    }
    return res.json({ ok: true });
  });

  app.get('/api/push/vapid-public-key', (_req, res) => {
    res.json({ publicKey: pushStore.vapidKeys.publicKey });
  });

  app.post('/api/push/subscribe', (req, res) => {
    const body = req.body as {
      subscription?: PushSubscription;
      clientId?: unknown;
      lang?: unknown;
      dailyReminderEnabled?: unknown;
      reminderHour?: unknown;
      timezoneOffsetMinutes?: unknown;
    };

    if (!body.subscription?.endpoint) {
      return res.status(400).json({ error: 'Invalid push subscription.' });
    }

    const clientId =
      typeof body.clientId === 'string' && body.clientId.trim()
        ? body.clientId.trim()
        : 'default-client';
    const lang: 'ar' | 'en' = body.lang === 'en' ? 'en' : 'ar';
    const dailyReminderEnabled = body.dailyReminderEnabled !== false;
    const rawHour = typeof body.reminderHour === 'number' ? body.reminderHour : 9;
    const reminderHour = Math.max(0, Math.min(23, Math.floor(rawHour)));
    const timezoneOffsetMinutes =
      typeof body.timezoneOffsetMinutes === 'number' && Number.isFinite(body.timezoneOffsetMinutes)
        ? body.timezoneOffsetMinutes
        : 0;

    const existing = pushStore.subscriptions[body.subscription.endpoint];
    pushStore.subscriptions[body.subscription.endpoint] = {
      endpoint: body.subscription.endpoint,
      subscription: body.subscription,
      clientId,
      lang,
      dailyReminderEnabled,
      reminderHour,
      timezoneOffsetMinutes,
      lastDailySentDate: existing?.lastDailySentDate,
      updatedAt: Date.now(),
    };
    saveStore(pushStore);

    return res.json({ ok: true });
  });

  app.post('/api/push/unsubscribe', (req, res) => {
    const body = req.body as { endpoint?: unknown; clientId?: unknown };
    let changed = false;
    if (typeof body.endpoint === 'string' && pushStore.subscriptions[body.endpoint]) {
      delete pushStore.subscriptions[body.endpoint];
      changed = true;
    } else if (typeof body.clientId === 'string') {
      for (const [ep, sub] of Object.entries(pushStore.subscriptions)) {
        if (sub.clientId === body.clientId) {
          delete pushStore.subscriptions[ep];
          changed = true;
        }
      }
    }
    if (changed) saveStore(pushStore);
    return res.json({ ok: true });
  });

  app.post('/api/push/test', async (req, res) => {
    const body = req.body as { clientId?: unknown; lang?: unknown };
    const clientId =
      typeof body.clientId === 'string' && body.clientId.trim()
        ? body.clientId.trim()
        : '';
    const lang: 'ar' | 'en' = body.lang === 'en' ? 'en' : 'ar';
    if (!clientId) {
      return res.status(400).json({ error: 'Missing clientId.' });
    }
    const sent = await sendWebPushToClient(clientId, {
      type: 'test',
      lang,
    });
    return res.json({ ok: sent });
  });

  app.post('/api/ai-assistant', async (req, res) => {
    try {
      if (!ai) {
        return res.status(500).json({
          error:
            'مفتاح خدمة الذكاء الاصطناعي غير متوفر أو غير مُفعّل حالياً. يرجى التحقق من Settings > Secrets.',
        });
      }

      const body = req.body as {
        messages?: unknown;
        lang?: unknown;
      };
      const lang: 'ar' | 'en' = body.lang === 'en' ? 'en' : 'ar';

      const rawMessages = Array.isArray(body.messages) ? body.messages : [];
      const recent = rawMessages.slice(-12);

      const contents: Array<{
        role: 'user' | 'model';
        parts: Array<
          | { text: string }
          | { inlineData: { mimeType: string; data: string } }
        >;
      }> = [];

      for (const item of recent) {
        if (!item || typeof item !== 'object') continue;
        const msg = item as {
          role?: unknown;
          text?: unknown;
          imageBase64?: unknown;
          mimeType?: unknown;
        };
        const role: 'user' | 'model' = msg.role === 'model' ? 'model' : 'user';
        const parts: Array<
          | { text: string }
          | { inlineData: { mimeType: string; data: string } }
        > = [];

        if (typeof msg.imageBase64 === 'string' && msg.imageBase64.trim()) {
          const cleanBase64 = msg.imageBase64.includes(',')
            ? msg.imageBase64.split(',')[1]
            : msg.imageBase64;
          if (cleanBase64 && cleanBase64.length >= 32) {
            const mimeType =
              typeof msg.mimeType === 'string' && msg.mimeType.startsWith('image/')
                ? msg.mimeType
                : 'image/jpeg';
            parts.push({ inlineData: { mimeType, data: cleanBase64 } });
          }
        }

        const textVal = typeof msg.text === 'string' ? msg.text.trim() : '';
        if (textVal) {
          parts.push({ text: textVal });
        } else if (parts.length > 0) {
          parts.push({
            text:
              lang === 'en'
                ? 'Please inspect this electronic component or circuit photo and advise.'
                : 'من فضلك افحص صورة هذا المكوّن الإلكتروني أو الدائرة الإلكترونية، ووضّح حالته وقيمته أو البديل المناسب.',
          });
        }

        if (parts.length > 0) {
          contents.push({ role, parts });
        }
      }

      if (contents.length === 0) {
        return res.status(400).json({
          error:
            lang === 'en'
              ? 'Please enter a question or attach a photo.'
              : 'يرجى كتابة سؤال أو إرفاق صورة أولاً.',
        });
      }

      const systemInstruction = `You are a practical, expert electronics repair and circuit engineer inside the "مقياس أوم / Ohm Meter" app.
Your job:
1. Analyze photos of electronic components & boards (electrolytic/ceramic capacitors, burned or color-banded resistors, SMD parts, diodes, MOSFETs, voltage regulators, PCBs):
   - Read visible codes/color bands accurately.
   - Spot physical damage (bulging/leaking capacitor tops, scorched resistors, cracked ICs).
   - Give exact replacement guidelines (e.g., match µF capacitance, use equal or higher Voltage rating like 16V->25V, prefer 105°C capacitors, specify resistor Ω value + power wattage 0.25W/0.5W/1W/2W).
2. Solve electronics & power questions accurately (e.g. dropping 12V to 3V):
   - Clearly distinguish between low-current loads/LEDs (series resistor R = (Vs - Vf) / I with power dissipation P = I²R) vs powering microcontrollers/motors/modules (warn that a plain resistor fluctuates with load current and recommend a 3.3V/3V regulator like AMS1117-3.3, LM317, or DC-DC buck converter, or show a voltage divider only for reference signals).
   - Always include practical standard E12/E24 component values and safety warnings.
3. Language & Formatting:
   - Reply in clear, grammatically accurate, and spelling-error-free Modern Standard Arabic when the user asks in Arabic or when lang='${lang}' is 'ar', and clear English when asked in English.
   - Format with clean short paragraphs and concise bullet points; keep numbers/units clear (e.g., 4.7 kΩ, 470 µF 25V).`;

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      const modelsToTry = [
        { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
        { model: 'gemini-3.5-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
      ] as const;

      let streamed = false;
      let lastError: unknown = null;

      for (const { model, thinkingLevel } of modelsToTry) {
        try {
          const stream = await ai.models.generateContentStream({
            model,
            contents,
            config: {
              systemInstruction,
              thinkingConfig: { thinkingLevel },
            },
          });

          for await (const chunk of stream) {
            const delta = chunk.text;
            if (delta) {
              streamed = true;
              res.write(`data: ${JSON.stringify({ delta })}\n\n`);
            }
          }
          if (streamed) break;
        } catch (err: unknown) {
          lastError = err;
          if (streamed) break;
          const errMsg = err instanceof Error ? err.message : String(err);
          const isTransient =
            errMsg.includes('503') ||
            errMsg.includes('UNAVAILABLE') ||
            errMsg.includes('500') ||
            errMsg.includes('INTERNAL') ||
            errMsg.includes('fetch failed');
          if (!isTransient) {
            throw err;
          }
        }
      }

      if (!streamed) {
        throw lastError ?? new Error('503 UNAVAILABLE');
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      return res.end();
    } catch (err: unknown) {
      const mapped = mapAnalysisError(err);
      console.error('AI Assistant error:', mapped.message);
      if (!res.headersSent) {
        return res.status(mapped.status).json({ error: mapped.message });
      }
      res.write(`data: ${JSON.stringify({ error: mapped.message })}\n\n`);
      return res.end();
    }
  });

  app.get('/.well-known/apple-app-site-association', (_req, res, next) => {
    const candidates = [
      path.resolve(__dirname, 'public', '.well-known', 'apple-app-site-association'),
      path.resolve(__dirname, 'dist', '.well-known', 'apple-app-site-association'),
    ];
    for (const filePath of candidates) {
      if (fs.existsSync(filePath)) {
        res.type('application/json');
        return res.sendFile(filePath);
      }
    }
    return next();
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.get('/@vite/client', async (req, res, next) => {
      try {
        const result = await vite.transformRequest(req.originalUrl);
        if (!result) return next();
        const patched = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          'transport.connect = async () => {}; transport.disconnect = async () => {}; transport.send = async () => {}; transport.invoke = async () => undefined;',
        );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        return res.status(200).send(patched);
      } catch {
        return next();
      }
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath, { dotfiles: 'allow' }));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const runDailyReminderSweep = async () => {
    const subs = Object.values(pushStore.subscriptions).filter(
      (s) => s.dailyReminderEnabled,
    );
    if (subs.length === 0) return;

    let storeChanged = false;
    for (const sub of subs) {
      const localDateObj = new Date(
        Date.now() - sub.timezoneOffsetMinutes * 60_000,
      );
      const yyyy = localDateObj.getUTCFullYear();
      const mm = String(localDateObj.getUTCMonth() + 1).padStart(2, '0');
      const dd = String(localDateObj.getUTCDate()).padStart(2, '0');
      const localDate = `${yyyy}-${mm}-${dd}`;
      const localHour = localDateObj.getUTCHours();

      if (sub.lastDailySentDate !== localDate && localHour >= sub.reminderHour) {
        try {
          await webpush.sendNotification(
            sub.subscription,
            JSON.stringify({
              type: 'daily_reminder',
              lang: sub.lang,
              date: localDate,
            }),
            { TTL: 60 * 60 * 12 },
          );
          sub.lastDailySentDate = localDate;
          storeChanged = true;
        } catch (err: unknown) {
          const statusCode =
            typeof err === 'object' && err !== null && 'statusCode' in err
              ? (err as { statusCode?: number }).statusCode
              : undefined;
          if (statusCode === 404 || statusCode === 410) {
            delete pushStore.subscriptions[sub.endpoint];
            storeChanged = true;
          }
        }
      }
    }
    if (storeChanged) {
      saveStore(pushStore);
    }
  };

  setInterval(() => {
    void runDailyReminderSweep();
  }, 60_000);

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
    void runDailyReminderSweep();
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
