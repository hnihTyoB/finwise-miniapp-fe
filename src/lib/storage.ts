/**
 * Safe wrapper for localStorage that gracefully falls back to an in-memory
 * map when localStorage is unavailable or blocked by browser security policies.
 */
const memoryStore = new Map<string, string>();

function isLocalStorageAvailable(): boolean {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return false;
    }
    const testKey = "__finwise_storage_test__";
    window.localStorage.setItem(testKey, "1");
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

const canUseLocalStorage = isLocalStorageAvailable();

export const safeStorage = {
  getItem(key: string): string | null {
    if (canUseLocalStorage) {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return memoryStore.get(key) ?? null;
      }
    }
    return memoryStore.get(key) ?? null;
  },

  setItem(key: string, value: string): void {
    if (canUseLocalStorage) {
      try {
        window.localStorage.setItem(key, value);
        return;
      } catch {
        // Fall through to in-memory store
      }
    }
    memoryStore.set(key, value);
  },

  removeItem(key: string): void {
    if (canUseLocalStorage) {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // Fall through to in-memory store
      }
    }
    memoryStore.delete(key);
  },

  clear(): void {
    if (canUseLocalStorage) {
      try {
        window.localStorage.clear();
      } catch {
        // Fall through to in-memory store
      }
    }
    memoryStore.clear();
  },
};
