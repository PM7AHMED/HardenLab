/**
 * UI state of the desktop 3D scenes (Zustand, persisted through safeStorage): whether the 3D view is shown on
 * the Jominy page and on the bar page, and which read-only book curve colours the Jominy scene when the open
 * experiment has no readings. A UI choice only: no student data and no book data is stored here.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { safeStorage } from './safeStorage';

export type ScenePage = 'jominy' | 'bar';

export interface SceneState {
  show: Record<ScenePage, boolean>;
  /** a Figure 6.9(a) curve id (bookCurves.ts) for the Jominy scene without student readings */
  bookCurveId: string | null;
  setShow: (page: ScenePage, v: boolean) => void;
  setBookCurve: (id: string) => void;
}

export const useSceneStore = create<SceneState>()(
  persist(
    (set, get) => ({
      show: { jominy: false, bar: false },
      bookCurveId: null,
      setShow: (page, v) => set({ show: { ...get().show, [page]: v } }),
      setBookCurve: (bookCurveId) => set({ bookCurveId }),
    }),
    {
      name: 'hardenlab.scene',
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: ({ show, bookCurveId }) => ({ show, bookCurveId }),
    },
  ),
);
