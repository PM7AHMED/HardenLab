/**
 * The lecture's illustrative example (lecture 04 p.7) as a new student-side experiment marked
 * 'illustrative', so the five steps can be tried without data. Positions are converted to inches
 * (app state unit) through src/lib/units.ts. It is removed like any experiment, in one click.
 */
import { lectureIllustrativeExample as ex } from '../data/lecture/lecture04';
import { t } from '../i18n/ar';
import { sixteenthsToInches } from '../lib/units';
import type { ExperimentInput } from './experimentsStore';

export function lectureExampleInput(): ExperimentInput {
  return {
    name: t.jominy.example.name,
    carbonWt: ex.carbonWt,
    readings: ex.readings.map((r) => ({ positionIn: sixteenthsToInches(r.J), hrc: r.hrc })),
    illustrative: true,
  };
}
