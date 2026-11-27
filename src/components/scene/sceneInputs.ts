/**
 * What the pages hand to the 3D scenes, built from src/lib (the scenes only draw it). Kept outside src/scenes
 * so the pages and the tests can use it without loading three.js.
 */
import type { BarProfile, JominyCurve, Medium } from '../../lib/bar';
import { figureCurveInches } from '../../lib/figureCurve';
import type { ProvenanceItem, Result } from '../../lib/result';
import { readingsFromBookCurve, readingsFromExperiment, sectionScene, type SceneReadings, type SectionScene } from '../../lib/scene';
import { bookCurveById, bookCurves } from '../../state/bookCurves';
import type { Experiment } from '../../state/experimentsStore';

export type ReadingsSource = 'student' | 'illustrative' | 'book';

export interface JominySceneInput {
  source: ReadingsSource;
  readings: SceneReadings;
  /** the book curve shown when the experiment has no readings */
  bookCurveId: string | null;
}

/**
 * The open experiment's readings when it has any (exactly the student's data); otherwise a read-only
 * Figure 6.9(a) curve read every 1/16 in.
 */
export function jominySceneInput(e: Experiment | null, bookCurveId: string | null): JominySceneInput {
  if (e && e.readings.length > 0)
    return { source: e.illustrative ? 'illustrative' : 'student', readings: readingsFromExperiment(e.readings, e.illustrative ? 'illustrative' : 'input'), bookCurveId: null };
  const c = (bookCurveId ? bookCurveById(bookCurveId) : undefined) ?? bookCurves[0]!;
  return { source: 'book', readings: readingsFromBookCurve(figureCurveInches(c.figure, c.curveKey)), bookCurveId: c.id };
}

export interface BarSceneCase {
  key: string;
  medium: Medium;
  /** the cut face exactly as barHardness() gives it */
  section: SectionScene;
  /** badges of the barHardness() result */
  provenance: ProvenanceItem[];
}

export const barSceneCase = (key: string, medium: Medium, result: Result<BarProfile>, jominy?: JominyCurve): BarSceneCase | null =>
  result.value ? { key, medium, section: sectionScene(result.value, jominy), provenance: result.provenance } : null;

export interface JominySceneProps {
  input: JominySceneInput;
}

export interface BarSectionSceneProps {
  cases: BarSceneCase[];
}
