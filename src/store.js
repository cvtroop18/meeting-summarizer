const DB = 'meeting-summarizer-v010';
const TABLE = 'sessions';
const KEY = 'current';

export class SessionStore {
  constructor() {
    this.db = null;
    this.memory = [];
    this.persistent = false;
  }

  async open() {
    if (!globalThis.indexedDB) return false;
    try {
      this.db = await new Promise((resolve, reject) => {
        const request = indexedDB.open(DB, 1);
        request.onupgradeneeded = () => request.result.createObjectStore(TABLE);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      this.persistent = true;
      return true;
    } catch {
      this.persistent = false;
      return false;
    }
  }

  async load() {
    if (!this.persistent) return [...this.memory];
    try {
      return await new Promise((resolve, reject) => {
        const request = this.db.transaction(TABLE).objectStore(TABLE).get(KEY);
        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error);
      });
    } catch {
      return [...this.memory];
    }
  }

  async save(segments) {
    this.memory = [...segments];
    if (!this.persistent) return;
    try {
      await new Promise((resolve, reject) => {
        const transaction = this.db.transaction(TABLE, 'readwrite');
        transaction.objectStore(TABLE).put(segments, KEY);
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);
      });
    } catch {
      this.persistent = false;
    }
  }

  async clear() {
    this.memory = [];
    if (this.persistent) {
      await new Promise(resolve => {
        const transaction = this.db.transaction(TABLE, 'readwrite');
        transaction.objectStore(TABLE).delete(KEY);
        transaction.oncomplete = resolve;
        transaction.onerror = resolve;
      });
    }
  }
}

export const RECIPIENT_KEY = 'meeting-summarizer-recipient-v010';

export function getRecipient() {
  try { return localStorage.getItem(RECIPIENT_KEY) || ''; }
  catch { return ''; }
}

export function setRecipient(value) {
  try {
    if (value) localStorage.setItem(RECIPIENT_KEY, value);
    else localStorage.removeItem(RECIPIENT_KEY);
  } catch {}
}

export function clearRecipient() {
  try { localStorage.removeItem(RECIPIENT_KEY); }
  catch {}
}
