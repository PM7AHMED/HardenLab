// Table 6.1 (book p.113): H values for some quenching media, transcribed from the rendered page.
import { ar } from '../../lib/arabicText';
import { bookRef } from '../types';

export interface QuenchMediumRow {
  /** severity of quench H; Infinity for the ideal quench */
  H: number;
  /** H as printed */
  printedH: string;
  medium: string;
  mediumAr: string;
  /** state of the medium as printed; null where the cell is empty (ideal quench) */
  state: string | null;
  stateAr: string | null;
}

export const table6_1 = {
  id: 'table6_1',
  table: '6.1',
  source: bookRef('table', 'Table 6.1', 113),
  provenance: 'book-table' as const,
  titleAr: ar('قيم شدة التبريد H لبعض أوساط الإخماد'),
  descriptionAr: ar('قيمة H لكل وسط إخماد مع حالة الوسط من حيث التحريك، من الهواء الساكن حتى الإخماد المثالي الذي تكون فيه H لا نهائية'),
  rows: [
    { H: 0.02, printedH: '0.02', medium: 'Air', mediumAr: 'هواء', state: 'Still', stateAr: 'ساكن' },
    { H: 0.04, printedH: '0.04', medium: 'Air', mediumAr: 'هواء', state: 'Agitated', stateAr: 'محرَّك' },
    { H: 0.2, printedH: '0.20', medium: 'Poor oil quench', mediumAr: 'إخماد زيتي ضعيف', state: 'No agitation', stateAr: 'دون تحريك' },
    { H: 0.35, printedH: '0.35', medium: 'Good oil quench', mediumAr: 'إخماد زيتي جيد', state: 'Moderate agitation', stateAr: 'تحريك معتدل' },
    { H: 0.5, printedH: '0.50', medium: 'Very good oil quench', mediumAr: 'إخماد زيتي جيد جدًا', state: 'Good agitation', stateAr: 'تحريك جيد' },
    { H: 0.7, printedH: '0.70', medium: 'Strong oil quench', mediumAr: 'إخماد زيتي قوي', state: 'Violent agitation', stateAr: 'تحريك عنيف' },
    { H: 1.0, printedH: '1.00', medium: 'Poor water quench', mediumAr: 'إخماد مائي ضعيف', state: 'No agitation', stateAr: 'دون تحريك' },
    { H: 1.5, printedH: '1.50', medium: 'Very good water quench', mediumAr: 'إخماد مائي جيد جدًا', state: 'Strong agitation', stateAr: 'تحريك قوي' },
    { H: 2.0, printedH: '2.00', medium: 'Brine quench', mediumAr: 'إخماد بالمحلول الملحي', state: 'No agitation', stateAr: 'دون تحريك' },
    { H: 5.0, printedH: '5.00', medium: 'Brine quench', mediumAr: 'إخماد بالمحلول الملحي', state: 'Violent agitation', stateAr: 'تحريك عنيف' },
    { H: Infinity, printedH: '∞', medium: 'Ideal quench', mediumAr: 'إخماد مثالي', state: null, stateAr: null },
  ] satisfies QuenchMediumRow[],
};
