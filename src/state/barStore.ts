/**
 * UI state of the bar page (Zustand, persisted through safeStorage): diameter (inches, CLAUDE.md Units),
 * the unit the student types in, the quench medium of Figure 6.10 and the compare mode. The Jominy curve
 * shown is labStore.barExperimentId (a student experiment or a read-only book curve id).
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Medium } from '../lib/bar';
import { safeStorage } from './safeStorage';

export type LengthUnit = 'mm' | 'in';
export type CompareMode = 'none' | 'media' | 'diameters';

export interface BarState {
  diameterIn: number;
  diameter2In: number;
  unit: LengthUnit;
  medium: Medium;
  compare: CompareMode;
  setDiameter: (d: number) => void;
  setDiameter2: (d: number) => void;
  setUnit: (u: LengthUnit) => void;
  setMedium: (m: Medium) => void;
  setCompare: (c: CompareMode) => void;
}

export const useBarStore = create<BarState>()(
  persist(
    (set) => ({
      diameterIn: 1.5,
      diameter2In: 2.5,
      unit: 'mm',
      medium: 'oil',
      compare: 'none',
      setDiameter: (diameterIn) => set({ diameterIn }),
      setDiameter2: (diameter2In) => set({ diameter2In }),
      setUnit: (unit) => set({ unit }),
      setMedium: (medium) => set({ medium }),
      setCompare: (compare) => set({ compare }),
    }),
    {
      name: 'hardenlab.bar',
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: ({ diameterIn, diameter2In, unit, medium, compare }) => ({ diameterIn, diameter2In, unit, medium, compare }),
    },
  ),
);
