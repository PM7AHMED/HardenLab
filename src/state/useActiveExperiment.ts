/** The experiment open in the lab and the report: the chosen one, or the most recent when none is chosen. */
import { useMemo } from 'react';
import { fiveSteps, type FiveSteps } from '../lib/fiveSteps';
import { useExperimentsStore, type Experiment } from './experimentsStore';
import { useLabStore } from './labStore';

export function useActiveExperiment(): Experiment | null {
  const experiments = useExperimentsStore((s) => s.experiments);
  const activeId = useLabStore((s) => s.activeId);
  return experiments.find((e) => e.id === activeId) ?? experiments[experiments.length - 1] ?? null;
}

export const stepsOf = (e: Experiment | null): FiveSteps =>
  fiveSteps({ readings: e?.readings ?? [], carbonWt: e?.carbonWt ?? null, quenchKey: e?.quenchKey ?? null });

export function useFiveSteps(e: Experiment | null): FiveSteps {
  return useMemo(() => stepsOf(e), [e]);
}
