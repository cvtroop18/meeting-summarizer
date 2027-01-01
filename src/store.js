const DB = 'meeting-summarizer-v010';
const TABLE = 'sessions';
const KEY = 'current';
const TRANSCRIPT = 'transcript';

export class SessionStore {
  constructor() { this.db = null; this.memory = []; this.persistent = false; }

  async open() {
    if (!globalThis.indexedDB) return false;
    try {
      this.db = await new Promise((resolve, reject) => {
        const request = indexedDB.open(DB, 2);
        request.onupgradeneeded = event => {
          const db = request.result;
          if (!db.objectStoreNames.contains(TABLE)) db.createObjectStore(TABLE);
          const rows = db.objectStoreNames.contains(TRANSCRIPT)
            ? request.transaction.objectStore(TRANSCRIPT)
            : db.createObjectStore(TRANSCRIPT, { autoIncrement: true });
          if (event.oldVersion < 2) {
            const old = request.transaction.objectStore(TABLE).get(KEY);
            old.onsuccess = () => {
              for (const segment of old.result || []) rows.add(segment);
              request.transaction.objectStore(TABLE).delete(KEY);
            };
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      this.persistent = true;
      return true;
    } catch { this.persistent = false; return false; }
  }

  async load() {
    if (!this.persistent) return [...this.memory];
    try {
      return await new Promise((resolve, reject) => {
        const request = this.db.transaction(TRANSCRIPT).objectStore(TRANSCRIPT).getAll();
        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error);
      });
    } catch { return [...this.memory]; }
  }

  async append(segment) {
    if (!this.persistent) this.memory.push(segment);
    else {
      try {
        await new Promise((resolve, reject) => {
          const tx = this.db.transaction(TRANSCRIPT, 'readwrite');
          tx.objectStore(TRANSCRIPT).add(segment);
          tx.oncomplete = resolve;
          tx.onerror = () => reject(tx.error);
        });
      } catch { this.persistent = false; this.memory.push(segment); }
    }
  }

  async clear() {
    this.memory = [];
    if (!this.persistent) return;
    await new Promise(resolve => {
      const tx = this.db.transaction([TRANSCRIPT, TABLE], 'readwrite');
      tx.objectStore(TRANSCRIPT).clear();
      tx.objectStore(TABLE).delete(KEY);
      tx.oncomplete = resolve;
      tx.onerror = resolve;
    });
  }
}
