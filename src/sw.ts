import { CacheFirst, NetworkOnly, StaleWhileRevalidate } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
} from 'workbox-precaching';

interface SWManifestEntry {
  url: string;
  revision: string | null;
}

interface SWWindowClient {
  id: string;
  url: string;
  visibilityState?: 'visible' | 'hidden' | 'prerender';
  focus: () => Promise<SWWindowClient>;
  navigate?: (url: string) => Promise<SWWindowClient | null>;
  postMessage: (message: unknown) => void;
}

interface SWExtendableEvent extends Event {
  waitUntil: (promise: Promise<unknown>) => void;
}

interface SWMessageEvent extends SWExtendableEvent {
  data: unknown;
}

interface SWPushEvent extends SWExtendableEvent {
  data?: {
    json: () => unknown;
    text: () => string;
  } | null;
}

interface SWNotificationEvent extends SWExtendableEvent {
  notification: Notification & { data?: { url?: string } };
}

interface SWPeriodicSyncEvent extends SWExtendableEvent {
  tag: string;
}

interface SWGlobalScope {
  __WB_MANIFEST?: Array<SWManifestEntry | string>;
  registration: ServiceWorkerRegistration;
  clients: {
    claim: () => Promise<void>;
    matchAll: (options?: {
      type?: 'window' | 'worker' | 'sharedworker' | 'all';
      includeUncontrolled?: boolean;
    }) => Promise<SWWindowClient[]>;
    openWindow: (url: string) => Promise<SWWindowClient | null>;
  };
  skipWaiting: () => Promise<void>;
  addEventListener: (
    type: string,
    listener: (event: never) => void,
  ) => void;
}

const sw = self as unknown as SWGlobalScope;

const DB_NAME = 'ohm-meter-bg-db';
const DB_VERSION = 1;
const STORE_COMPLETED = 'completed_scans';
const STORE_HANDLED = 'handled_jobs';
const STORE_META = 'meta';
const SCAN_CHANNEL_NAME = 'ohm-meter-scans';

interface ScanPayload {
  resistorDetected: boolean;
  resistorKind?: 'bands' | 'smd';
  printedCode?: string;
  bandCount: 4 | 5 | 6;
  isFusibleFiveBand?: boolean;
  bands: string[];
  bodyType: 'beige' | 'blue' | 'green' | 'white' | 'grey';
  confidence: 'high' | 'medium' | 'low';
  ohms?: number | null;
  noteAr?: string;
}

function isValidScanResult(payload: ScanPayload | undefined): boolean {
  if (!payload?.resistorDetected) return false;
  if (payload.resistorKind === 'smd') {
    return Boolean(payload.printedCode && payload.printedCode.trim());
  }
  return Array.isArray(payload.bands) && payload.bands.length >= 4;
}

// Workbox Precaching & Offline Routing
cleanupOutdatedCaches();
const manifestEntries = (self as unknown as SWGlobalScope).__WB_MANIFEST || [];
precacheAndRoute(manifestEntries);

const hasIndexInManifest = manifestEntries.some((entry) => {
  const url = typeof entry === 'string' ? entry : entry.url;
  return url === 'index.html' || url === '/index.html';
});

if (hasIndexInManifest) {
  registerRoute(
    new NavigationRoute(createHandlerBoundToURL('/index.html'), {
      denylist: [/^\/api\//, /^\/APK145\//, /^\/\.well-known\//, /\.json$/i],
    }),
  );
}

registerRoute(
  ({ url }) => url.pathname.startsWith('/api/'),
  new NetworkOnly(),
);

registerRoute(
  /^https:\/\/fonts\.googleapis\.com\/.*/i,
  new StaleWhileRevalidate({
    cacheName: 'google-fonts-stylesheets',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 10,
        maxAgeSeconds: 60 * 60 * 24 * 30,
      }),
    ],
  }),
);

registerRoute(
  /^https:\/\/fonts\.gstatic\.com\/.*/i,
  new CacheFirst({
    cacheName: 'google-fonts-webfonts',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 20,
        maxAgeSeconds: 60 * 60 * 24 * 365,
      }),
      new CacheableResponsePlugin({
        statuses: [0, 200],
      }),
    ],
  }),
);

sw.addEventListener('install', () => {
  void sw.skipWaiting();
});

sw.addEventListener('activate', (event: SWExtendableEvent) => {
  event.waitUntil(sw.clients.claim());
});

// IndexedDB helpers inside SW
function openSwDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_COMPLETED)) {
        db.createObjectStore(STORE_COMPLETED, { keyPath: 'jobId' });
      }
      if (!db.objectStoreNames.contains(STORE_HANDLED)) {
        db.createObjectStore(STORE_HANDLED, { keyPath: 'jobId' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveCompletedScanIdb(
  jobId: string,
  payload: ScanPayload,
): Promise<void> {
  try {
    const db = await openSwDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_COMPLETED, 'readwrite');
      tx.objectStore(STORE_COMPLETED).put({
        jobId,
        createdAt: Date.now(),
        payload,
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore IDB errors
  }
}

async function hasHandledJobIdb(jobId: string): Promise<boolean> {
  try {
    const db = await openSwDb();
    const exists = await new Promise<boolean>((resolve) => {
      const tx = db.transaction(STORE_HANDLED, 'readonly');
      const req = tx.objectStore(STORE_HANDLED).get(jobId);
      req.onsuccess = () => resolve(Boolean(req.result));
      req.onerror = () => resolve(false);
    });
    db.close();
    return exists;
  } catch {
    return false;
  }
}

async function markHandledJobIdb(jobId: string): Promise<void> {
  try {
    const db = await openSwDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_HANDLED, 'readwrite');
      tx.objectStore(STORE_HANDLED).put({ jobId, notifiedAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore IDB errors
  }
}

async function readMetaIdb<T = unknown>(key: string): Promise<T | null> {
  try {
    const db = await openSwDb();
    const val = await new Promise<T | null>((resolve) => {
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).get(key);
      req.onsuccess = () =>
        resolve((req.result as { value?: T } | undefined)?.value ?? null);
      req.onerror = () => resolve(null);
    });
    db.close();
    return val;
  } catch {
    return null;
  }
}

async function writeMetaIdb(key: string, value: unknown): Promise<void> {
  try {
    const db = await openSwDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readwrite');
      tx.objectStore(STORE_META).put({ key, value });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore IDB errors
  }
}

function formatQuickOhms(ohms: number | null | undefined): string {
  if (ohms === null || ohms === undefined || !Number.isFinite(ohms)) return '';
  if (ohms >= 1_000_000) return `${Number((ohms / 1_000_000).toPrecision(4))} MΩ`;
  if (ohms >= 1_000) return `${Number((ohms / 1_000).toPrecision(4))} kΩ`;
  return `${Number(ohms.toPrecision(4))} Ω`;
}

function getTodayKey(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

async function showScanNotification(
  jobId: string,
  result: ScanPayload,
  lang: 'ar' | 'en',
  valueLabel?: string,
): Promise<void> {
  const already = await hasHandledJobIdb(jobId);
  if (already) return;
  await markHandledJobIdb(jobId);

  const isAr = lang !== 'en';
  const formattedVal = valueLabel || formatQuickOhms(result.ohms);

  const isSmd = result.resistorKind === 'smd' && Boolean(result.printedCode);
  const title = result.resistorDetected
    ? isSmd
      ? isAr
        ? `تمت قراءة كود SMD (${result.printedCode})`
        : `SMD Code Verified (${result.printedCode})`
      : isAr
        ? 'تم التحقق من ألوان المقاومة'
        : 'Resistor Colors Verified'
    : isAr
      ? 'انتهى فحص الصورة'
      : 'Photo Scan Finished';

  const body = result.resistorDetected
    ? isAr
      ? `${formattedVal ? `القيمة: ${formattedVal} · ` : ''}تم حفظ المقاومة في السجل تلقائياً.`
      : `${formattedVal ? `Value: ${formattedVal} · ` : ''}Saved to your resistor history automatically.`
    : isAr
      ? 'لم يتم رصد مقاومة واضحة. اضغط لإعادة المحاولة.'
      : 'No resistor clearly detected. Tap to retry.';

  try {
    await sw.registration.showNotification(title, {
      body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-144x144.png',
      dir: isAr ? 'rtl' : 'ltr',
      lang: isAr ? 'ar' : 'en',
      tag: `scan-${jobId}`,
      data: { url: '/?mode=camera&from=notification' },
    });
  } catch {
    // Notification permission may not be granted yet; result is still saved in IDB
  }
}

async function broadcastScanResult(message: Record<string, unknown>): Promise<boolean> {
  if (typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel(SCAN_CHANNEL_NAME);
    channel.postMessage(message);
    channel.close();
  }
  const windowClients = await sw.clients.matchAll({
    type: 'window',
    includeUncontrolled: true,
  });
  let hasVisibleClient = false;
  for (const client of windowClients) {
    client.postMessage(message);
    if (client.visibilityState === 'visible') {
      hasVisibleClient = true;
    }
  }
  return hasVisibleClient;
}

async function handleBackgroundScan(data: {
  jobId: string;
  clientId: string;
  imageBase64: string;
  mimeType: string;
  lang: 'ar' | 'en';
}): Promise<void> {
  const { jobId, clientId, imageBase64, mimeType, lang } = data;
  try {
    const res = await fetch('/api/scan-jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jobId,
        clientId,
        imageBase64,
        mimeType,
        lang,
      }),
    });

    const json = (await res.json()) as ScanPayload & { error?: string };

    if (!res.ok) {
      await broadcastScanResult({
        type: 'SCAN_JOB_RESULT',
        jobId,
        ok: false,
        error: json.error || 'Analysis failed',
      });
      return;
    }

    if (isValidScanResult(json)) {
      await saveCompletedScanIdb(jobId, json);
    }

    const hasVisibleClient = await broadcastScanResult({
      type: 'SCAN_JOB_RESULT',
      jobId,
      ok: true,
      result: json,
    });

    if (!hasVisibleClient) {
      await showScanNotification(jobId, json, lang);
      void fetch('/api/scan-jobs/notified', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId }),
      }).catch(() => {});
    }
  } catch {
    await broadcastScanResult({
      type: 'SCAN_JOB_RESULT',
      jobId,
      ok: false,
      error:
        lang === 'en'
          ? 'Network error while analyzing image.'
          : 'حدث خطأ في الاتصال بالخادم أثناء تحليل الصورة.',
    });
  }
}

sw.addEventListener('message', (event: SWMessageEvent) => {
  const payload = event.data as
    | {
        type?: string;
        jobId?: string;
        clientId?: string;
        imageBase64?: string;
        mimeType?: string;
        lang?: 'ar' | 'en';
      }
    | undefined;

  if (!payload?.type) return;

  if (payload.type === 'SKIP_WAITING') {
    void sw.skipWaiting();
    return;
  }

  if (
    payload.type === 'START_RESISTOR_SCAN' &&
    payload.jobId &&
    payload.clientId &&
    payload.imageBase64
  ) {
    const jobId = payload.jobId;
    event.waitUntil(
      (async () => {
        await broadcastScanResult({
          type: 'SCAN_JOB_STARTED',
          jobId,
        });
        await handleBackgroundScan({
          jobId,
          clientId: payload.clientId!,
          imageBase64: payload.imageBase64!,
          mimeType: payload.mimeType || 'image/jpeg',
          lang: payload.lang === 'en' ? 'en' : 'ar',
        });
      })(),
    );
  }
});

sw.addEventListener('push', (event: SWPushEvent) => {
  if (!event.data) return;

  const work = async () => {
    let data: {
      type?: string;
      jobId?: string;
      lang?: 'ar' | 'en';
      valueLabel?: string;
      result?: ScanPayload;
      date?: string;
    } = {};

    try {
      data = event.data!.json() as typeof data;
    } catch {
      return;
    }

    const lang: 'ar' | 'en' = data.lang === 'en' ? 'en' : 'ar';
    const isAr = lang === 'ar';

    if (data.type === 'scan_complete' && data.jobId && data.result) {
      if (isValidScanResult(data.result)) {
        await saveCompletedScanIdb(data.jobId, data.result);
        await broadcastScanResult({
          type: 'BACKGROUND_SCANS_UPDATED',
          jobId: data.jobId,
        });
      }
      await showScanNotification(data.jobId, data.result, lang, data.valueLabel);
      return;
    }

    if (data.type === 'daily_reminder') {
      const todayKey = data.date || getTodayKey();
      const prefs = await readMetaIdb<{ lastDailyPromptDate?: string }>(
        'notificationPrefs',
      );
      if (prefs?.lastDailyPromptDate === todayKey) {
        return;
      }
      await writeMetaIdb('notificationPrefs', {
        ...(prefs || {}),
        lastDailyPromptDate: todayKey,
      });

      await sw.registration.showNotification(
        isAr ? 'مقياس أوم — تذكير يومي' : 'Ohm Meter — Daily Check',
        {
          body: isAr
            ? 'هل تريد أن تتحقق من مقاومة اليوم؟'
            : 'Would you like to check a resistor today?',
          icon: '/pwa-192x192.png',
          badge: '/pwa-144x144.png',
          dir: isAr ? 'rtl' : 'ltr',
          lang,
          tag: 'daily-resistor-reminder',
          data: { url: '/?mode=camera' },
        },
      );
      return;
    }

    if (data.type === 'test') {
      await sw.registration.showNotification(
        isAr ? 'مقياس أوم — إشعار تجريبي' : 'Ohm Meter — Test Notification',
        {
          body: isAr
            ? 'الإشعارات تعمل بنجاح حتى عند إغلاق التطبيق.'
            : 'Background notifications are working even when the app is closed.',
          icon: '/pwa-192x192.png',
          badge: '/pwa-144x144.png',
          dir: isAr ? 'rtl' : 'ltr',
          lang,
          tag: 'ohm-meter-test',
          data: { url: '/?mode=camera' },
        },
      );
    }
  };

  event.waitUntil(work());
});

sw.addEventListener('periodicsync', (event: SWPeriodicSyncEvent) => {
  if (event.tag !== 'daily-resistor-reminder') return;

  const work = async () => {
    const prefs = await readMetaIdb<{
      enabled?: boolean;
      dailyReminderEnabled?: boolean;
      lastDailyPromptDate?: string;
    }>('notificationPrefs');

    if (!prefs?.enabled || prefs.dailyReminderEnabled === false) return;

    const todayKey = getTodayKey();
    if (prefs.lastDailyPromptDate === todayKey) return;

    const savedLang = await readMetaIdb<'ar' | 'en'>('lang');
    const isAr = savedLang !== 'en';

    await writeMetaIdb('notificationPrefs', {
      ...prefs,
      lastDailyPromptDate: todayKey,
    });

    await sw.registration.showNotification(
      isAr ? 'مقياس أوم — تذكير يومي' : 'Ohm Meter — Daily Check',
      {
        body: isAr
          ? 'هل تريد أن تتحقق من مقاومة اليوم؟'
          : 'Would you like to check a resistor today?',
        icon: '/pwa-192x192.png',
        badge: '/pwa-144x144.png',
        dir: isAr ? 'rtl' : 'ltr',
        lang: isAr ? 'ar' : 'en',
        tag: 'daily-resistor-reminder',
        data: { url: '/?mode=camera' },
      },
    );
  };

  event.waitUntil(work());
});

sw.addEventListener('notificationclick', (event: SWNotificationEvent) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/?mode=camera';

  const openOrFocus = async () => {
    const windowClients = await sw.clients.matchAll({
      type: 'window',
      includeUncontrolled: true,
    });
    for (const client of windowClients) {
      if ('focus' in client) {
        await client.focus();
        client.postMessage({ type: 'OPEN_CAMERA_MODE' });
        return;
      }
    }
    await sw.clients.openWindow(targetUrl);
  };

  event.waitUntil(openOrFocus());
});
