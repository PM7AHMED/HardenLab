/** UI state of the composition page (Zustand, persisted through safeStorage): the typed composition, the B/Co/V toggles and the chosen H. */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { UnfactoredElement } from '../lib/composition';
import { safeStorage } from './safeStorage';

export type AmountElement = 'Mn' | 'Si' | 'Ni' | 'Cr' | 'Mo' | 'S' | 'P';
export const AMOUNT_ELEMENTS: readonly AmountElement[] = ['Mn', 'Si', 'Ni', 'Cr', 'Mo', 'S', 'P'];
export const PRESENCE_ELEMENTS: readonly UnfactoredElement[] = ['B', 'Co', 'V'];

export interface CompositionInputs {
  C: number;
  grainSize: number;
  amounts: Record<AmountElement, number | null>;
  present: Record<UnfactoredElement, boolean>;
}

export interface CompositionState extends CompositionInputs {
  /** H as printed in Table 6.1 */
  quenchKey: string;
  setC: (v: number) => void;
  setGrainSize: (v: number) => void;
  setAmount: (el: AmountElement, v: number | null) => void;
  togglePresent: (el: UnfactoredElement) => void;
  setQuench: (k: string) => void;
  /** replace the whole composition (a book example) */
  load: (c: CompositionInputs) => void;
}

export const emptyAmounts = (): Record<AmountElement, number | null> => ({ Mn: null, Si: null, Ni: null, Cr: null, Mo: null, S: null, P: null });
export const noPresence = (): Record<UnfactoredElement, boolean> => ({ B: false, Co: false, V: false });

export const useCompositionStore = create<CompositionState>()(
  persist(
    (set) => ({
      C: 0.4,
      grainSize: 7,
      amounts: { ...emptyAmounts(), Mn: 0.7 },
      present: noPresence(),
      quenchKey: '0.35',
      setC: (C) => set({ C }),
      setGrainSize: (grainSize) => set({ grainSize }),
      setAmount: (el, v) => set((s) => ({ amounts: { ...s.amounts, [el]: v } })),
      togglePresent: (el) => set((s) => ({ present: { ...s.present, [el]: !s.present[el] } })),
      setQuench: (quenchKey) => set({ quenchKey }),
      load: (c) => set({ C: c.C, grainSize: c.grainSize, amounts: { ...c.amounts }, present: { ...c.present } }),
    }),
    {
      name: 'hardenlab.composition',
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: ({ C, grainSize, amounts, present, quenchKey }) => ({ C, grainSize, amounts, present, quenchKey }),
    },
  ),
);
