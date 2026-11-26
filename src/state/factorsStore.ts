/** UI state of the factors page (Zustand, persisted through safeStorage): grain size, carbon and one content per Table 6.3 element. */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { TableElement } from '../lib/composition';
import { safeStorage } from './safeStorage';

export interface FactorsState {
  grainSize: number;
  C: number;
  wt: Record<TableElement, number>;
  setGrainSize: (v: number) => void;
  setC: (v: number) => void;
  setWt: (el: TableElement, v: number) => void;
  resetWt: () => void;
}

const zero = (): Record<TableElement, number> => ({ Mn: 0, Si: 0, Ni: 0, Cr: 0, Mo: 0 });

export const useFactorsStore = create<FactorsState>()(
  persist(
    (set) => ({
      grainSize: 7,
      C: 0.5,
      wt: { ...zero(), Mn: 0.6 },
      setGrainSize: (grainSize) => set({ grainSize }),
      setC: (C) => set({ C }),
      setWt: (el, v) => set((s) => ({ wt: { ...s.wt, [el]: v } })),
      resetWt: () => set({ wt: zero() }),
    }),
    {
      name: 'hardenlab.factors',
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: ({ grainSize, C, wt }) => ({ grainSize, C, wt }),
    },
  ),
);
