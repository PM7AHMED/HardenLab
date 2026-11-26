/**
 * The Jominy curve the bar page works on: the one handed over by the Jominy page (labStore.barExperimentId),
 * otherwise the open experiment when it has readings, otherwise a read-only book curve of Figure 6.9(a).
 * Book curves stay read-only: only their id is kept as a UI choice, never their data.
 */
import { useMemo } from 'react';
import { experimentLabel } from '../components/jominy/ExperimentPicker';
import { lectureIllustrativeExample } from '../data/lecture/lecture04';
import { jominyCurveFromInches, type JominyCurve } from '../lib/bar';
import { figureProvenance } from '../lib/figureCurve';
import type { ProvenanceItem } from '../lib/result';
import { bookCurveById, bookCurves } from './bookCurves';
import { useExperimentsStore, type Experiment } from './experimentsStore';
import { useLabStore } from './labStore';

export interface BarCurve {
  id: string;
  kind: 'student' | 'book';
  label: string;
  /** null when the experiment has fewer than two readings */
  jominy: JominyCurve | null;
  /** what is missing to compute the bar (student data only) */
  missing: 'readings' | 'carbon' | null;
  provenance: ProvenanceItem[];
}

export const DEFAULT_BOOK_CURVE_ID = bookCurves[0]!.id;

const usable = (e: Experiment) => e.readings.length >= 2;

export function curveOfExperiment(e: Experiment): BarCurve {
  const missing = e.readings.length < 2 ? 'readings' : e.carbonWt == null ? 'carbon' : null;
  return {
    id: e.id,
    kind: 'student',
    label: experimentLabel(e),
    jominy: e.readings.length >= 2 ? jominyCurveFromInches(e.readings.map((r) => [r.positionIn, r.hrc] as const), e.carbonWt ?? NaN) : null,
    missing,
    provenance: [e.illustrative ? { badge: 'illustrative', source: lectureIllustrativeExample.source } : { badge: 'input' }],
  };
}

export function curveOfBook(id: string): BarCurve | null {
  const c = bookCurveById(id);
  if (!c) return null;
  return {
    id: c.id,
    kind: 'book',
    label: c.steel,
    jominy: jominyCurveFromInches(c.points, c.carbonWt),
    missing: null,
    provenance: [figureProvenance(c.figure), { badge: 'book-text', source: c.carbonSource }],
  };
}

export function useBarCurve(): BarCurve {
  const experiments = useExperimentsStore((s) => s.experiments);
  const chosen = useLabStore((s) => s.barExperimentId);
  const activeId = useLabStore((s) => s.activeId);
  return useMemo(() => {
    const byId = (id: string | null) => (id ? experiments.find((e) => e.id === id) : undefined);
    const e = byId(chosen);
    if (e) return curveOfExperiment(e);
    const book = chosen ? curveOfBook(chosen) : null;
    if (book) return book;
    const active = byId(activeId) ?? [...experiments].reverse().find(usable);
    if (active && usable(active)) return curveOfExperiment(active);
    return curveOfBook(DEFAULT_BOOK_CURVE_ID)!;
  }, [experiments, chosen, activeId]);
}
