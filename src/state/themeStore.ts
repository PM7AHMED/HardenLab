/**
 * Colour theme (UI state only). The light 'lab paper' theme is the default; the student can pick
 * light, dark or 'system' (follows prefers-color-scheme) in the rail. The choice is remembered
 * through safeStorage. The resolved theme is written to <html data-theme="light|dark">; the
 * printed page is always light (see the print rule in src/index.css).
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { safeStorage, type SafeStorage } from './safeStorage';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_MODES: readonly ThemeMode[] = ['light', 'dark', 'system'];
export const DEFAULT_THEME: ThemeMode = 'light';
export const THEME_STORAGE_KEY = 'hardenlab.theme';
/** browser chrome colour per resolved theme (same as --paper) */
export const THEME_COLOR: Record<ResolvedTheme, string> = { light: '#F3F5F7', dark: '#0F151D' };

export const resolveTheme = (mode: ThemeMode, systemDark: boolean): ResolvedTheme =>
  mode === 'system' ? (systemDark ? 'dark' : 'light') : mode;

export const isThemeMode = (v: unknown): v is ThemeMode => typeof v === 'string' && (THEME_MODES as readonly string[]).includes(v);

interface ThemeState {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
}

export function createThemeStore(storage: SafeStorage) {
  return create<ThemeState>()(
    persist(
      (set) => ({
        mode: DEFAULT_THEME,
        setMode: (mode) => set({ mode: isThemeMode(mode) ? mode : DEFAULT_THEME }),
      }),
      {
        name: THEME_STORAGE_KEY,
        version: 1,
        storage: createJSONStorage(() => storage),
        partialize: (s) => ({ mode: s.mode }),
        // a damaged or unknown stored value falls back to the default
        merge: (persisted, current) => {
          const mode = (persisted as { mode?: unknown } | undefined)?.mode;
          return { ...current, mode: isThemeMode(mode) ? mode : DEFAULT_THEME };
        },
      },
    ),
  );
}

export const useThemeStore = createThemeStore(safeStorage);

/** Keep <html data-theme> and the browser theme colour in step with the store and the system setting. */
export function bindTheme(doc: Document = document, win: Window = window): () => void {
  const mq = win.matchMedia?.('(prefers-color-scheme: dark)');
  const apply = () => {
    const resolved = resolveTheme(useThemeStore.getState().mode, mq?.matches ?? false);
    doc.documentElement.dataset.theme = resolved;
    doc.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', THEME_COLOR[resolved]));
  };
  apply();
  const unsub = useThemeStore.subscribe(apply);
  mq?.addEventListener('change', apply);
  return () => {
    unsub();
    mq?.removeEventListener('change', apply);
  };
}
