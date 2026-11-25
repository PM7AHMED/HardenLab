/**
 * Steel selection (book Table 6.2, p.115, with Figure 6.6): AISI families whose average DI gives a
 * critical diameter Dc at least equal to the required bar diameter for a quench of severity H.
 */
import { table6_2 } from '../data/book/table6_2';
import { dcFromDI, type GrossmannResult } from './grossmann';
import { fmt, info, nullResult, warn, type EngineWarning, type Result } from './result';

export interface SteelOption {
  aisi: string;
  printedAisi: string;
  alloyContentAr: string;
  averageDI: number;
  /** carbon content (wt%) the average DI refers to (0.45 unless the table states otherwise) */
  carbonBasis: number;
  relativeCost: number;
  dc: GrossmannResult;
  /** 'meets': Dc >= diameter; 'fails': Dc < diameter; 'undetermined': outside Fig 6.6 without a deciding bound */
  verdict: 'meets' | 'fails' | 'undetermined';
}

export interface SelectionResult extends Result<SteelOption[]> {
  /** every family of Table 6.2 with its verdict, in table order */
  evaluated: SteelOption[];
}

export function selectSteels(diameterIn: number, H: number): SelectionResult {
  if (!(diameterIn > 0)) return { ...nullResult('', [warn('INVALID_INPUT', 'قطر القضيب المطلوب غير صالح')]), evaluated: [] };
  const evaluated: SteelOption[] = table6_2.rows.map((r) => {
    const dc = dcFromDI(r.averageDI, H);
    let verdict: SteelOption['verdict'] = 'undetermined';
    if (dc.value != null) verdict = dc.value >= diameterIn ? 'meets' : 'fails';
    else if (dc.bound?.lower !== undefined && dc.bound.lower >= diameterIn) verdict = 'meets';
    else if (dc.bound?.upper !== undefined && dc.bound.upper < diameterIn) verdict = 'fails';
    return {
      aisi: r.aisi,
      printedAisi: r.printedAisi,
      alloyContentAr: r.alloyContentAr,
      averageDI: r.averageDI,
      carbonBasis: r.carbonBasis,
      relativeCost: r.relativeCost,
      dc,
      verdict,
    };
  });
  if (evaluated.every((o) => o.dc.value == null && !o.dc.bound) && evaluated[0])
    return { ...nullResult('', evaluated[0].dc.warnings), evaluated };
  const meets = evaluated.filter((o) => o.verdict === 'meets').sort((a, b) => a.relativeCost - b.relativeCost || a.averageDI - b.averageDI);
  const warnings: EngineWarning[] = [
    info('BY_DEFINITION', `القطر الحرج المثالي في الجدول 6.2 متوسط لكل عائلة لفولاذ كربونه ${fmt(table6_2.defaultCarbonBasis, 2)}%، عدا العائلتين 43XX عند 0.4% C مع 92XX عند 0.55% C`, {
      source: table6_2.source,
    }),
  ];
  const undetermined = evaluated.filter((o) => o.verdict === 'undetermined');
  if (undetermined.length > 0)
    warnings.push(
      warn('NOT_DETERMINED', `تعذر الحكم على ${undetermined.map((o) => o.aisi).join('، ')} لأن قيمة DI خارج ما رُسم في الشكل 6.6 عند هذه القيمة من H`),
    );
  return {
    value: meets,
    unit: '',
    provenance: [
      { badge: 'book-table', source: table6_2.source },
      { badge: 'computed', formula: 'Dc = Fig 6.6(DI_avg, H); keep Dc >= required diameter; sort by relative cost' },
    ],
    warnings,
    evaluated,
  };
}
