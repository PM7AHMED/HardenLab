/**
 * The catalogue of every formula string the engine attaches to a 'computed' value.
 * Engine modules never write a formula literal: they call one of these builders, so the UI
 * can give each formula an Arabic wording (src/i18n/formula.ts) and a test can prove none is
 * missing (src/i18n/formula.test.ts). The strings stay symbolic English, shown LTR.
 */
import { fmt } from './result';

export const FORMULAS = {
  /** jominy.ts: 50% martensite hardness between two lecture rows */
  h50LectureRows: () => 'linear interpolation in C between lecture table rows',
  /** jominy.ts: 50% martensite hardness between the lecture's last row and the book's 0.8% C value */
  h50BetweenSources: (h0: number, cLecture: number, hBook: number, cBook: number) =>
    `linear between ${h0} HRC at ${cLecture}% C (lecture 04) and ${hBook} HRC at ${cBook}% C (book)`,
  /** jominy.ts: J50 from the student's readings */
  j50Crossing: (targetHrc: number) => `J50 = first crossing of ${fmt(targetHrc, 2)} HRC, linear between neighbouring readings`,
  /** jominy.ts: precision of J50 when its two readings are more than 1/16 in apart, carried to DI and Dc */
  j50Precision: () => 'J50 ± u, u = half the gap between the two readings around the crossing; DI and Dc ranges read at J50 - u and J50 + u',
  /** jominy.ts: cooling rate at 700 °C from the top scale of Fig 6.10 */
  coolingRateLog: () => 'linear interpolation in log10(rate) between neighbouring labels of the top scale',
  /** jominy.ts: the model cross-check is skipped when DI is only a bound */
  notEvaluatedForBound: () => 'not evaluated for a bound',
  /** composition.ts: base DI between Table 6.3 carbon rows, one grain-size column */
  baseDIRows: (rows: readonly string[], grainSize: number) =>
    `linear interpolation in C between Table 6.3 rows ${rows.join(' and ')} (grain size ${grainSize})`,
  /** composition.ts: base DI between two grain-size columns of Table 6.3 */
  baseDIColumns: (lo: number, hi: number, t: number) =>
    `linear interpolation in C, then in grain-size number between columns ${lo} and ${hi}: base = B${lo} + ${fmt(t, 3)} x (B${hi} - B${lo})`,
  /** composition.ts: base DI between two grain-size curves of Fig 6.11 */
  baseDIFigure: (curves: readonly number[]) => `linear interpolation in grain-size number between the Figure 6.11 curves ${curves.join(' and ')}`,
  /** composition.ts: multiplying factor below the first Table 6.3 row */
  factorBelowTable: (xFirst: number, f0: number) => `linear between F(0) = 1 (Figure 6.12) and F(${xFirst}) = ${f0} (Table 6.3)`,
  /** composition.ts: multiplying factor between two Table 6.3 rows */
  factorTableRows: (rows: readonly string[], element: string) => `linear interpolation between Table 6.3 rows ${rows.join(' and ')} (${element})`,
  /** composition.ts: multiplying factor above Table 6.3, read from Fig 6.12 and tied to the table's last row */
  factorFigureScaled: (xEnd: number, tableAtEnd: number, figAtX: number, figAtEnd: number) =>
    `F(x) = F_table(${xEnd}) x F_fig(x) / F_fig(${xEnd}) = ${tableAtEnd} x ${fmt(figAtX, 4)} / ${fmt(figAtEnd, 4)}`,
  /** composition.ts: DI as a product of factors */
  idealDiameterProduct: (elements: readonly string[]) => `DI = base x ${elements.map((e) => `F_${e}`).join(' x ') || '1'}`,
  /** figureCurve.ts: position where a book curve reaches the 50% martensite hardness */
  halfMartensiteOnCurve: (hrc: number) => `HRC(x50) = ${fmt(hrc, 2)} HRC ; linear between drawn points`,
  /** grossmann.ts: heat-conduction model used as a cross-check of Fig 6.6 */
  grossmannModel: () =>
    'DI = Dc x sqrt(Fo_half(H x Dc) / Fo_half(inf)); infinite cylinder, Bi = H x D with H in 1/in (h/2k); centre series with lambda J1(lambda) = Bi J0(lambda), 40 terms; Fo_half: centre at half of (T0 - Tq)',
  /** method.ts: the Biot number of the conduction model (sources page) */
  biotNumber: () => 'Bi = H x D ; H in 1/in (H = h/2k), D = bar diameter in in',
  /** method.ts: the half-temperature criterion of the conduction model (sources page) */
  halfTemperature: () =>
    'theta = (T - Tq) / (T0 - Tq) ; the centre is cooled when theta_centre(Bi, Fo) = 1/2, at Fo = Fo_half(Bi) ; DI = Dc x sqrt(Fo_half(H x Dc) / Fo_half(inf))',
  /** grossmann.ts: Dc or DI between two H curves of Fig 6.6 */
  fig66LogH: (curves: readonly number[]) => `interpolation in log10 H between the Figure 6.6 curves H = ${curves.join(' and H = ')}`,
  /** grossmann.ts: DI for an H between two drawn curves, solved as the inverse of the interpolated Dc(DI) */
  fig66Inverse: () => 'DI solved (bisection) so that Dc(DI, H) interpolated in log10 H equals the given Dc',
  /** bar.ts: hardness at a radius from the Jominy curve */
  barEquivalent: () => 'hardness = Jominy curve at the equivalent position (linear between readings)',
  /** bar.ts: hardness profile between the chart radii */
  barProfile: () => 'profile between the four chart radii: monotone cubic (Fritsch-Carlson) in r, zero slope at the axis',
  /** barSection.ts: through-hardening verdict and hardened depth */
  barVerdict: () => 'through-hardened when HRC(centre) >= HRC(50% M); hardened depth = R - r50, r50 where the profile falls to HRC(50% M)',
  /** bar.ts: largest diameter whose centre still reaches the 50% martensite hardness */
  throughHardenedLimit: () => 'D* = diameter where HRC(centre, D) = HRC(50% M); centre from Fig 6.10, bisection in D',
  /** select.ts: steel selection rule */
  selectSteels: () => 'Dc = Fig 6.6(DI_avg, H); keep Dc >= required diameter; sort by relative cost',
  /** band.ts: a reading against the 4145H hardenability band of Fig 6.9(b) */
  bandCheck: (uncertainty: number) =>
    `inside when lower(x) <= HRC <= upper(x), limits linear between drawn points; within ${fmt(uncertainty, 2)} HRC of a limit: on the edge`,
  /** scene.ts: schematic timeline of the cooling front in the 3D Jominy scene */
  sceneCoolingFront: () =>
    'schematic: front speed proportional to the cooling rate at 700 °C on the Figure 6.10 top scale (log-linear between labels; the first label rate before it); t = 1 at the last label',
  /** scene.ts: colour of the bar in the 3D Jominy scene */
  sceneBarColour: () => 'bar colour = hardness ramp at HRC(x), HRC linear between neighbouring readings; no colour outside the readings',
  /** units.ts: every displayed unit conversion */
  unitConversion: () => 'mm = in × 25.4 ; J (1/16 in) = in × 16',
} as const;

export type FormulaId = keyof typeof FORMULAS;
