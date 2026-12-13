import type { AppLang } from './i18n';

export interface AiChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  imageDataUrl?: string;
  imageMimeType?: string;
  createdAt: number;
}

export interface AiChatSession {
  id: string;
  title: string;
  messages: AiChatMessage[];
  createdAt: number;
  updatedAt: number;
}

const LS_SESSIONS_KEY = 'ohm-meter-ai-sessions-v1';
const LS_ACTIVE_ID_KEY = 'ohm-meter-ai-active-session-v1';
const IDB_NAME = 'ohm-meter-ai-history-db';
const IDB_VERSION = 1;
const IDB_STORE = 'sessions';
const MAX_SESSIONS = 50;

export function deriveSessionTitle(messages: AiChatMessage[], lang: AppLang): string {
  const firstUser = messages.find((m) => m.role === 'user');
  if (!firstUser) {
    return lang === 'ar' ? 'محادثة جديدة' : 'New Conversation';
  }
  const cleanText = firstUser.text.trim().replace(/\s+/g, ' ');
  if (cleanText) {
    return cleanText.length > 68 ? `${cleanText.slice(0, 68)}…` : cleanText;
  }
  if (firstUser.imageDataUrl) {
    return lang === 'ar' ? 'فحص صورة مكوّن إلكتروني' : 'Component photo analysis';
  }
  return lang === 'ar' ? 'محادثة إلكترونيات' : 'Electronics Chat';
}

function openAiHistoryDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open AI history DB'));
  });
}

function normalizeSessions(list: unknown): AiChatSession[] {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item): item is AiChatSession => {
      if (!item || typeof item !== 'object') return false;
      const s = item as Partial<AiChatSession>;
      return (
        typeof s.id === 'string' &&
        typeof s.title === 'string' &&
        Array.isArray(s.messages) &&
        s.messages.length > 0
      );
    })
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .slice(0, MAX_SESSIONS);
}

export function loadAiSessionsSync(): AiChatSession[] {
  try {
    const raw = localStorage.getItem(LS_SESSIONS_KEY);
    if (!raw) return [];
    return normalizeSessions(JSON.parse(raw));
  } catch {
    return [];
  }
}

export async function loadAiSessionsFromIdb(): Promise<AiChatSession[]> {
  try {
    const db = await openAiHistoryDb();
    const items = await new Promise<AiChatSession[]>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).getAll();
      req.onsuccess = () => resolve(normalizeSessions(req.result));
      req.onerror = () => reject(req.error);
    });
    db.close();
    return items;
  } catch {
    return [];
  }
}

function writeLocalMirror(sessions: AiChatSession[]): void {
  const capped = normalizeSessions(sessions);
  try {
    localStorage.setItem(LS_SESSIONS_KEY, JSON.stringify(capped));
  } catch {
    // Strip embedded image data URLs in the localStorage fallback if quota is tight;
    // IndexedDB retains the full conversation including images.
    try {
      const light = capped.map((s) => ({
        ...s,
        messages: s.messages.map((m) => ({
          ...m,
          imageDataUrl: undefined,
        })),
      }));
      localStorage.setItem(LS_SESSIONS_KEY, JSON.stringify(light));
    } catch {
      // Ignore storage quota errors
    }
  }
}

export async function persistAiSessions(sessions: AiChatSession[]): Promise<void> {
  const normalized = normalizeSessions(sessions);
  writeLocalMirror(normalized);

  try {
    const db = await openAiHistoryDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.clear();
      for (const s of normalized) {
        store.put(s);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // LocalStorage mirror already saved what fits
  }
}

export function loadActiveAiSessionId(): string | null {
  try {
    const id = localStorage.getItem(LS_ACTIVE_ID_KEY);
    return id && id.trim() ? id : null;
  } catch {
    return null;
  }
}

export function saveActiveAiSessionId(sessionId: string | null): void {
  try {
    if (sessionId) {
      localStorage.setItem(LS_ACTIVE_ID_KEY, sessionId);
    } else {
      localStorage.removeItem(LS_ACTIVE_ID_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}
