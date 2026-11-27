// Audit of the course book (Chapter 6). Printed values are NEVER changed in the data files;
// each entry keeps the printed value and records the expected value, the reason and the page.
// Every entry was checked on the rendered page. "measured" values come from the digitized figures.
import { ar } from '../lib/arabicText';
import { bookRef, type SourceRef } from './types';

export type AuditCategory =
  | 'table-pattern' // a printed cell breaks the regular pattern of its column
  | 'worked-example' // the book's own worked example is internally inconsistent
  | 'figure-vs-table' // a figure and a table (or the text) disagree beyond reading uncertainty
  | 'figure-drawing' // a drawn curve contradicts the text or physics
  | 'typography' // misprint that does not change a number
  | 'notation'; // symbol or label inconsistency

export interface AuditEntry {
  id: string;
  category: AuditCategory;
  /** 'major' can change a result the app displays; 'minor' cannot (formatting, labels, reading-level differences) */
  severity: 'major' | 'minor';
  /** the Table 6.3 cell concerned, so the engine can flag any result that uses it */
  cell?: { table: '6.3'; column: 'GS6' | 'GS7' | 'GS8' | 'Mn' | 'Si' | 'Ni' | 'Cr' | 'Mo'; row: string };
  /** 'confirmed' = follows from the printed numbers; 'probable' = an inference about the cause */
  status: 'confirmed' | 'probable';
  source: SourceRef;
  /** where on the page: table cell, example line or figure curve */
  location: string;
  printed: number | string;
  expected: number | string | null;
  /** Arabic display of a printed/expected text that is not a bare number or symbol (the English fields stay for code) */
  printedAr?: string;
  expectedAr?: string;
  /** value read from a digitized figure, when one supports the expected value */
  measured?: { value: number; from: string; uncertainty: number };
  reasonAr: string;
}

export const audit: readonly AuditEntry[] = [
  {
    id: 't63-gs6-c050',
    category: 'table-pattern',
    severity: 'major',
    cell: { table: '6.3', column: 'GS6', row: '0.50' },
    status: 'confirmed',
    source: bookRef('table', 'Table 6.3', 122),
    location: 'Table 6.3, carbon 0.50, grain size 6',
    printed: '0.2380',
    expected: 0.258,
    measured: { value: 0.266, from: 'fig6_11 GS6 at 0.50% C', uncertainty: 0.0025 },
    reasonAr: ar(
      'القيمة المطبوعة تساوي قيمة حجم الحبيبة 7 في الصف نفسه، وهي أصغر من قيمة الصف السابق 0.2440 فيهبط العمود ثم يقفز إلى 0.273؛ نسبة عمود الحجم 6 إلى عمود الحجم 7 تقارب 1.08 في بقية الصفوف، فالمتوقع نحو 0.258، والشكل 6.11 يعطي نحو 0.266',
    ),
  },
  {
    id: 't63-gs6-c085',
    category: 'table-pattern',
    severity: 'major',
    cell: { table: '6.3', column: 'GS6', row: '0.85' },
    status: 'confirmed',
    source: bookRef('table', 'Table 6.3', 122),
    location: 'Table 6.3, carbon 0.85, grain size 6',
    printed: '0.326',
    expected: 0.336,
    measured: { value: 0.34, from: 'fig6_11 GS6 at 0.85% C', uncertainty: 0.0025 },
    reasonAr: ar(
      'القيمة المطبوعة تكرار لقيمة الصف 0.80 فيتوقف العمود ثم يقفز بمقدار 0.020 إلى 0.346، بينما الزيادة المعتادة نحو 0.010 لكل خطوة؛ المتوقع منتصف الجارين أي نحو 0.336، والشكل 6.11 يعطي نحو 0.340',
    ),
  },
  {
    id: 't63-mn-055',
    category: 'table-pattern',
    severity: 'major',
    cell: { table: '6.3', column: 'Mn', row: '0.55' },
    status: 'confirmed',
    source: bookRef('table', 'Table 6.3', 122),
    location: 'Table 6.3, Mn 0.55%',
    printed: '2.883',
    expected: 2.833,
    measured: { value: 2.85, from: 'fig6_12 Mn at 0.55 wt%', uncertainty: 0.018 },
    reasonAr: ar(
      'عمود Mn يزيد بمقدار ثابت يقارب 0.1667 لكل 0.05% فيساوي المعامل تقريبًا 1 + 3.333 × Mn؛ القيمة المطبوعة تزيد 0.216 عن سابقتها ثم 0.117 فقط إلى التالية، فالمتوقع 2.833 على الأرجح بخطأ في رقم واحد',
    ),
  },
  {
    id: 't63-ni-090',
    category: 'table-pattern',
    severity: 'minor',
    cell: { table: '6.3', column: 'Ni', row: '0.90' },
    status: 'confirmed',
    source: bookRef('table', 'Table 6.3', 122),
    location: 'Table 6.3, Ni 0.90%',
    printed: '1.321',
    expected: 1.327,
    reasonAr: ar(
      'عمود Ni يزيد بنحو 0.018 لكل 0.05%، لكن القيمة المطبوعة تزيد 0.012 فقط عن سابقتها ثم تليها زيادة 0.024؛ المتوقع نحو 1.327، والفرق صغير لا يغيّر النتائج إلا قليلًا',
    ),
  },
  {
    id: 't63-cr-format',
    category: 'typography',
    severity: 'minor',
    status: 'confirmed',
    source: bookRef('table', 'Table 6.3', 122),
    location: 'Table 6.3, Cr 0.25% and 0.75%',
    printed: '1.54 ; 2.62',
    expected: '1.5400 ; 2.6200',
    reasonAr: ar('خليتان في عمود Cr طُبعتا بمنزلتين عشريتين بدل أربع، وقيمتاهما متسقتان مع نمط العمود؛ لا يتغير أي رقم'),
  },
  {
    id: 'ex8640-cr-factor',
    category: 'worked-example',
    severity: 'major',
    status: 'confirmed',
    source: bookRef('text', 'AISI 8640 example', 121),
    location: 'AISI 8640 example, maximum composition, factor list line for 0.60% Cr',
    printed: 1.255,
    expected: 2.296,
    reasonAr: ar(
      'قائمة المعاملات تطبع للكروم 0.60% القيمة 1.255 وهي قيمة Ni عند 0.70% المكتوبة فوقها، بينما يستعمل سطر الضرب القيمة 2.296 وهي قيمة الجدول 6.3 للكروم 0.60%',
    ),
  },
  {
    id: 'ex8640-base-max',
    category: 'worked-example',
    severity: 'major',
    status: 'confirmed',
    source: bookRef('text', 'AISI 8640 example', 121),
    location: 'AISI 8640 example, base DI for the maximum composition',
    printed: 0.1976,
    expected: 0.2044,
    reasonAr: ar(
      'القيمة المطبوعة هي قيمة الجدول عند 0.40% كربون مع حجم الحبيبة 8، في حين أن الحد الأعلى للكربون في هذا الفولاذ 0.43%؛ الاستيفاء في الجدول بين 0.1976 عند 0.40% إلى 0.2090 عند 0.45% يعطي 0.2044، ويصبح الناتج نحو 5.56 in بدل 5.40 in',
    ),
  },
  {
    id: 'ex8640-base-min',
    category: 'worked-example',
    severity: 'major',
    status: 'confirmed',
    source: bookRef('text', 'AISI 8640 example', 121),
    location: 'AISI 8640 example, base DI for the minimum composition (0.38% C)',
    printed: 0.1974,
    expected: 0.1922,
    reasonAr: ar(
      'القيمة المطبوعة لكربون 0.38% أكبر تقريبًا من قيمة الجدول عند 0.40%؛ الاستيفاء بين 0.1842 عند 0.35% إلى 0.1976 عند 0.40% يعطي 0.1922، ويصبح الناتج نحو 2.38 in بدل 2.44 in',
    ),
  },
  {
    id: 'ex8640-product-max',
    category: 'worked-example',
    severity: 'major',
    status: 'confirmed',
    source: bookRef('text', 'AISI 8640 example', 121),
    location: 'AISI 8640 example, product line for the maximum composition',
    printed: 5.4,
    expected: 5.38,
    reasonAr: ar('حاصل ضرب الأعداد المطبوعة نفسها في سطر الضرب يساوي 5.375 أي 5.38 in عند التقريب، لا 5.40 in'),
  },
  {
    id: 'ex118-cr-factor',
    category: 'figure-vs-table',
    severity: 'major',
    status: 'confirmed',
    source: bookRef('text', 'Example, Section 6.3.3', 118),
    location: 'p.118 example, Cr 1% factor "from Figure 6.12"',
    printed: 3.17,
    expected: 3.16,
    measured: { value: 2.99, from: 'fig6_12 Cr at 1.00 wt%', uncertainty: 0.018 },
    reasonAr: ar(
      'يقول المثال إن معامل Cr عند 1% يساوي 3.17 من الشكل 6.12، بينما يعطي الجدول 6.3 القيمة 3.16، أما خط Cr المرسوم في الشكل فيعطي نحو 2.99 فقط؛ أي أن القيمة المذكورة لا تُقرأ من الشكل كما طُبع',
    ),
  },
  {
    id: 'ex118-ni-factor',
    category: 'figure-vs-table',
    severity: 'major',
    status: 'confirmed',
    source: bookRef('text', 'Example, Section 6.3.3', 118),
    location: 'p.118 example, Ni 2% factor "from Figure 6.12"',
    printed: 1.77,
    expected: null,
    measured: { value: 1.84, from: 'fig6_12 Ni at 2.00 wt%', uncertainty: 0.018 },
    reasonAr: ar(
      'يأخذ المثال معامل Ni عند 2% من الشكل 6.12 بقيمة 1.77، والجدول 6.3 لا يعطي قيمًا للنيكل فوق 1.00%؛ منحنى Ni المرسوم يعطي نحو 1.84 عند 2%، فلا توجد قيمة جدولية تؤكد الرقم المطبوع. يربط التطبيق الشكل بالجدول عند 1.00% فيضرب قراءة الشكل في 1.364 ثم يقسمها على قراءته عند 1.00% أي نحو 1.41، فيعطي نحو 1.78 قريبًا من الرقم المطبوع',
    ),
  },
  {
    id: 'ex118-di-app',
    category: 'worked-example',
    severity: 'major',
    status: 'confirmed',
    source: bookRef('text', 'Example, Section 6.3.3', 118),
    location: 'p.118 example, DI recomputed with the app sources',
    printed: 3.7,
    expected: 3.71,
    reasonAr: ar(
      'يحسب التطبيق المثال بالقيم 0.2200 من الجدول 6.3 للقاعدة، ثم 3.000 للمنغنيز، ثم 3.160 للكروم من الجدول، ثم نحو 1.779 للنيكل من الشكل 6.12 المربوط بالجدول، فيكون الناتج نحو 3.71 in؛ أما الكتاب فيستعمل 3.17 للكروم مع 1.77 للنيكل فيطبع 3.70 in، والفرق أقل من 1%؛ ولو أُخذ للنيكل الرقم المطبوع 1.77 مع قيمة الجدول 3.16 للكروم لكان الناتج نحو 3.69 in',
    ),
  },
  {
    id: 'fig612-cr-vs-table',
    category: 'figure-vs-table',
    severity: 'major',
    status: 'confirmed',
    source: bookRef('figure', 'Figure 6.12', 117),
    location: 'Figure 6.12 Cr line against Table 6.3 Cr column, 0.85-1.00%',
    printed: 'Table 6.3: 2.8360 ; 2.9440 ; 3.0520 ; 3.1600',
    expected: null,
    printedAr: ar('الجدول 6.3: 2.8360، 2.9440، 3.0520، 3.1600'),
    measured: { value: 2.99, from: 'fig6_12 Cr at 1.00 wt% (2.69, 2.79, 2.89, 2.99 at 0.85-1.00)', uncertainty: 0.018 },
    reasonAr: ar(
      'خط Cr في الشكل 6.12 مستقيم ميله نحو 1.98 لكل 1%، بينما يزيد عمود Cr في الجدول 6.3 بمقدار 2.16 لكل 1%؛ يتجاوز الفرق 5% بين 0.85% إلى 1.00% ويبلغ أقصاه 5.4% عند 1.00%، وهو أكبر خلاف بين الشكل مع الجدول',
    ),
  },
  {
    id: 'fig66-hinf-line',
    category: 'figure-drawing',
    severity: 'major',
    status: 'confirmed',
    source: bookRef('figure', 'Figure 6.6', 113),
    location: 'Figure 6.6, H = ∞ line below Dc = 1.5 in',
    printed: 'DI = Dc for H = ∞ (text under the figure)',
    expected: 'DI / Dc = 1',
    printedAr: ar('النص تحت الشكل: DI = Dc عند H = ∞'),
    measured: { value: 0.948, from: 'fig6_6 H = ∞: DI at Dc = 1.0 in (DI/Dc = 0.95; 0.88 at Dc = 0.5 in)', uncertainty: 0.058 },
    reasonAr: ar(
      'يقول النص إن القطرين متساويان عند H لا نهائية، لكن الخط المرسوم لا يمر بنقطة الأصل بل يبدأ عند Dc = 0.09 in، كما أن المسافة بين 0 إلى 1.0 على محور Dc أقصر بنحو 9% من بقية الفترات؛ لذلك لا تقل نسبة DI إلى Dc عن 0.97 إلا فوق 1.5 in',
    ),
  },
  {
    id: 'fig610a-centre-dip',
    category: 'figure-drawing',
    severity: 'major',
    status: 'confirmed',
    source: bookRef('figure', 'Figure 6.10(a)', 116),
    location: 'Figure 6.10(a), centre curve between J = 1 and J = 1.4',
    printed: 'D = 0.487 in at J = 1, 0.456 in at J = 1.2',
    expected: 'non-decreasing bar diameter',
    printedAr: ar('D = 0.487 in عند J = 1، ثم D = 0.456 in عند J = 1.2'),
    expectedAr: 'قطر لا ينقص مع ازدياد الموضع',
    measured: { value: 0.031, from: 'fig6_10a centre: largest drop of D with increasing J (in)', uncertainty: 0.015 },
    reasonAr: ar(
      'منحنى المركز في الماء ينخفض قليلًا في بدايته قبل أن يرتفع، أي أن قطرين مختلفين يقابلان موضع جوميني نفسه؛ القضيب الأكبر يبرد مركزه أبطأ فلا ينبغي أن ينقص القطر مع زيادة الموضع، والانخفاض نحو 0.03 in وهو أكبر من سُمك خط الرسم. في منحنيي ثلاثة أرباع نصف القطر مع منتصف نصف القطر انخفاض أصغر يبلغ 0.004 in تقريبًا. يستعمل التطبيق الغلاف الرتيب لكل منحنى: تُحذف النقطة التي تناقضها نقطة لاحقة فيبقى الفرع الأبطأ تبريدًا، فلكل قطر جواب واحد',
    ),
  },
  {
    id: 'fig68-construction',
    category: 'figure-vs-table',
    severity: 'minor',
    status: 'confirmed',
    source: bookRef('figure', 'Figure 6.8', 114),
    location: 'Figure 6.8, dashed construction line for 5/32 in',
    printed: 'DI = 1.4 in at 5/32 in (J = 2.5)',
    expected: 'J = 2.5',
    printedAr: ar('DI = 1.4 in عند 5/32 in، أي J = 2.5'),
    measured: { value: 1.49, from: 'fig6_8 curve at J = 2.5 (dashed line drawn at J = 2.36, DI = 1.45)', uncertainty: 0.059 },
    reasonAr: ar(
      'الخط المتقطع في الشكل مرسوم عند نحو 2.4 من وحدات 1/16 in بدل 2.5، والمنحنى نفسه يعطي نحو 1.49 in عند 2.5 مقابل 1.4 in في النص؛ الفرق ضمن دقة القراءة تقريبًا',
    ),
  },
  {
    id: 't62-cr-typo',
    category: 'typography',
    severity: 'minor',
    status: 'confirmed',
    source: bookRef('table', 'Table 6.2', 115),
    location: 'Table 6.2, row 51 XX, alloy content',
    printed: '0.8–1.l%Cr',
    expected: '0.8–1.1% Cr',
    reasonAr: ar('طُبع الحرف l مكان الرقم 1 في محتوى الكروم للعائلة 51XX'),
  },
  {
    id: 'notation-base-dc',
    category: 'notation',
    severity: 'minor',
    status: 'confirmed',
    source: bookRef('figure', 'Figure 6.11', 117),
    location: 'Figure 6.11 y-axis label and the formula on p.118',
    printed: 'Dc, in ; DI = Dc (base diameter) × FMn × FCr × FNi',
    expected: 'base DI (ideal critical diameter of the base composition)',
    printedAr: ar('عنوان المحور Dc بوحدة in، ثم المعادلة DI = Dc × FMn × FCr × FNi مع وصف Dc بأنه القطر الأساسي'),
    expectedAr: 'القطر الأساسي المثالي لتركيب الأساس، لا القطر الحرج في وسط حقيقي',
    reasonAr: ar(
      'المحور الرأسي للشكل 6.11 معنون Dc كما يكتب الكتاب القطر الأساسي بالرمز Dc في معادلة الصفحة 118، مع أن عنوان الشكل مع النص يصفانه بالقطر الأساسي الذي يُضرب في المعاملات لينتج القطر الحرج المثالي؛ المقصود قطر أساسي مثالي لا القطر الحرج في وسط حقيقي',
    ),
  },
  {
    id: 'fig69a-6165-carbon',
    category: 'figure-vs-table',
    severity: 'major',
    status: 'probable',
    source: bookRef('figure', 'Figure 6.9(a)', 115),
    location: 'Figure 6.9(a), curve label 6165 against the caption "0.45% carbon steels"',
    printed: '6165 ; 0.45% C (caption)',
    expected: null,
    printedAr: ar('اسم المنحنى 6165، وعنوان الشكل يصف المنحنيات كلها بأنها لفولاذ كربونه 0.45%'),
    reasonAr: ar(
      'في ترقيم AISI يدل الرقمان الأخيران على نسبة الكربون، فالاسم 6165 يعني نحو 0.65% C بينما يقول عنوان الشكل إن كل المنحنيات لفولاذ كربونه 0.45%، وبقية الأسماء 1045 ثم 5145 ثم 4145 توافق العنوان؛ يُبقي التطبيق نسبة العنوان 0.45% لأن الكتاب لا يعطي غيرها، ولو كان الكربون 0.65% لارتفعت صلادة نصف المارتنسايت المستعملة لهذا المنحنى فاقترب موضعها J50 من الطرف المُخمَد',
    ),
  },
  {
    id: 'fig69-mm-labels',
    category: 'notation',
    severity: 'minor',
    status: 'probable',
    source: bookRef('figure', 'Figure 6.9', 115),
    location: 'Figures 6.9(a), 6.9(b) and 6.7(b), x-axis labels in mm',
    printed: '0, 6, 12, 18, 25, 31, 37, 43, 50',
    expected: '0, 6.35, 12.7, 19.05, 25.4, 31.75, 38.1, 44.45, 50.8',
    reasonAr: ar(
      'العلامات متساوية التباعد لكن أرقامها بالمليمتر غير متساوية الفروق، وهي تطابق تقريب n × 6.25 إلى الأدنى، أي تحويل ربع الإنش باعتبار الإنش 25 mm؛ التحويل الدقيق لربع الإنش هو 6.35 mm، فالفرق يبلغ نحو 0.8 mm عند نهاية المحور. لذلك يعاير التطبيق كل علامة على أنها ربع إنش تمامًا أي k/4 in تساوي 4k من وحدات 1/16 in، ويُبقي الأرقام المطبوعة للعرض فقط؛ الشكل 6.7(b) لم يُرقمن'
    ),
  },
];
