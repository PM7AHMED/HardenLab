/**
 * A localStorage wrapper that never throws. Private windows, blocked site data, a full quota or
 * a missing `window` (tests) fall back to an in-memory map, so the app keeps working for the session.
 */
export interface SafeStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  /** true while values reach the real storage */
  readonly persistent: boolean;
}

export function createSafeStorage(getBackend: () => Storage | undefined = () => globalThis.localStorage): SafeStorage {
  const memory = new Map<string, string>();
  let backend: Storage | undefined;
  try {
    backend = getBackend();
    // probe: some browsers expose localStorage but throw on write
    const probe = '__hardenlab_probe__';
    backend?.setItem(probe, '1');
    backend?.removeItem(probe);
  } catch {
    backend = undefined;
  }
  let persistent = backend !== undefined;
  return {
    get persistent() {
      return persistent;
    },
    getItem(key) {
      if (memory.has(key)) return memory.get(key)!;
      try {
        return backend?.getItem(key) ?? null;
      } catch {
        return null;
      }
    },
    setItem(key, value) {
      try {
        if (!backend) throw new Error('no storage');
        backend.setItem(key, value);
        memory.delete(key);
      } catch {
        persistent = false;
        memory.set(key, value);
      }
    },
    removeItem(key) {
      memory.delete(key);
      try {
        backend?.removeItem(key);
      } catch {
        /* ignore */
      }
    },
  };
}

export const safeStorage = createSafeStorage();
