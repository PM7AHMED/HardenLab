/**
 * UI state of the Jominy lab and the report (Zustand, persisted through safeStorage):
 * which experiment is open, how positions are typed, the reading step, the chart overlays, and the
 * curve handed to the bar page. Student data itself lives in experimentsStore.ts.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { PositionInputUnit } from '../lib/readingsInput';
import { safeStorage } from './safeStorage';

export interface LabState {
  activeId: string | null;
  positionUnit: PositionInputUnit;
  /** reading every 1/32 in instead of 1/16 in (near the quenched end, book p.114) */
  halfStep: boolean;
  showBookCurves: boolean;
  showBand: boolean;
  /** Jominy curve the bar page works on: a student experiment id or a read-only book curve id (a UI choice, not data) */
  barExperimentId: string | null;
  setActive: (id: string | null) => void;
  setPositionUnit: (u: PositionInputUnit) => void;
  setHalfStep: (v: boolean) => void;
  setShowBookCurves: (v: boolean) => void;
  setShowBand: (v: boolean) => void;
  setBarExperiment: (id: string | null) => void;
}

export const useLabStore = create<LabState>()(
  persist(
    (set) => ({
      activeId: null,
      positionUnit: 'sixteenths',
      halfStep: false,
      showBookCurves: false,
      showBand: false,
      barExperimentId: null,
      setActive: (activeId) => set({ activeId }),
      setPositionUnit: (positionUnit) => set({ positionUnit }),
      setHalfStep: (halfStep) => set({ halfStep }),
      setShowBookCurves: (showBookCurves) => set({ showBookCurves }),
      setShowBand: (showBand) => set({ showBand }),
      setBarExperiment: (barExperimentId) => set({ barExperimentId }),
    }),
    {
      name: 'hardenlab.lab',
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: ({ activeId, positionUnit, halfStep, showBookCurves, showBand, barExperimentId }) => ({
        activeId,
        positionUnit,
        halfStep,
        showBookCurves,
        showBand,
        barExperimentId,
      }),
    },
  ),
);
