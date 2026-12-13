import {
  BandCount,
  BodyFinish,
  ResistorColorId,
  calculateDecorativeResistor,
  calculateResistor,
  normalizeBandsForCount,
} from './resistor';
import { parsePrintedResistorCode } from './smdCode';
import type { ResistorHistoryItem } from '../components/HistorySection';
import type { AppLang } from './i18n';

export interface AnalysisResultPayload {
  resistorDetected: boolean;
  resistorKind?: 'bands' | 'smd';
  printedCode?: string;
  bandCount: BandCount;
  isFusibleFiveBand?: boolean;
  bands: ResistorColorId[];
  bodyType: BodyFinish;
  confidence: 'high' | 'medium' | 'low';
  ohms?: number | null;
  noteAr: string;
}

export interface StoredCompletedScan {
  jobId: string;
  createdAt: number;
  payload: AnalysisResultPayload;
}

export interface NotificationPrefs {
  enabled: boolean;
  dailyReminderEnabled: boolean;
  reminderHour: number;
  lastDailyPromptDate?: string;
}

const CLIENT_ID_KEY = 'ohm-meter-client-id-v1';
const NOTIF_PREFS_KEY = 'ohm-meter-notif-prefs-v1';
const DB_NAME = 'ohm-meter-bg-db';
const DB_VERSION = 1;
const STORE_COMPLETED = 'completed_scans';
const STORE_HANDLED = 'handled_jobs';
const STORE_META = 'meta';

export const SCAN_CHANNEL_NAME = 'ohm-meter-scans';

export function getLocalDateKey(date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getOrCreateClientId(): string {
  try {
    const existing = localStorage.getItem(CLIENT_ID_KEY);
    if (existing && existing.trim()) {
      return existing;
    }
    const generated = `ohm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(CLIENT_ID_KEY, generated);
    void saveMetaToIdb('clientId', generated);
    return generated;
  } catch {
    return 'default-client';
  }
}

export function loadNotificationPrefs(): NotificationPrefs {
  try {
    const raw = localStorage.getItem(NOTIF_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<NotificationPrefs>;
      return {
        enabled: Boolean(parsed.enabled),
        dailyReminderEnabled: parsed.dailyReminderEnabled !== false,
        reminderHour:
          typeof parsed.reminderHour === 'number' &&
          parsed.reminderHour >= 0 &&
          parsed.reminderHour <= 23
            ? Math.floor(parsed.reminderHour)
            : 9,
        lastDailyPromptDate:
          typeof parsed.lastDailyPromptDate === 'string'
            ? parsed.lastDailyPromptDate
            : undefined,
      };
    }
  } catch {
    // Ignore storage errors
  }
  return {
    enabled: false,
    dailyReminderEnabled: true,
    reminderHour: 9,
  };
}

export function saveNotificationPrefs(prefs: NotificationPrefs): void {
  try {
    localStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
  void saveMetaToIdb('notificationPrefs', prefs);
}

function openScanDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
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
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function saveMetaToIdb(key: string, value: unknown): Promise<void> {
  try {
    const db = await openScanDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readwrite');
      tx.objectStore(STORE_META).put({ key, value });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore IndexedDB errors
  }
}

export async function drainCompletedScansFromIdb(): Promise<StoredCompletedScan[]> {
  try {
    const db = await openScanDb();
    const items = await new Promise<StoredCompletedScan[]>((resolve, reject) => {
      const tx = db.transaction(STORE_COMPLETED, 'readonly');
      const req = tx.objectStore(STORE_COMPLETED).getAll();
      req.onsuccess = () => resolve((req.result as StoredCompletedScan[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return items;
  } catch {
    return [];
  }
}

export async function removeCompletedScansFromIdb(jobIds: string[]): Promise<void> {
  if (jobIds.length === 0) return;
  try {
    const db = await openScanDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_COMPLETED, 'readwrite');
      const store = tx.objectStore(STORE_COMPLETED);
      for (const id of jobIds) {
        store.delete(id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore IndexedDB errors
  }
}

export async function markJobsHandledInIdb(jobIds: string[]): Promise<void> {
  if (jobIds.length === 0) return;
  try {
    const db = await openScanDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_HANDLED, 'readwrite');
      const store = tx.objectStore(STORE_HANDLED);
      for (const jobId of jobIds) {
        store.put({ jobId, notifiedAt: Date.now() });
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore IndexedDB errors
  }
}

export function buildHistoryItemFromAnalysis(
  result: AnalysisResultPayload,
  jobId?: string,
  createdAt = Date.now(),
): ResistorHistoryItem | null {
  if (!result.resistorDetected) {
    return null;
  }

  if (result.resistorKind === 'smd' && result.printedCode) {
    const parsed = parsePrintedResistorCode(result.printedCode, 'ar');
    if (!parsed.ok) {
      return null;
    }
    return {
      id: jobId ? `job-${jobId}` : `${createdAt}-${Math.random().toString(36).slice(2, 7)}`,
      jobId,
      bandCount: 4,
      bands: ['brown', 'black', 'orange', 'gold'],
      bodyFinish: 'beige',
      kiloOhmsFormatted: parsed.kiloOhmsFormatted,
      autoValue: parsed.autoValue,
      autoUnit: parsed.autoUnit,
      tolerancePercent: parsed.tolerancePercent,
      source: 'camera',
      printedCode: parsed.normalizedCode,
      createdAt,
    };
  }

  if (result.bands.length < 4) {
    return null;
  }

  if (
    result.isFusibleFiveBand ||
    result.bodyType === 'white' ||
    result.bodyType === 'grey'
  ) {
    const hasFifth = result.bands.length >= 5;
    const padded: ResistorColorId[] = [
      result.bands[0] ?? 'yellow',
      result.bands[1] ?? 'violet',
      result.bands[2] ?? 'gold',
      result.bands[3] ?? 'gold',
      result.bands[4] ?? 'black',
    ];
    const c = calculateDecorativeResistor(padded, hasFifth);
    return {
      id: jobId ? `job-${jobId}` : `${createdAt}-${Math.random().toString(36).slice(2, 7)}`,
      jobId,
      bandCount: hasFifth ? 5 : 4,
      bands: hasFifth ? padded : padded.slice(0, 4),
      bodyFinish: result.bodyType === 'grey' ? 'grey' : 'white',
      kiloOhmsFormatted: c.kiloOhmsFormatted,
      autoValue: c.autoValue,
      autoUnit: c.autoUnit,
      tolerancePercent: c.tolerancePercent,
      source: 'camera',
      hasFifthBand: hasFifth,
      createdAt,
    };
  }

  const nextBands = normalizeBandsForCount(result.bands, result.bandCount);
  const c = calculateResistor(result.bandCount, nextBands);
  return {
    id: jobId ? `job-${jobId}` : `${createdAt}-${Math.random().toString(36).slice(2, 7)}`,
    jobId,
    bandCount: result.bandCount,
    bands: nextBands,
    bodyFinish: result.bodyType,
    kiloOhmsFormatted: c.kiloOhmsFormatted,
    autoValue: c.autoValue,
    autoUnit: c.autoUnit,
    tolerancePercent: c.tolerancePercent,
    source: 'camera',
    createdAt,
  };
}

export async function ackScanJobsOnServer(jobIds: string[]): Promise<void> {
  if (jobIds.length === 0) return;
  try {
    await fetch('/api/scan-jobs/ack', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobIds }),
    });
  } catch {
    // Ignore transient network errors
  }
}

export async function fetchPendingServerScans(): Promise<StoredCompletedScan[]> {
  const clientId = getOrCreateClientId();
  try {
    const res = await fetch(
      `/api/scan-jobs/pending?clientId=${encodeURIComponent(clientId)}`,
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      jobs?: Array<{
        jobId: string;
        createdAt: number;
        result?: AnalysisResultPayload;
      }>;
    };
    return (data.jobs ?? [])
      .filter((j): j is { jobId: string; createdAt: number; result: AnalysisResultPayload } =>
        Boolean(j.jobId && j.result),
      )
      .map((j) => ({
        jobId: j.jobId,
        createdAt: j.createdAt || Date.now(),
        payload: j.result,
      }));
  } catch {
    return [];
  }
}

export async function collectPendingBackgroundScans(): Promise<StoredCompletedScan[]> {
  const [fromIdb, fromServer] = await Promise.all([
    drainCompletedScansFromIdb(),
    fetchPendingServerScans(),
  ]);

  const byJobId = new Map<string, StoredCompletedScan>();
  for (const item of [...fromIdb, ...fromServer]) {
    const validItem =
      item.jobId &&
      item.payload?.resistorDetected &&
      (item.payload.resistorKind === 'smd'
        ? Boolean(item.payload.printedCode)
        : (item.payload.bands?.length ?? 0) >= 4);
    if (validItem) {
      byJobId.set(item.jobId, item);
    }
  }
  return Array.from(byJobId.values()).sort((a, b) => a.createdAt - b.createdAt);
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function getActiveServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    const existing = await navigator.serviceWorker.getRegistration();
    if (!existing) {
      return null;
    }
    if (existing.active) {
      return existing;
    }
    const reg = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200)),
    ]);
    return reg;
  } catch {
    return null;
  }
}

export async function registerPeriodicDailySync(): Promise<void> {
  try {
    const reg = await getActiveServiceWorkerRegistration();
    if (!reg) return;
    const periodicSync = (
      reg as ServiceWorkerRegistration & {
        periodicSync?: {
          register: (tag: string, options: { minInterval: number }) => Promise<void>;
        };
      }
    ).periodicSync;
    if (periodicSync) {
      await periodicSync.register('daily-resistor-reminder', {
        minInterval: 12 * 60 * 60 * 1000,
      });
    }
  } catch {
    // Periodic sync may require PWA installation or site engagement
  }
}

export async function subscribeToWebPush(
  lang: AppLang,
  prefs: NotificationPrefs,
): Promise<boolean> {
  const clientId = getOrCreateClientId();
  await saveMetaToIdb('clientId', clientId);
  await saveMetaToIdb('lang', lang);
  await saveMetaToIdb('notificationPrefs', prefs);

  const reg = await getActiveServiceWorkerRegistration();
  if (!reg || !('pushManager' in reg)) {
    return false;
  }

  try {
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const keyRes = await fetch('/api/push/vapid-public-key');
      if (!keyRes.ok) return false;
      const { publicKey } = (await keyRes.json()) as { publicKey?: string };
      if (!publicKey) return false;
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
    }

    const res = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: sub.toJSON(),
        clientId,
        lang,
        dailyReminderEnabled: prefs.dailyReminderEnabled,
        reminderHour: prefs.reminderHour,
        timezoneOffsetMinutes: new Date().getTimezoneOffset(),
      }),
    });

    if (prefs.dailyReminderEnabled) {
      void registerPeriodicDailySync();
    }
    return res.ok;
  } catch {
    return false;
  }
}

export async function unsubscribeFromWebPush(): Promise<void> {
  const clientId = getOrCreateClientId();
  try {
    const reg = await getActiveServiceWorkerRegistration();
    const sub = reg && 'pushManager' in reg ? await reg.pushManager.getSubscription() : null;
    const endpoint = sub?.endpoint;
    if (sub) {
      await sub.unsubscribe().catch(() => {});
    }
    await fetch('/api/push/unsubscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint, clientId }),
    });
  } catch {
    // Ignore errors
  }
}

export async function requestAndEnableNotifications(
  lang: AppLang,
  currentPrefs?: Partial<NotificationPrefs>,
): Promise<{ granted: boolean; pushReady: boolean; prefs: NotificationPrefs }> {
  const basePrefs = {
    ...loadNotificationPrefs(),
    ...currentPrefs,
  };

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { granted: false, pushReady: false, prefs: { ...basePrefs, enabled: false } };
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }

  if (permission !== 'granted') {
    const nextPrefs: NotificationPrefs = { ...basePrefs, enabled: false };
    saveNotificationPrefs(nextPrefs);
    return { granted: false, pushReady: false, prefs: nextPrefs };
  }

  const nextPrefs: NotificationPrefs = {
    ...basePrefs,
    enabled: true,
  };
  saveNotificationPrefs(nextPrefs);
  const pushReady = await subscribeToWebPush(lang, nextPrefs);
  return { granted: true, pushReady, prefs: nextPrefs };
}

export async function triggerTestNotification(lang: AppLang): Promise<boolean> {
  const clientId = getOrCreateClientId();
  const isAr = lang === 'ar';

  try {
    const res = await fetch('/api/push/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientId, lang }),
    });
    if (res.ok) {
      const data = (await res.json()) as { ok?: boolean };
      if (data.ok) return true;
    }
  } catch {
    // Fall back to direct SW registration notification
  }

  try {
    const reg = await getActiveServiceWorkerRegistration();
    const title = isAr
      ? 'مقياس أوم — إشعار تجريبي'
      : 'Ohm Meter — Test Notification';
    const options: NotificationOptions = {
      body: isAr
        ? 'تم تفعيل الإشعارات بنجاح. سيصلك إشعار عند انتهاء الفحص وتذكير يومي.'
        : 'Notifications are active. You will receive scan completion alerts and daily reminders.',
      icon: '/pwa-192x192.png',
      badge: '/pwa-144x144.png',
      dir: isAr ? 'rtl' : 'ltr',
      lang,
      tag: 'ohm-meter-test',
    };

    if (reg && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      await reg.showNotification(title, options);
      return true;
    }
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification(title, options);
      return true;
    }
  } catch {
    // Ignore errors
  }

  return false;
}

export async function showDailyReminderIfSupported(lang: AppLang): Promise<boolean> {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
    return false;
  }
  const isAr = lang === 'ar';
  const title = isAr ? 'مقياس أوم — تذكير يومي' : 'Ohm Meter — Daily Check';
  const options: NotificationOptions = {
    body: isAr
      ? 'هل تريد أن تتحقق من مقاومة اليوم؟'
      : 'Would you like to check a resistor today?',
    icon: '/pwa-192x192.png',
    badge: '/pwa-144x144.png',
    dir: isAr ? 'rtl' : 'ltr',
    lang,
    tag: 'daily-resistor-reminder',
    data: { url: '/?mode=camera' },
  };
  try {
    const reg = await getActiveServiceWorkerRegistration();
    if (reg) {
      await reg.showNotification(title, options);
      return true;
    }
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}

async function runDirectScanRequest(params: {
  jobId: string;
  clientId: string;
  imageBase64: string;
  mimeType: string;
  lang: AppLang;
}): Promise<AnalysisResultPayload> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 45_000);

  try {
    const res = await fetch('/api/scan-jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        jobId: params.jobId,
        clientId: params.clientId,
        imageBase64: params.imageBase64,
        mimeType: params.mimeType,
        lang: params.lang,
      }),
    });

    const data = (await res.json()) as Partial<AnalysisResultPayload> & {
      error?: string;
    };
    if (!res.ok) {
      throw new Error(
        data.error ||
          (params.lang === 'en'
            ? 'Could not analyze resistor photo.'
            : 'تعذر تحليل صورة المقاومة حالياً.'),
      );
    }
    return data as AnalysisResultPayload;
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(
        params.lang === 'en'
          ? 'Analysis took too long. Please try again with a clearer photo.'
          : 'استغرق التحليل وقتاً أطول من المعتاد. يرجى المحاولة مرة أخرى.',
      );
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function startResilientResistorScan(params: {
  jobId: string;
  imageBase64: string;
  mimeType: string;
  lang: AppLang;
}): Promise<AnalysisResultPayload> {
  const clientId = getOrCreateClientId();
  void saveMetaToIdb('clientId', clientId);
  void saveMetaToIdb('lang', params.lang);

  const swController =
    typeof navigator !== 'undefined' && 'serviceWorker' in navigator
      ? navigator.serviceWorker.controller
      : null;

  if (!swController) {
    return runDirectScanRequest({ ...params, clientId });
  }

  return new Promise<AnalysisResultPayload>((resolve, reject) => {
    let settled = false;
    let ackedBySw = false;
    let pollTimer: ReturnType<typeof setInterval> | null = null;
    const channel =
      typeof BroadcastChannel !== 'undefined'
        ? new BroadcastChannel(SCAN_CHANNEL_NAME)
        : null;

    const cleanup = () => {
      clearTimeout(ackTimeoutId);
      clearTimeout(outerTimeoutId);
      if (pollTimer) clearInterval(pollTimer);
      channel?.close();
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', onSwMessage);
      }
    };

    const finishSuccess = (result: AnalysisResultPayload) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(result);
    };

    const finishError = (err: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    };

    const handlePayload = (msg: {
      type?: string;
      jobId?: string;
      ok?: boolean;
      result?: AnalysisResultPayload;
      error?: string;
    }) => {
      if (settled || msg?.jobId !== params.jobId) return;

      if (msg.type === 'SCAN_JOB_STARTED') {
        ackedBySw = true;
        return;
      }

      if (msg.type === 'SCAN_JOB_RESULT') {
        if (msg.ok && msg.result) {
          finishSuccess(msg.result);
        } else {
          finishError(
            new Error(
              msg.error ||
                (params.lang === 'en'
                  ? 'Could not analyze resistor photo.'
                  : 'تعذر تحليل صورة المقاومة حالياً.'),
            ),
          );
        }
      }
    };

    const onSwMessage = (event: MessageEvent) => {
      handlePayload(event.data);
    };

    if (channel) {
      channel.onmessage = (event) => handlePayload(event.data);
    }
    navigator.serviceWorker.addEventListener('message', onSwMessage);

    // If SW does not acknowledge within 450ms (e.g. stale SW from older build),
    // fall back immediately to direct /api/scan-jobs fetch.
    const ackTimeoutId = setTimeout(() => {
      if (settled || ackedBySw) return;
      cleanup();
      settled = true;
      runDirectScanRequest({ ...params, clientId }).then(resolve, reject);
    }, 450);

    // Safety-net polling if SW accepted the job but postMessage back was dropped
    pollTimer = setInterval(async () => {
      if (settled || !ackedBySw) return;
      try {
        const res = await fetch(
          `/api/scan-jobs/status/${encodeURIComponent(params.jobId)}`,
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          status?: string;
          result?: AnalysisResultPayload;
          error?: string;
        };
        if (data.status === 'done' && data.result) {
          finishSuccess(data.result);
        } else if (data.status === 'error') {
          finishError(
            new Error(
              data.error ||
                (params.lang === 'en'
                  ? 'Could not analyze resistor photo.'
                  : 'تعذر تحليل صورة المقاومة حالياً.'),
            ),
          );
        }
      } catch {
        // Ignore transient poll errors
      }
    }, 2500);

    const outerTimeoutId = setTimeout(() => {
      finishError(
        new Error(
          params.lang === 'en'
            ? 'Analysis took too long. Please try again with a clearer photo.'
            : 'استغرق التحليل وقتاً أطول من المعتاد. يرجى المحاولة مرة أخرى.',
        ),
      );
    }, 45_000);

    swController.postMessage({
      type: 'START_RESISTOR_SCAN',
      jobId: params.jobId,
      clientId,
      imageBase64: params.imageBase64,
      mimeType: params.mimeType,
      lang: params.lang,
    });
  });
}
