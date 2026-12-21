/**
 * Where the game keeps its saves.
 *
 * In the desktop app (Steam) the preload script exposes `window.gameStore`, which keeps each key as a
 * JSON file in the app's save folder, so Steam Cloud can sync it (see desktop/README.md).
 * In a browser it falls back to localStorage. Every call is wrapped: a missing or full store never
 * throws into the game.
 */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

declare global {
  interface Window { gameStore?: KeyValueStore }
}

function backend(): KeyValueStore | null {
  try {
    if (typeof window !== 'undefined' && window.gameStore) return window.gameStore;
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch { /* storage blocked */ }
  return null;
}

export const storage: KeyValueStore = {
  getItem(key) {
    try { return backend()?.getItem(key) ?? null; } catch { return null; }
  },
  setItem(key, value) {
    try { backend()?.setItem(key, value); } catch { /* storage full or missing */ }
  },
  removeItem(key) {
    try { backend()?.removeItem(key); } catch { /* storage missing */ }
  },
};

/** True when saves go to files (desktop app). */
export const savesToFiles = (): boolean => typeof window !== 'undefined' && !!window.gameStore;
