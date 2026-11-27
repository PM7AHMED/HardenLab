/**
 * Builds docs/science-review.md: every constant the app uses (value, unit, page, status), every formula of the
 * catalogue with its reference, every audit entry, and every schematic or illustrative element.
 * The document is generated from the data files so it cannot drift: src/lib/scienceReview.test.ts fails when
 * the file on disk differs from this output (regenerate: see that test).
 * Not imported by the app. Scene and component constants are passed in by the test (src/scenes must stay lazy).
 */
import { audit } from '../data/audit';
import { allFigures, bookFacts, exampleAisi8640, exampleP118, table6_1, table6_2, table6_3, TABLE6_3_ELEMENTS, TABLE6_3_GRAIN_SIZES, TABLE6_3_PERCENT } from '../data/book';
import { fig6_10aCoolingRateScale } from '../data/book/fig6_10a';
import { fig6_10bCoolingRateScale as scaleB } from '../data/book/fig6_10b';
import { fig6_6Construction } from '../data/book/fig6_6';
import { fig6_8Construction } from '../data/book/fig6_8';
import { halfMartensiteHardness, jominyCoolingRates, jominyQuenchTime, lectureAlloyingNotes, lectureIllustrativeExample, lectureNotes } from '../data/lecture/lecture04';
import type { SourceRef } from '../data/types';
import { BAND_EDGE_HRC } from './band';
import { RADIUS_FRACTION } from './bar';
import { GRAIN_SIZE_RANGE, TABLE_C_MAX, TABLE_C_MIN } from './composition';
import { CONSISTENCY_H } from './consistency';
import { COMPARISON_H } from './fiveSteps';
import { FORMULAS, type FormulaId } from './formulas';
import { H_MAX, H_MIN, HINF_LINE_EQUAL_ABOVE_IN, MODEL_TERMS } from './grossmann';
import { MIN_READINGS, PRECISION_GAP, READING_HRC_RANGE } from './jominy';
import { FRONT_TAIL, GLOW_LIMIT_C, JOMINY_FIXTURE } from './scene';
import { INCH_PER_SIXTEENTH, MM_PER_INCH } from './units';
import { FIG69_CARBON } from '../state/bookCurves';
import { HALF_MARTENSITE_COLOR, RAMP_STOPS } from '../theme/ramp';

/** constants that live in src/scenes or in components, handed in by the test */
export interface ReviewExtras {
  /** EtchedSections: illustrative unhardened-core radius / R per bar diameter (in) */
  etchedCore: Readonly<Record<number, number>>;
  /** Jominy scene phase durations (s) and the share of the quench before the jet reaches the bar */
  sceneDurations: Readonly<Record<string, number>>;
  sceneJetOn: number;
  sceneIndentStep: number;
  /** bar scene V-block profile in units of R */
  vblock: Readonly<Record<string, number>>;
}

/* ---------------- helpers ---------------- */

const ISOLATES = /[⁦-⁩]/g;
const plain = (s: string) => s.replace(ISOLATES, '');
const num = (v: number | null | undefined): string => (v == null ? '—' : v === Infinity ? '∞' : String(v));
const cell = (s: string) => plain(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const page = (r: SourceRef) =>
  r.document === 'book' ? `book p.${r.printedPage} (PDF ${r.pdfPage})` : `lecture 04 p.${r.printedPage} (PDF ${r.pdfPage})`;
const table = (head: string[], rows: (string | number)[][], align?: string[]) =>
  [
    `| ${head.join(' | ')} |`,
    `|${(align ?? head.map(() => '---')).join('|')}|`,
    ...rows.map((r) => `| ${r.map((c) => cell(String(c))).join(' | ')} |`),
  ].join('\n');

/* ---------------- formula references ---------------- */

type Sample<K extends FormulaId> = Parameters<(typeof FORMULAS)[K]>;
interface FormulaRef<K extends FormulaId> {
  args: Sample<K>;
  ref: string;
}

/** every catalogue entry: sample arguments for the printed form, and where the method comes from */
const FORMULA_REFS: { [K in FormulaId]: FormulaRef<K> } = {
  h50LectureRows: { args: [], ref: 'lecture 04 p.7 table (0.20-0.60% C); linear interpolation is the app method' },
  h50BetweenSources: { args: [51, 0.6, 54, 0.8], ref: 'lecture 04 p.7 last row and book p.114 (Rc 54 at 0.8% C)' },
  j50Crossing: { args: [45], ref: 'book p.114 (J50 notation), lecture 04 p.7 step 3' },
  j50Precision: { args: [], ref: 'app method; reading interval 1/16 in, book p.114' },
  coolingRateLog: { args: [], ref: 'Fig 6.10 top scale, book p.116 (log interpolation is the app method)' },
  notEvaluatedForBound: { args: [], ref: 'app rule' },
  baseDIRows: { args: [['0.50', '0.55'], 8], ref: 'Table 6.3, book p.122' },
  baseDIColumns: { args: [6, 7, 0.5], ref: 'Table 6.3, book p.122' },
  baseDIFigure: { args: [[4, 5]], ref: 'Fig 6.11, book p.117' },
  factorBelowTable: { args: [0.05, 1.167], ref: 'Fig 6.12 (all lines start at F = 1), Table 6.3, book p.117 and p.122' },
  factorTableRows: { args: [['0.50', '0.55'], 'Mn'], ref: 'Table 6.3, book p.122' },
  factorFigureScaled: { args: [1, 1.364, 1.84, 1.41], ref: 'Fig 6.12 tied to Table 6.3 at its last row, book p.117 and p.122' },
  idealDiameterProduct: { args: [['Mn', 'Cr', 'Ni']], ref: 'book p.118 (DI = base x F_Mn x F_Cr x F_Ni), p.121 example' },
  halfMartensiteOnCurve: { args: [45], ref: 'Fig 6.9(a), book p.115' },
  grossmannModel: { args: [], ref: 'H definition book p.112; the conduction model is the app cross-check, not a source value' },
  biotNumber: { args: [], ref: 'H definition book p.112; app model' },
  halfTemperature: { args: [], ref: 'app model (cross-check of Fig 6.6)' },
  fig66LogH: { args: [[0.5, 1]], ref: 'Fig 6.6, book p.113 (log10 H interpolation is the app method)' },
  fig66Inverse: { args: [], ref: 'Fig 6.6, book p.113' },
  barEquivalent: { args: [], ref: 'Fig 6.10(a)/(b), book p.116-117' },
  barProfile: { args: [], ref: 'Fig 6.10 radii; idea of Fig 6.4 (book p.110) and lecture 04 p.2' },
  barVerdict: { args: [], ref: 'book p.111 (50% martensite criterion)' },
  throughHardenedLimit: { args: [], ref: 'Fig 6.10 centre curve, book p.116' },
  selectSteels: { args: [], ref: 'Table 6.2 (book p.115), Fig 6.6 (book p.113), Table 6.1 (book p.113)' },
  bandCheck: { args: [BAND_EDGE_HRC], ref: 'Fig 6.9(b), book p.115' },
  sceneCoolingFront: { args: [], ref: 'schematic; order of the Fig 6.10 top scale, book p.116' },
  sceneBarColour: { args: [], ref: 'hardness ramp (design rule) on the readings' },
  unitConversion: { args: [], ref: 'definition (1 in = 25.4 mm; J in 1/16 in, book p.114)' },
};

const formulaRows = (): (string | number)[][] =>
  (Object.keys(FORMULA_REFS) as FormulaId[]).map((id) => {
    const r = FORMULA_REFS[id] as FormulaRef<FormulaId>;
    const text = (FORMULAS[id] as (...a: unknown[]) => string)(...(r.args as unknown[]));
    return [`\`${id}\``, `\`${text}\``, r.ref];
  });

/* ---------------- document ---------------- */

export function scienceReviewMarkdown(x: ReviewExtras): string {
  const out: string[] = [];
  const h = (s: string) => out.push('', s, '');
  out.push('# Science review');
  out.push('');
  out.push(
    'Generated by `src/lib/scienceReview.ts` from the data files; `src/lib/scienceReview.test.ts` fails when this file is stale. ' +
      'Regenerate (PowerShell): `$env:WRITE_SCIENCE_REVIEW=1; npx vitest run src/lib/scienceReview.test.ts`.',
  );
  out.push('');
  out.push(
    'Sources: the course book (Rajan, Sharma and Sharma, *Heat Treatment: Principles and Techniques*, Chapter 6, printed pages 108-122; PDF page = printed page + 16) ' +
      'and lecture 04 (secondary; slide footer "Page N" is PDF page N + 1). Status: **printed** (table cell or text of the book), **digitized** (read from a book figure, with its reading uncertainty), ' +
      '**lecture**, **computed** (by `src/lib`), **schematic / illustrative** (a drawing or teaching value, never data).',
  );
  out.push('');
  out.push(
    'Review of phase 8: every cited page was re-rendered and compared with the app. Tables 6.1, 6.2 and 6.3 match cell by cell; every stored point of the 31 digitized curves lies within 0.21 pt of the printed ink ' +
      '(the origin points of Fig 6.12 within 1.2 pt, at the clip edge), each curve on its labelled line; the paraphrases match their pages. Fixes are listed at the end.',
  );

  /* ---- 1. book tables ---- */
  h('## 1. Book tables (printed)');
  out.push(`### Table 6.1 — H values for some quenching media (${page(table6_1.source)})`, '');
  out.push(table(['H', 'medium', 'state'], table6_1.rows.map((r) => [r.printedH, r.medium, r.state ?? '—'])));
  out.push('', `### Table 6.2 — brief description of some AISI steels (${page(table6_2.source)})`, '');
  out.push(
    table(
      ['AISI', 'average alloy content (as printed)', 'average DI (in)', 'C basis (wt%)', 'relative cost'],
      table6_2.rows.map((r) => [r.printedAisi, r.printedAlloyContent, r.printedDI, r.carbonBasis, r.printedCost]),
    ),
  );
  out.push('', `### Table 6.3 — hardenability multiplying factors (${page(table6_3.source)})`, '');
  out.push('Base DI in inches by ASTM grain size; factors are dimensionless. Row key = carbon wt% for the base columns and element wt% for the factor columns. Cells as printed (— = empty).', '');
  out.push(
    table(
      ['wt%', ...TABLE6_3_GRAIN_SIZES.map((g) => `GS ${g}`), ...TABLE6_3_ELEMENTS],
      TABLE6_3_PERCENT.map((p, i) => [
        p,
        ...TABLE6_3_GRAIN_SIZES.map((g) => table6_3.printed.baseDI[g][i] ?? '—'),
        ...TABLE6_3_ELEMENTS.map((e) => table6_3.printed.factors[e][i] ?? '—'),
      ]),
    ),
  );

  /* ---- 2. book text values ---- */
  h('## 2. Book text values (printed, paraphrased in Arabic)');
  out.push(
    table(
      ['id', 'page', 'values', 'Arabic paraphrase'],
      bookFacts.map((f) => [
        f.id,
        page(f.source),
        f.values.length ? f.values.map((v) => `${num(v.value)} ${v.unit} (${v.what})`).join('; ') : f.qualitativeOnly ? 'qualitative only' : '—',
        f.textAr,
      ]),
    ),
  );
  out.push('', `### Worked example p.118 (${page(exampleP118.source)})`, '');
  out.push(
    `Grain size ${exampleP118.grainSize}; composition ${Object.entries(exampleP118.composition).map(([k, v]) => `${v}% ${k}`).join(', ')}; ` +
      `base DI ${exampleP118.printedBaseDI} in; factors ${exampleP118.printedFactors.map((f) => `${f.element} ${f.wt}% = ${f.printed}`).join(', ')}; printed DI ${exampleP118.printedDI} in.`,
  );
  out.push('', `### Worked example AISI 8640 (${page(exampleAisi8640.source)})`, '');
  out.push(`Grain size ${exampleAisi8640.grainSize}; limits ${Object.entries(exampleAisi8640.limits).map(([k, [a, b]]) => `${k} ${a}-${b}%`).join(', ')}.`, '');
  for (const side of ['maximum', 'minimum'] as const) {
    const s = exampleAisi8640[side];
    out.push(
      `- ${side}: base ${s.printedBaseDI} in (text: ${s.printedBaseCarbonText}% C); factor list ${s.printedFactors.map((f) => `${f.element} ${f.wt}% = ${f.printed}`).join(', ')}; ` +
        `product line ${s.printedProduct.join(' x ')} = ${s.printedDI} in.`,
    );
  }
  out.push('', `### Constructions drawn on the figures`, '');
  out.push(
    table(
      ['figure', 'printed', 'dashed line read at (x, y)'],
      [
        ['Fig 6.6 (book p.113)', fig6_6Construction.printed, `${fig6_6Construction.readX}, ${fig6_6Construction.readY} in`],
        ['Fig 6.8 (book p.114)', fig6_8Construction.printed, `J = ${fig6_8Construction.readX}, DI = ${fig6_8Construction.readY} in`],
      ],
    ),
  );

  /* ---- 3. digitized figures ---- */
  h('## 3. Digitized figures');
  out.push(
    table(
      ['figure', 'page', 'x axis', 'y axis', 'calibration x / y', 'reading uncertainty (x, y)', 'curves (points)'],
      allFigures.map((f) => [
        `Fig ${f.figure}`,
        page(f.source),
        `${f.x.quantity} (${f.x.unit})`,
        `${f.y.quantity} (${f.y.unit})`,
        `${f.x.calibration} / ${f.y.calibration}`,
        `±${f.uncertainty.x} ${f.x.unit}, ±${f.uncertainty.y} ${f.y.unit}${f.uncertainty.xAbove20 ? `; ±${f.uncertainty.xAbove20} ${f.x.unit} above J = 20` : ''}`,
        f.curves.map((c) => `${c.label} (${c.points.length})`).join(', '),
      ]),
    ),
  );
  out.push('', '### Fig 6.10 top scale: cooling rate at 700 °C (digitized label positions, book p.116)', '');
  out.push(
    table(
      ['rate (°C/s)', 'J in (a) water (1/16 in)', 'J in (b) oil (1/16 in)', 'uncertainty (1/16 in)'],
      fig6_10aCoolingRateScale.map((m, i) => [m.rateCPerS, m.J, scaleB[i]!.J, `±${m.JUncertainty}`]),
    ),
  );
  out.push('', '### Curve points', '');
  out.push('Every stored point, in the axis units of its figure, as `x, y` pairs.', '');
  for (const f of allFigures) {
    out.push(`<details><summary>Fig ${f.figure} — x in ${f.x.unit}, y in ${f.y.unit}</summary>`, '');
    for (const c of f.curves) out.push(`- **${c.label}**: ${c.points.map(([a, b]) => `${a}, ${b}`).join(' ; ')}`);
    out.push('', '</details>', '');
  }

  /* ---- 4. lecture ---- */
  h('## 4. Lecture 04 values (secondary)');
  out.push(`### ${halfMartensiteHardness.labelInLecture}: hardness of 50% martensite (${page(halfMartensiteHardness.source)})`, '');
  out.push(table(['C (wt%)', 'HRC'], halfMartensiteHardness.rows.map((r) => [r.carbon, r.hrc])));
  out.push('', `### Jominy distance against cooling rate (${page(jominyCoolingRates.source)}); comparison only, never used in place of Fig 6.10`, '');
  out.push(table(['J (1/16 in)', 'rate (°C/s)'], jominyCoolingRates.rows.map((r) => [r.sixteenths, r.rateCPerS])));
  out.push('', '### Other lecture values', '');
  out.push(
    table(
      ['item', 'value', 'page', 'note'],
      [
        ['time on the fixture', `${jominyQuenchTime.lecture.minutes} min`, page(jominyQuenchTime.lecture.source), `book: about ${jominyQuenchTime.book.minutes} min (${page(jominyQuenchTime.book.source)}); the book is used`],
        ['reading interval', `${jominyQuenchTime.lectureReadingIntervalIn} in`, page(jominyQuenchTime.lecture.source), 'book adds 1/32 in near the quenched end'],
        ['Mn route', `${lectureAlloyingNotes.manganeseRoute.fromWt}-${lectureAlloyingNotes.manganeseRoute.toWt} wt%`, page(lectureAlloyingNotes.manganeseRoute.source), lectureAlloyingNotes.manganeseRoute.textAr],
        ['boron level', `${lectureAlloyingNotes.boronLevel.wt}%`, page(lectureAlloyingNotes.boronLevel.source), lectureAlloyingNotes.boronLevel.textAr],
        ['Cr and Mo', '—', page(lectureAlloyingNotes.chromiumMolybdenum.source), lectureAlloyingNotes.chromiumMolybdenum.textAr],
        ['cobalt', '—', page(lectureAlloyingNotes.cobalt.source), lectureAlloyingNotes.cobalt.textAr],
        ...lectureNotes.map((n) => [n.id, '—', page(n.source), n.textAr]),
      ],
    ),
  );

  /* ---- 5. engine constants ---- */
  h('## 5. Engine and app constants');
  const fx = JOMINY_FIXTURE;
  out.push(
    table(
      ['constant', 'value', 'unit', 'status', 'source'],
      [
        ['`MM_PER_INCH`', MM_PER_INCH, 'mm/in', 'definition', '1 in = 25.4 mm'],
        ['`INCH_PER_SIXTEENTH`', INCH_PER_SIXTEENTH, 'in', 'definition', 'Jominy unit 1/16 in, book p.114'],
        ['`H_MIN`, `H_MAX`', `${H_MIN}, ${H_MAX}`, '1/in', 'digitized', 'finite H curves drawn in Fig 6.6, book p.113'],
        ['`MODEL_TERMS`', MODEL_TERMS, '-', 'computed', 'series terms of the conduction cross-check (app model)'],
        ['`CONSISTENCY_H`', CONSISTENCY_H, '1/in', 'printed', 'Table 6.1 poor water quench, book p.113'],
        ['`COMPARISON_H`', COMPARISON_H.join(', '), '1/in', 'printed', 'Table 6.1 poor water / good oil quench, book p.113'],
        ['`TABLE_C_MIN`, `TABLE_C_MAX`', `${TABLE_C_MIN}, ${TABLE_C_MAX}`, 'wt%', 'printed', 'carbon range of the Table 6.3 base columns, book p.122'],
        ['`PRECISION_GAP`', PRECISION_GAP, '1/16 in', 'printed', 'reading interval 1/16 in, book p.114'],
        ['`GRAIN_SIZE_RANGE`', GRAIN_SIZE_RANGE.join('-'), 'ASTM No.', 'digitized', 'grain-size curves of Fig 6.11, book p.117'],
        ['`HINF_LINE_EQUAL_ABOVE_IN`', HINF_LINE_EQUAL_ABOVE_IN, 'in', 'digitized', 'Fig 6.6 H = ∞ line, book p.113 (audit fig66-hinf-line)'],
        ['`MIN_READINGS`', MIN_READINGS, 'readings', 'app check', 'fewer readings give a warning; not a source value'],
        ['`READING_HRC_RANGE`', READING_HRC_RANGE.join('-'), 'HRC', 'app check', 'readings outside are flagged as unusual; not a source value'],
        ['`FIG69_CARBON`', FIG69_CARBON, 'wt%', 'printed', 'caption of Fig 6.9(a), book p.115 (see audit fig69a-6165-carbon)'],
        ['`BAND_EDGE_HRC`', BAND_EDGE_HRC, 'HRC', 'digitized', 'reading uncertainty of Fig 6.9(b), book p.115'],
        ['`RADIUS_FRACTION`', Object.entries(RADIUS_FRACTION).map(([k, v]) => `${k} ${v}`).join(', '), 'r/R', 'printed', 'curve labels of Fig 6.10, book p.116'],
        ['`JOMINY_FIXTURE`', `bar ${fx.barDiameterIn} x ${fx.barLengthIn}, orifice ${fx.orificeDiameterIn}, gap ${fx.orificeGapIn}, free jet ${fx.freeJetIn}, flats ${fx.flatDepthIn} deep at ${fx.flatAngleDeg}°, step ${fx.readingStepIn}`, 'in', 'printed', 'book p.114'],
      ],
    ),
  );

  /* ---- 6. formulas ---- */
  h('## 6. Formulas (catalogue `src/lib/formulas.ts`, shown with sample arguments)');
  out.push(table(['id', 'formula', 'reference'], formulaRows()));

  /* ---- 7. audit ---- */
  h(`## 7. Audit of the book (${audit.length} entries, \`src/data/audit.ts\`)`);
  out.push(
    table(
      ['id', 'category', 'severity', 'status', 'page', 'location', 'printed', 'expected', 'measured'],
      audit.map((a) => [
        a.id,
        a.category,
        a.severity,
        a.status,
        page(a.source),
        a.location,
        String(a.printed),
        a.expected == null ? '—' : String(a.expected),
        a.measured ? `${a.measured.value} ± ${a.measured.uncertainty} (${a.measured.from})` : '—',
      ]),
    ),
  );

  /* ---- 8. schematic and illustrative ---- */
  h('## 8. Schematic and illustrative elements (never data)');
  out.push(
    table(
      ['element', 'value', 'badge / label', 'where'],
      [
        ['lecture illustrative Jominy example', `${lectureIllustrativeExample.carbonWt}% C; ${lectureIllustrativeExample.readings.map((r) => `J ${r.J}: ${r.hrc} HRC`).join(', ')}`, `illustrative (${page(lectureIllustrativeExample.source)})`, '`src/data/lecture/lecture04.ts`, loaded as an experiment marked illustrative'],
        ['glow limit of the hot bar', `${GLOW_LIMIT_C} °C`, 'illustrative', '`src/lib/scene.ts` (3D Jominy scene)'],
        ['cooling-front timeline', 'speed proportional to the Fig 6.10 top-scale rate; t = 1 at the last label', 'computed, labelled schematic', '`src/lib/scene.ts`'],
        ['fade of the bar above the last label', `${FRONT_TAIL} of the timeline`, 'schematic', '`src/lib/scene.ts`'],
        ['Jominy scene phase durations', `${Object.entries(x.sceneDurations).map(([k, v]) => `${k} ${v} s`).join(', ')}; jet on at ${x.sceneJetOn} of the quench; ${x.sceneIndentStep} s per indentation`, 'schematic (stated in the scene)', '`src/scenes/jominy/pose.ts`'],
        ['stand, basin, grinder, hardness tester', 'drawn shapes', 'schematic (stated in the scene)', '`src/scenes/jominy/parts.tsx`; bar, orifice, gap and jet are to scale (book p.114)'],
        ['bar section scene V-blocks and bar length', Object.entries(x.vblock).map(([k, v]) => `${k} ${v} R`).join(', '), 'schematic', '`src/scenes/bar/layout.ts`'],
        ['etched sections of Fig 6.5', `unhardened core radius / R: ${Object.entries(x.etchedCore).map(([d, f]) => `${d} in: ${f}`).join(', ')}`, 'illustrative (diameters from book p.111)', '`src/components/grossmann/EtchedSections.tsx`'],
        ['hardness ramp', `${RAMP_STOPS.map((s) => `${s.hrc} HRC ${s.hex}`).join(', ')}; 50% martensite line ${HALF_MARTENSITE_COLOR}`, 'design rule (colour only)', '`src/theme/ramp.ts`'],
      ],
    ),
  );

  /* ---- 9. fixes ---- */
  h('## 9. Fixes made in the phase 8 review');
  out.push(
    [
      '1. `lecture04-illustrative-example`: the reading at J = 8 is 33 HRC as drawn on lecture 04 p.7 (the app had 35).',
      '2. `brine-composition` (book p.112): the book gives "about 12 percent NaCl" without a basis; the unit is now `%` instead of `wt%`.',
      '3. New audit entry `fig69a-6165-carbon`: the curve label 6165 implies about 0.65% C while the caption of Fig 6.9(a) says all curves are 0.45% carbon steels.',
      '4. Fig 6.11 chart: the 0.8% C and 0.90% C zone limits were literals in the component; they now come from the book fact (p.119) and Table 6.3 (p.122). The Table 6.3 carbon range and the grain-size range (Fig 6.11) in `src/lib/composition.ts` are derived from the data the same way.',
      '5. Engine messages: every Arabic warning and badge note of `src/lib` moved to `engineAr` in `src/i18n/ar.ts`; their numbers, and the numbers of formula strings, now go through the digit rule of `src/i18n/format.ts`. The plausibility limits they quote (6 readings, 20-70 HRC) became named constants.',
    ].join('\n'),
  );
  out.push('');
  return out.join('\n').replace(/\n{3,}/g, '\n\n');
}
