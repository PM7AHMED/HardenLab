// Table 6.3 (book p.122): hardenability multiplying factors, transcribed from the rendered page
// (300 dpi) and cross-checked against the PDF text layer. Cells are kept exactly as printed,
// including values that break the column pattern (see src/data/audit.ts). Empty cells are null.
import { ar } from '../../lib/arabicText';
import { bookRef } from '../types';

/** row key printed in the first column ("Percent carbon"), also the wt% of the element columns */
export const TABLE6_3_PERCENT = [
  '0.05', '0.10', '0.15', '0.20', '0.25', '0.30', '0.35', '0.40', '0.45', '0.50',
  '0.55', '0.60', '0.65', '0.70', '0.75', '0.80', '0.85', '0.90', '0.95', '1.00',
] as const;

type Column = readonly (string | null)[];

/** base DI (in) by ASTM grain size, for carbon 0.05-0.90 wt%; rows 0.95 and 1.00 are empty */
const baseDI: Record<6 | 7 | 8, Column> = {
  6: ['0.0814', '0.1153', '0.1413', '0.1623', '0.1820', '0.1991', '0.2154', '0.2300', '0.2440', '0.2380',
      '0.273', '0.284', '0.295', '0.306', '0.316', '0.326', '0.326', '0.346', null, null],
  7: ['0.0750', '0.1065', '0.1315', '0.1509', '0.1678', '0.1849', '0.2000', '0.2130', '0.2259', '0.2380',
      '0.251', '0.262', '0.273', '0.283', '0.293', '0.303', '0.312', '0.321', null, null],
  8: ['0.0697', '0.0995', '0.1212', '0.1400', '0.1560', '0.1700', '0.1842', '0.1976', '0.2090', '0.2200',
      '0.231', '0.241', '0.251', '0.260', '0.270', '0.278', '0.287', '0.296', null, null],
};

/** multiplying factor by alloy content (wt% = row key); Mo has no printed value for 0.95 and 1.00 */
const factors: Record<'Mn' | 'Si' | 'Ni' | 'Cr' | 'Mo', Column> = {
  Mn: ['1.167', '1.333', '1.500', '1.667', '1.833', '2.000', '2.167', '2.333', '2.500', '2.667',
       '2.883', '3.000', '3.167', '3.333', '3.500', '3.667', '3.833', '4.000', '4.167', '4.333'],
  Si: ['1.035', '1.070', '1.105', '1.140', '1.175', '1.210', '1.245', '1.280', '1.315', '1.350',
       '1.385', '1.420', '1.455', '1.490', '1.525', '1.560', '1.595', '1.630', '1.665', '1.700'],
  Ni: ['1.018', '1.036', '1.055', '1.073', '1.091', '1.109', '1.128', '1.146', '1.164', '1.182',
       '1.201', '1.219', '1.237', '1.255', '1.273', '1.291', '1.309', '1.321', '1.345', '1.364'],
  Cr: ['1.1080', '1.2160', '1.3240', '1.4320', '1.54', '1.6480', '1.7560', '1.8640', '1.9720', '2.0800',
       '2.1880', '2.2960', '2.4040', '2.5120', '2.62', '2.7280', '2.8360', '2.9440', '3.0520', '3.1600'],
  Mo: ['1.15', '1.30', '1.45', '1.60', '1.75', '1.90', '2.05', '2.20', '2.35', '2.50',
       '2.65', '2.80', '2.95', '3.10', '3.25', '3.40', '3.55', '3.70', null, null],
};

const toNumbers = (c: Column): (number | null)[] => c.map((v) => (v === null ? null : Number(v)));

export type GrainSize = 6 | 7 | 8;
export type Element = 'Mn' | 'Si' | 'Ni' | 'Cr' | 'Mo';
export const TABLE6_3_GRAIN_SIZES: readonly GrainSize[] = [6, 7, 8];
export const TABLE6_3_ELEMENTS: readonly Element[] = ['Mn', 'Si', 'Ni', 'Cr', 'Mo'];

export const table6_3 = {
  id: 'table6_3',
  table: '6.3',
  source: bookRef('table', 'Table 6.3', 122),
  provenance: 'book-table' as const,
  titleAr: ar('معاملات الضرب لقابلية التصليد'),
  descriptionAr: ar(
    'القطر الأساسي بالإنش لنسب كربون من 0.05% إلى 0.90% عند أحجام حبيبات ASTM هي 6، 7، 8، ثم معاملات الضرب لعناصر Mn، Si، Ni، Cr من 0.05% إلى 1.00% مع Mo من 0.05% إلى 0.90%',
  ),
  /** row keys as numbers (wt%) */
  percent: TABLE6_3_PERCENT.map(Number),
  /** cells exactly as printed */
  printed: { baseDI, factors },
  /** numeric view of the same cells (null = empty cell) */
  baseDI: {
    6: toNumbers(baseDI[6]),
    7: toNumbers(baseDI[7]),
    8: toNumbers(baseDI[8]),
  } as Record<GrainSize, (number | null)[]>,
  factors: {
    Mn: toNumbers(factors.Mn),
    Si: toNumbers(factors.Si),
    Ni: toNumbers(factors.Ni),
    Cr: toNumbers(factors.Cr),
    Mo: toNumbers(factors.Mo),
  } as Record<Element, (number | null)[]>,
};
