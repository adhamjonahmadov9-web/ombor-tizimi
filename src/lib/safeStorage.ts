// Safe LocalStorage wrapper to prevent SecurityError inside sandboxed iframes
const memoryStorage: Record<string, string> = {};

export const safeStorage = {
  getItem(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      console.warn("localStorage.getItem blocked, using memory storage fallback:", e);
      return memoryStorage[key] !== undefined ? memoryStorage[key] : null;
    }
  },
  setItem(key: string, value: string): void {
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {
      console.warn("localStorage.setItem blocked, using memory storage fallback:", e);
      memoryStorage[key] = String(value);
    }
  },
  removeItem(key: string): void {
    try {
      window.localStorage.removeItem(key);
    } catch (e) {
      console.warn("localStorage.removeItem blocked, using memory storage fallback:", e);
      delete memoryStorage[key];
    }
  },
  clear(): void {
    try {
      window.localStorage.clear();
    } catch (e) {
      console.warn("localStorage.clear blocked, clearing memory storage:", e);
      for (const k in memoryStorage) {
        delete memoryStorage[k];
      }
    }
  }
};
