import { describe, expect, it } from 'vitest';
import { createSafeStorage } from './safeStorage';
import { DEFAULT_THEME, THEME_STORAGE_KEY, createThemeStore, resolveTheme } from './themeStore';

function memoryBackend(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, String(v)),
  };
}

describe('theme', () => {
  it('defaults to the light lab-paper theme', () => {
    expect(DEFAULT_THEME).toBe('light');
    expect(createThemeStore(createSafeStorage(memoryBackend)).getState().mode).toBe('light');
  });

  it('resolves system to the system setting, and light/dark to themselves', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });

  it('remembers the choice through the safe storage wrapper', () => {
    const backend = memoryBackend();
    const a = createThemeStore(createSafeStorage(() => backend));
    a.getState().setMode('system');
    expect(backend.getItem(THEME_STORAGE_KEY)).toContain('system');
    const b = createThemeStore(createSafeStorage(() => backend));
    expect(b.getState().mode).toBe('system');
  });

  it('falls back to light for a damaged stored value', () => {
    const backend = memoryBackend();
    backend.setItem(THEME_STORAGE_KEY, JSON.stringify({ state: { mode: 'neon' }, version: 1 }));
    expect(createThemeStore(createSafeStorage(() => backend)).getState().mode).toBe('light');
    backend.setItem(THEME_STORAGE_KEY, '{not json');
    expect(createThemeStore(createSafeStorage(() => backend)).getState().mode).toBe('light');
  });

  it('keeps working when storage throws', () => {
    const s = createThemeStore(
      createSafeStorage(() => {
        throw new Error('blocked');
      }),
    );
    s.getState().setMode('dark');
    expect(s.getState().mode).toBe('dark');
  });
});
