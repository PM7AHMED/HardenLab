// Table 6.2 (book p.115): brief description of some AISI steels, transcribed from the rendered page.
import { ar } from '../../lib/arabicText';
import { bookRef } from '../types';

export interface AisiFamilyRow {
  /** AISI family as printed, e.g. '43 XX' */
  printedAisi: string;
  /** normalized key, e.g. '43XX' */
  aisi: string;
  /** average alloy content exactly as printed (typos kept; see audit) */
  printedAlloyContent: string;
  alloyContentAr: string;
  /** average hardenability, ideal critical diameter DI in inches */
  averageDI: number;
  printedDI: string;
  /** carbon content (wt%) the DI refers to: 0.45 by the column heading unless the cell states otherwise */
  carbonBasis: number;
  /** approximate cost relative to carbon steel */
  relativeCost: number;
  printedCost: string;
}

export const table6_2 = {
  id: 'table6_2',
  table: '6.2',
  source: bookRef('table', 'Table 6.2', 115),
  provenance: 'book-table' as const,
  titleAr: ar('وصف موجز لبعض فولاذات AISI'),
  descriptionAr: ar(
    'لكل عائلة من فولاذات AISI يذكر الجدول متوسط محتوى السبائك، متوسط قابلية التصليد مقيسة بالقطر الحرج المثالي بالإنش لفولاذ كربونه 0.45%، التكلفة التقريبية نسبةً إلى الفولاذ الكربوني',
  ),
  /** the column heading: DI is given for 0.45% C steel */
  defaultCarbonBasis: 0.45,
  rows: [
    { printedAisi: '10 XX', aisi: '10XX', printedAlloyContent: 'None', alloyContentAr: 'لا يوجد', averageDI: 1.1, printedDI: '1.1', carbonBasis: 0.45, relativeCost: 1, printedCost: '1' },
    { printedAisi: '13 XX', aisi: '13XX', printedAlloyContent: '1.8–2.0% Mn', alloyContentAr: ar('1.8–2.0% Mn'), averageDI: 3.3, printedDI: '3.3', carbonBasis: 0.45, relativeCost: 1.2, printedCost: '1.2' },
    { printedAisi: '41 XX', aisi: '41XX', printedAlloyContent: '0.5–1.0% Cr, 0.2–0.3% Mo', alloyContentAr: ar('0.5–1.0% Cr، 0.2–0.3% Mo'), averageDI: 6.3, printedDI: '6.3', carbonBasis: 0.45, relativeCost: 1.3, printedCost: '1.3' },
    { printedAisi: '43 XX', aisi: '43XX', printedAlloyContent: '0.5–0.8% Cr, 1.8% Ni, 0.3% Mo', alloyContentAr: ar('0.5–0.8% Cr، 1.8% Ni، 0.3% Mo'), averageDI: 7.5, printedDI: '7.5 (0.4% C)', carbonBasis: 0.4, relativeCost: 1.6, printedCost: '1.6' },
    { printedAisi: '51 XX', aisi: '51XX', printedAlloyContent: '0.8–1.l%Cr', alloyContentAr: ar('0.8–1.1% Cr'), averageDI: 3.3, printedDI: '3.3', carbonBasis: 0.45, relativeCost: 1.2, printedCost: '1.2' },
    { printedAisi: '61 XX', aisi: '61XX', printedAlloyContent: '0.8–1.0% Cr, 0.1–0.2% V', alloyContentAr: ar('0.8–1.0% Cr، 0.1–0.2% V'), averageDI: 3.7, printedDI: '3.7', carbonBasis: 0.45, relativeCost: 1.4, printedCost: '1.4' },
    { printedAisi: '86 XX', aisi: '86XX', printedAlloyContent: '0.6% Ni, 0.5–0.7% Cr, 0.2% Mo', alloyContentAr: ar('0.6% Ni، 0.5–0.7% Cr، 0.2% Mo'), averageDI: 4.0, printedDI: '4.0', carbonBasis: 0.45, relativeCost: 1.4, printedCost: '1.4' },
    { printedAisi: '87 XX', aisi: '87XX', printedAlloyContent: '0.6% Ni, 0.3% Cr, 0.3% Mo', alloyContentAr: ar('0.6% Ni، 0.3% Cr، 0.3% Mo'), averageDI: 4.4, printedDI: '4.4', carbonBasis: 0.45, relativeCost: 1.4, printedCost: '1.4' },
    { printedAisi: '92 XX', aisi: '92XX', printedAlloyContent: '1.4–2.0% Si, 0.6–0.9% Mn, 0.0–0.7% Cr', alloyContentAr: ar('1.4–2.0% Si، 0.6–0.9% Mn، 0.0–0.7% Cr'), averageDI: 2.7, printedDI: '2.7 (0.55% C)', carbonBasis: 0.55, relativeCost: 1.3, printedCost: '1.3' },
  ] satisfies AisiFamilyRow[],
  notesAr: [
    ar('قيمة القطر الحرج المثالي للعائلة 43XX معطاة لفولاذ كربونه 0.4%، أما العائلة 92XX فلفولاذ كربونه 0.55%، في حين تخص بقية القيم فولاذًا كربونه 0.45%'),
    ar('حاشية الجدول: تحتوي كل هذه الفولاذات ما لم يُذكر خلاف ذلك على أقل من 1.0% Mn، أقل من 0.05% P، أقل من 0.05% S، أقل من 0.35% Si، إضافة إلى بقايا من عناصر أخرى'),
  ],
};
