/** UI state of the Grossmann page (Zustand, persisted through safeStorage): medium, direction and the typed diameter (inches). */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { LengthUnit } from './barStore';
import { safeStorage } from './safeStorage';

export type GrossmannDirection = 'DItoDc' | 'DctoDI';

export interface GrossmannState {
  /** H as printed in Table 6.1 ('0.35', '∞') */
  quenchKey: string;
  direction: GrossmannDirection;
  valueIn: number;
  unit: LengthUnit;
  setQuench: (k: string) => void;
  setDirection: (d: GrossmannDirection) => void;
  setValue: (v: number) => void;
  setUnit: (u: LengthUnit) => void;
  /** set all inputs at once (the book's worked example) */
  load: (s: Pick<GrossmannState, 'quenchKey' | 'direction' | 'valueIn'>) => void;
}

export const useGrossmannStore = create<GrossmannState>()(
  persist(
    (set) => ({
      quenchKey: '1.00',
      direction: 'DItoDc',
      valueIn: 2,
      unit: 'in',
      setQuench: (quenchKey) => set({ quenchKey }),
      setDirection: (direction) => set({ direction }),
      setValue: (valueIn) => set({ valueIn }),
      setUnit: (unit) => set({ unit }),
      load: (s) => set(s),
    }),
    {
      name: 'hardenlab.grossmann',
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: ({ quenchKey, direction, valueIn, unit }) => ({ quenchKey, direction, valueIn, unit }),
    },
  ),
);
