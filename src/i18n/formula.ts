/**
 * Arabic wording for every formula of the engine catalogue (src/lib/formulas.ts).
 * The record is keyed by FormulaId, so a new catalogue entry without a wording fails the
 * typecheck; src/i18n/formula.test.ts also proves every formula string the engine can emit
 * is recognised here. The popover shows the Arabic sentence, then the symbolic formula (LTR).
 */
import { ar } from '../lib/arabicText';
import type { FormulaId } from '../lib/formulas';

const NUM = '(-?[\\d.]+|Infinity)';
/** "Infinity" from the Fig 6.6 family is shown as ∞ */
const n = (s: string) => (s === 'Infinity' ? '∞' : s);
/** "a and b and c" -> items joined by an Arabic word: "صف a وصف b" */
const list = (s: string, word: string, suffix = '') =>
  s
    .split(' and ')
    .map((x, i) => `${i ? 'و' : ''}${word} ${n(x.trim())}${suffix}`)
    .join(' ');

interface Wording {
  re: RegExp;
  ar: (m: RegExpMatchArray) => string;
}

export const FORMULA_AR: { readonly [K in FormulaId]: Wording } = {
  h50LectureRows: {
    re: /^linear interpolation in C between lecture table rows$/,
    ar: () => 'استكمال خطي في نسبة الكربون بين صفّين متجاورين من جدول المحاضرة',
  },
  h50BetweenSources: {
    re: new RegExp(`^linear between ${NUM} HRC at ${NUM}% C \\(lecture 04\\) and ${NUM} HRC at ${NUM}% C \\(book\\)$`),
    ar: (m) => ar(`استكمال خطي بين ${m[1]} HRC عند كربون ${m[2]}% من المحاضرة، ثم ${m[3]} HRC عند كربون ${m[4]}% من الكتاب`),
  },
  j50Crossing: {
    re: new RegExp(`^J50 = first crossing of ${NUM} HRC, linear between neighbouring readings$`),
    ar: (m) => ar(`الموضع J50 هو أول موضع تهبط عنده الصلادة إلى ${m[1]} HRC، باستكمال خطي بين قراءتين متجاورتين`),
  },
  j50Precision: {
    re: /^J50 ± u, u = half the gap between the two readings around the crossing; DI and Dc ranges read at J50 - u and J50 \+ u$/,
    ar: () => ar('دقة الموضع J50 نصف المسافة بين القراءتين اللتين يقع بينهما، ويُقرأ مدى DI ثم مدى Dc عند طرفي هذا المجال من الأشكال نفسها'),
  },
  coolingRateLog: {
    re: /^linear interpolation in log10\(rate\) between neighbouring labels of the top scale$/,
    ar: () => ar('استكمال خطي في لوغاريتم معدل التبريد بين علامتين متجاورتين من المقياس العلوي للشكل 6.10'),
  },
  notEvaluatedForBound: {
    re: /^not evaluated for a bound$/,
    ar: () => 'لم تُحسب المقارنة لأن القيمة حدٌّ فقط وليست قيمة محددة',
  },
  baseDIRows: {
    re: /^linear interpolation in C between Table 6\.3 rows (.+) \(grain size (\d+)\)$/,
    ar: (m) => ar(`استكمال خطي في نسبة الكربون بين ${list(m[1]!, 'صف', '%')} من الجدول 6.3، عند حجم الحبيبات ${m[2]}`),
  },
  baseDIColumns: {
    re: new RegExp(`^linear interpolation in C, then in grain-size number between columns (\\d+) and (\\d+): base = B\\d+ \\+ ${NUM} x \\(B\\d+ - B\\d+\\)$`),
    ar: (m) => ar(`استكمال خطي في نسبة الكربون، ثم في رقم حجم الحبيبات بين العمود ${m[1]} والعمود ${m[2]} من الجدول 6.3 بنسبة ${m[3]} من المسافة بينهما`),
  },
  baseDIFigure: {
    re: /^linear interpolation in grain-size number between the Figure 6\.11 curves (.+)$/,
    ar: (m) => ar(`استكمال خطي في رقم حجم الحبيبات بين ${list(m[1]!, 'منحنى الحجم')} في الشكل 6.11`),
  },
  factorBelowTable: {
    re: new RegExp(`^linear between F\\(0\\) = 1 \\(Figure 6\\.12\\) and F\\(${NUM}\\) = ${NUM} \\(Table 6\\.3\\)$`),
    ar: (m) => ar(`استكمال خطي بين المعامل 1 عند تركيز صفري في الشكل 6.12، ثم المعامل ${m[2]} عند تركيز ${m[1]}% في الجدول 6.3`),
  },
  factorTableRows: {
    re: /^linear interpolation between Table 6\.3 rows (.+) \(([A-Za-z]+)\)$/,
    ar: (m) => ar(`استكمال خطي لمعامل العنصر ${m[2]} بين ${list(m[1]!, 'صف', '%')} من الجدول 6.3`),
  },
  factorFigureScaled: {
    re: new RegExp(`^F\\(x\\) = F_table\\(${NUM}\\) x F_fig\\(x\\) / F_fig\\(${NUM}\\) = ${NUM} x ${NUM} / ${NUM}$`),
    ar: (m) =>
      ar(`قيمة الشكل 6.12 عند هذا التركيز مضروبة في نسبة قيمة الجدول 6.3 إلى قيمة الشكل عند آخر صف في الجدول، أي عند ${m[1]}% بالوزن`),
  },
  idealDiameterProduct: {
    re: /^DI = base x (.+)$/,
    ar: (m) =>
      m[1] === '1'
        ? ar('القطر المثالي DI يساوي القيمة الأساسية، إذ لا توجد معاملات عناصر سبائكية')
        : ar(`القطر المثالي DI هو القيمة الأساسية مضروبة في معاملات العناصر: ${m[1]!.split(' x ').map((f) => f.replace(/^F_/, '')).join('، ')}`),
  },
  halfMartensiteOnCurve: {
    re: new RegExp(`^HRC\\(x50\\) = ${NUM} HRC ; linear between drawn points$`),
    ar: (m) => ar(`موضع نصف المارتنسايت هو الموضع الذي تبلغ عنده صلادة المنحنى ${m[1]} HRC، باستكمال خطي بين نقطتين مرسومتين`),
  },
  grossmannModel: {
    re: /^DI = Dc x sqrt\(Fo_half\(H x Dc\) \/ Fo_half\(inf\)\); infinite cylinder/,
    ar: () =>
      ar('نموذج توصيل حراري في أسطوانة طويلة: يُحسب DI من Dc بجذر نسبة زمن وصول المركز إلى منتصف المدى الحراري عند شدة التبريد H إلى زمنه عند شدة لانهائية، بسلسلة من 40 حدًّا'),
  },
  biotNumber: {
    re: /^Bi = H x D ; H in 1\/in \(H = h\/2k\), D = bar diameter in in$/,
    ar: () => ar('عدد بيو هو حاصل ضرب شدة التبريد H في قطر القضيب D، وشدة التبريد هنا بوحدة 1/in أي معامل انتقال الحرارة مقسومًا على ضعف الموصلية الحرارية'),
  },
  halfTemperature: {
    re: /^theta = \(T - Tq\) \/ \(T0 - Tq\) ; the centre is cooled when theta_centre\(Bi, Fo\) = 1\/2/,
    ar: () =>
      ar('معيار نصف المدى الحراري: يُعدّ المركز قد برد حين يقطع نصف المسافة بين حرارة البدء وحرارة الحوض، ويُقارن زمن ذلك في الوسط الحقيقي بزمنه في الإخماد المثالي فيُستخرج DI من Dc'),
  },
  fig66LogH: {
    re: /^interpolation in log10 H between the Figure 6\.6 curves H = (.+)$/,
    ar: (m) => ar(`استكمال في لوغاريتم شدة التبريد بين ${list(m[1]!.replace(/ and H = /g, ' and '), 'منحنى H =')} في الشكل 6.6`),
  },
  fig66Inverse: {
    re: /^DI solved \(bisection\) so that Dc\(DI, H\) interpolated in log10 H equals the given Dc$/,
    ar: () => ar('يُحل DI عدديًا بالتنصيف حتى تساوي قيمة Dc المستكملة في لوغاريتم H القيمة المعطاة، فيعود الحساب العكسي إلى القيمة نفسها'),
  },
  barVerdict: {
    re: /^through-hardened when HRC\(centre\) >= HRC\(50% M\); hardened depth = R - r50, r50 where the profile falls to HRC\(50% M\)$/,
    ar: () => 'يُعدّ القضيب مقسّى حتى المركز إذا بلغت صلادة المركز صلادة نصف المارتنسايت؛ وعمق التقسية هو نصف القطر مطروحًا منه نصف قطر الحلقة التي تهبط عندها الصلادة إلى ذلك المستوى',
  },
  throughHardenedLimit: {
    re: /^D\* = diameter where HRC\(centre, D\) = HRC\(50% M\); centre from Fig 6\.10, bisection in D$/,
    ar: () => ar('القطر الحدّي هو القطر الذي تساوي عنده صلادة المركز صلادة نصف المارتنسايت، ويُقرأ موضع المركز من الشكل 6.10 ثم يُحل القطر بالتنصيف'),
  },
  barEquivalent: {
    re: /^hardness = Jominy curve at the equivalent position \(linear between readings\)$/,
    ar: () => 'تُقرأ الصلادة من منحنى جوميني عند الموضع المكافئ، باستكمال خطي بين قراءتين متجاورتين',
  },
  barProfile: {
    re: /^profile between the four chart radii: monotone cubic \(Fritsch-Carlson\) in r, zero slope at the axis$/,
    ar: () => 'يُرسم توزيع الصلادة بين أنصاف الأقطار الأربعة في المخطط بمنحنى تكعيبي رتيب، ميله صفر عند المحور',
  },
  selectSteels: {
    re: /^Dc = Fig 6\.6\(DI_avg, H\); keep Dc >= required diameter; sort by relative cost$/,
    ar: () =>
      ar('يُقرأ Dc من الشكل 6.6 بمتوسط DI مع شدة التبريد H، ثم تبقى الأنواع التي يبلغ فيها Dc القطر المطلوب، مرتبة حسب الكلفة النسبية'),
  },
  bandCheck: {
    re: new RegExp(`^inside when lower\\(x\\) <= HRC <= upper\\(x\\), limits linear between drawn points; within ${NUM} HRC of a limit: on the edge$`),
    ar: (m) =>
      ar(`تقع القراءة داخل النطاق إذا كانت بين الحد الأدنى والحد الأعلى عند موضعها، والحدّان باستكمال خطي بين نقطتين مرسومتين؛ وإذا بعدت عن أحد الحدين أقل من ${m[1]} HRC فهي على الحافة`),
  },
  sceneCoolingFront: {
    re: /^schematic: front speed proportional to the cooling rate at 700 °C on the Figure 6\.10 top scale \(log-linear between labels; the first label rate before it\); t = 1 at the last label$/,
    ar: () =>
      ar('توقيت تخطيطي: سرعة جبهة التبريد تتناسب مع معدل التبريد عند 700 °C في المقياس العلوي للشكل 6.10، باستكمال لوغاريتمي بين علامتين، وبمعدل أول علامة قبلها؛ ويبلغ الزمن الواحد عند آخر علامة'),
  },
  sceneBarColour: {
    re: /^bar colour = hardness ramp at HRC\(x\), HRC linear between neighbouring readings; no colour outside the readings$/,
    ar: () => 'يُلوَّن القضيب بتدرّج الصلادة عند كل موضع، والصلادة باستكمال خطي بين قراءتين متجاورتين؛ ولا لون حيث لا توجد قراءة',
  },
  unitConversion: {
    re: /^mm = in × 25\.4 ; J \(1\/16 in\) = in × 16$/,
    ar: () => ar('التحويل: كل 1 in يساوي 25.4 mm، وكل جزء من 16 من البوصة موضع جوميني واحد'),
  },
};

/** id of the catalogue formula a string was built from, or null */
export function formulaIdOf(formula: string): FormulaId | null {
  for (const id of Object.keys(FORMULA_AR) as FormulaId[]) if (FORMULA_AR[id].re.test(formula)) return id;
  return null;
}

/** Arabic sentence for a formula, or null when the string is not from the catalogue. */
export function formulaAr(formula: string): string | null {
  for (const id of Object.keys(FORMULA_AR) as FormulaId[]) {
    const m = formula.match(FORMULA_AR[id].re);
    if (m) return FORMULA_AR[id].ar(m);
  }
  return null;
}
