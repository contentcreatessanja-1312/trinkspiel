import type { StateStorage } from 'zustand/middleware';

const memory = new Map<string, string>();

function available(): boolean {
  try {
    const k = '__pz_test__';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

const hasLocal = typeof window !== 'undefined' && available();

/** localStorage mit Fallback auf Arbeitsspeicher (z. B. im privaten Modus oder in Sandbox-Iframes). */
export const safeStorage: StateStorage = {
  getItem: (name) => (hasLocal ? window.localStorage.getItem(name) : memory.get(name) ?? null),
  setItem: (name, value) => {
    try {
      if (hasLocal) window.localStorage.setItem(name, value);
      else memory.set(name, value);
    } catch {
      memory.set(name, value);
    }
  },
  removeItem: (name) => {
    if (hasLocal) window.localStorage.removeItem(name);
    memory.delete(name);
  },
};

export const storageIsPersistent = hasLocal;
