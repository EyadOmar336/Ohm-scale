import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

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
      if (!ai) {
        return res.status(500).json({
          error: 'مفتاح خدمة التحليل غير متوفر حالياً. يرجى التحقق من إعدادات المفاتيح.',
        });
      }

      const body = req.body as { imageBase64?: unknown; mimeType?: unknown };
      if (typeof body.imageBase64 !== 'string' || !body.imageBase64.trim()) {
        return res.status(400).json({
          error: 'لم يتم إرسال صورة صالحة للتحليل.',
        });
      }

      const mimeType =
        typeof body.mimeType === 'string' && body.mimeType.startsWith('image/')
          ? body.mimeType
          : 'image/jpeg';

      // Strip data URL prefix if present
      const cleanBase64 = body.imageBase64.includes(',')
        ? body.imageBase64.split(',')[1]
        : body.imageBase64;

      if (!cleanBase64 || cleanBase64.length < 32) {
        return res.status(400).json({
          error: 'بيانات الصورة غير مكتملة.',
        });
      }

      const systemInstruction = `You are an expert electronics engineer specialized in reading axial through-hole resistor color bands from photographs under real-world lighting.
Carefully inspect the resistor in the image:
1. Determine if a color-coded resistor is clearly visible.
2. Count the total number of color bands on the resistor body (usually 4 or 5, occasionally 6). Do not confuse specular glare or the resistor body color (beige/tan, blue, green, white, or grey ceramic) with a color band.
3. Determine the correct reading order (from the first significant digit band to the tolerance band). The tolerance band (often gold, silver, or spaced slightly further apart at one end) goes towards the end.
4. SPECIAL CASE — White/Grey Ceramic Fusible/Flameproof Resistors (المقاومات الزخرفية / الفيوزية):
   Some white or light-grey matte ceramic resistors have 5 bands where Band 3 is GOLD (×0.1) or SILVER (×0.01), Band 4 is GOLD/SILVER tolerance, and Band 5 is a BLACK or WHITE safety/fusible indicator band (example: Yellow, Violet, Gold, Gold, Black = 4.7 Ω ±5%). Do NOT force Band 3 to be a digit if it is clearly Gold or Silver! Report the exact 5 bands in order from Digit 1 -> Digit 2 -> Multiplier -> Tolerance -> 5th Black/White band, and set isFusibleFiveBand: true.
5. Map each band strictly to one of these exact lowercase color identifiers:
   black, brown, red, orange, yellow, green, blue, violet, grey, white, gold, silver.
   - Note: First band cannot be black, gold, or silver.
   - For standard 4-band resistors: [digit1, digit2, multiplier, tolerance].
   - For standard 5-band precision resistors: [digit1, digit2, digit3, multiplier, tolerance].
   - For 5-band fusible ceramic resistors: [digit1, digit2, multiplier, tolerance, special5th] with isFusibleFiveBand: true.
   - For 6-band resistors: [digit1, digit2, digit3, multiplier, tolerance, tcr].
6. Write a concise, helpful note in Arabic (noteAr) explaining the detected bands, body type, or any lighting caution.`;

      const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'] as const;
      let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
      let lastError: unknown = null;

      const requestConfig = {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            resistorDetected: {
              type: Type.BOOLEAN,
              description: 'True if a color-banded resistor is visible in the photo.',
            },
            bandCount: {
              type: Type.INTEGER,
              description: 'Number of bands: 4, 5, or 6.',
            },
            isFusibleFiveBand: {
              type: Type.BOOLEAN,
              description:
                'True if this is a white/grey ceramic fusible resistor with 4 value bands plus a 5th black/white safety band.',
            },
            bands: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description:
                'Ordered color band IDs from first digit to last band: black, brown, red, orange, yellow, green, blue, violet, grey, white, gold, silver.',
            },
            bodyType: {
              type: Type.STRING,
              description: 'Resistor body color: beige, blue, green, white, or grey.',
            },
            confidence: {
              type: Type.STRING,
              description: 'Confidence level: high, medium, or low.',
            },
            noteAr: {
              type: Type.STRING,
              description: 'Brief Arabic observation about the resistor bands and lighting.',
            },
          },
          required: [
            'resistorDetected',
            'bandCount',
            'isFusibleFiveBand',
            'bands',
            'bodyType',
            'confidence',
            'noteAr',
          ],
        },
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
            text: 'Analyze this resistor image and extract its exact IEC 60062 color bands in reading order.',
          },
        ],
      };

      for (const model of modelsToTry) {
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            response = await ai.models.generateContent({
              model,
              contents: requestContents,
              config: requestConfig,
            });
            if (response) break;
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
              await new Promise((resolve) => setTimeout(resolve, 600));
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
        bandCount?: number;
        isFusibleFiveBand?: boolean;
        bands?: string[];
        bodyType?: string;
        confidence?: string;
        noteAr?: string;
      };

      if (!parsed.resistorDetected) {
        return res.json({
          resistorDetected: false,
          bandCount: 4,
          isFusibleFiveBand: false,
          bands: [],
          bodyType: 'beige',
          confidence: 'low',
          noteAr:
            parsed.noteAr ||
            'لم نتمكن من رؤية مقاومة كهربائية بوضوح في الصورة. جرّب تقريب الكاميرا مع إضاءة جيدة وخلفية سادة.',
        });
      }

      const rawBands = Array.isArray(parsed.bands) ? parsed.bands.map(normalizeColorName) : [];
      let bandCount: 4 | 5 | 6 = 4;
      if (parsed.bandCount === 5 || rawBands.length === 5) bandCount = 5;
      else if (parsed.bandCount === 6 || rawBands.length === 6) bandCount = 6;

      // Pad or trim to exact bandCount with sensible defaults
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

      // Ensure digit positions aren't gold/silver (2 digit slots for 4-band and 5-band fusible, 3 for standard 5/6-band)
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

      const bodyType =
        parsed.bodyType === 'blue' ||
        parsed.bodyType === 'green' ||
        parsed.bodyType === 'white' ||
        parsed.bodyType === 'grey'
          ? parsed.bodyType
          : 'beige';
      const confidence =
        parsed.confidence === 'high' || parsed.confidence === 'medium' || parsed.confidence === 'low'
          ? parsed.confidence
          : 'medium';

      return res.json({
        resistorDetected: true,
        bandCount,
        isFusibleFiveBand,
        bands: finalBands,
        bodyType,
        confidence,
        ohms,
        noteAr:
          parsed.noteAr ||
          'تمت قراءة الألوان بنجاح. يمكنك النقر على أي نطاق على الرسم لتعديله يدوياً إذا اختلفت الإضاءة.',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('Resistor analysis error:', message);

      if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
        return res.status(403).json({
          error: 'مفتاح API غير صالح أو غير مُفعل. يرجى التحقق من Settings > Secrets.',
        });
      }
      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        return res.status(429).json({
          error: 'تم تجاوز حد الطلبات المؤقت. يرجى الانتظار لحظة والمحاولة مجدداً.',
        });
      }
      if (message.includes('503') || message.includes('UNAVAILABLE')) {
        return res.status(503).json({
          error: 'خدمة تحليل الصور تشهد ضغطاً مؤقتاً حالياً. يرجى الضغط على إعادة المحاولة بعد ثوانٍ.',
        });
      }
      return res.status(500).json({
        error: 'تعذر تحليل الصورة حالياً. تأكد من وضوح الصورة وحاول مرة أخرى.',
      });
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
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath, { dotfiles: 'allow' }));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
