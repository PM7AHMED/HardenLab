/** UI state of the steel selection page (Zustand, persisted through safeStorage): required diameter (inches), unit and H. */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { LengthUnit } from './barStore';
import { safeStorage } from './safeStorage';

export interface SelectState {
  diameterIn: number;
  unit: LengthUnit;
  quenchKey: string;
  setDiameter: (v: number) => void;
  setUnit: (u: LengthUnit) => void;
  setQuench: (k: string) => void;
}

export const useSelectStore = create<SelectState>()(
  persist(
    (set) => ({
      diameterIn: 2,
      unit: 'in',
      quenchKey: '0.35',
      setDiameter: (diameterIn) => set({ diameterIn }),
      setUnit: (unit) => set({ unit }),
      setQuench: (quenchKey) => set({ quenchKey }),
    }),
    {
      name: 'hardenlab.select',
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: ({ diameterIn, unit, quenchKey }) => ({ diameterIn, unit, quenchKey }),
    },
  ),
);
