// Lecture 04 "Hardenability" (secondary source). Used only where the book gives no value.
// Pages are the numbers printed in the slide footer ("Page N"); PDF page = N + 1.
import { ar } from '../../lib/arabicText';
import { bookRef, lectureRef } from '../types';

/**
 * p.7: hardness of a 50% martensite structure against carbon content.
 * The lecture labels this table "Selected ASTM A255 Values". The book gives only one point
 * (Rc 54 at 0.8% C, p.114), so this table is the value source for 0.20-0.60% C.
 */
export const halfMartensiteHardness = {
  id: 'lecture04-half-martensite',
  source: lectureRef('table', 'Hardness for 50% Martensite (Selected ASTM A255 Values)', 7),
  provenance: 'lecture' as const,
  titleAr: ar('صلادة البنية ذات نصف المارتنسايت بدلالة نسبة الكربون'),
  descriptionAr: ar('جدول في المحاضرة 04 تصفه بأنه قيم مختارة من المواصفة ASTM A255، يعطي صلادة روكويل C للبنية التي نصفها مارتنسايت عند نسب كربون من 0.20% إلى 0.60%'),
  labelInLecture: 'Selected ASTM A255 Values',
  rows: [
    { carbon: 0.2, hrc: 32 },
    { carbon: 0.3, hrc: 37 },
    { carbon: 0.4, hrc: 43 },
    { carbon: 0.5, hrc: 47 },
    { carbon: 0.6, hrc: 51 },
  ],
} as const;

/**
 * p.4: cooling rate against Jominy distance. Kept only for comparison with the book's
 * cooling-rate scale (top axis of Fig 6.10, see fig6_10aCoolingRateScale); never used in place of it.
 */
export const jominyCoolingRates = {
  id: 'lecture04-cooling-rates',
  source: lectureRef('table', 'Jominy Distance vs Cooling Rate', 4),
  provenance: 'lecture' as const,
  comparisonOnly: true,
  titleAr: ar('معدل التبريد بدلالة مسافة جوميني كما في المحاضرة'),
  descriptionAr: ar('جدول المحاضرة لمعدل التبريد بوحدة °C/s عند كل مسافة من الطرف المسقى؛ يُعرض للمقارنة فقط مع مقياس الكتاب أعلى الشكل 6.10'),
  /** distance in sixteenths of an inch as printed (n/16), cooling rate in °C/s */
  rows: [
    { sixteenths: 1, rateCPerS: 315 },
    { sixteenths: 2, rateCPerS: 110 },
    { sixteenths: 3, rateCPerS: 50 },
    { sixteenths: 4, rateCPerS: 36 },
    { sixteenths: 5, rateCPerS: 28 },
    { sixteenths: 6, rateCPerS: 22 },
    { sixteenths: 7, rateCPerS: 17 },
    { sixteenths: 8, rateCPerS: 15 },
    { sixteenths: 10, rateCPerS: 10 },
    { sixteenths: 12, rateCPerS: 8 },
    { sixteenths: 16, rateCPerS: 5 },
    { sixteenths: 20, rateCPerS: 3 },
    { sixteenths: 24, rateCPerS: 2.8 },
    { sixteenths: 28, rateCPerS: 2.5 },
    { sixteenths: 32, rateCPerS: 2.2 },
  ],
} as const;

/**
 * Jominy procedure: the lecture (p.3) and the book (p.114) state different times on the fixture.
 * Both are recorded; the book is the primary source.
 */
export const jominyQuenchTime = {
  id: 'jominy-quench-time',
  titleAr: ar('مدة بقاء العينة على حامل الإخماد في اختبار جوميني'),
  descriptionAr: ar('تذكر المحاضرة 10 دقائق على الحامل بينما يذكر الكتاب نحو 20 دقيقة من الإخماد؛ المعتمد هو الكتاب لأنه المصدر الأساسي'),
  lecture: { minutes: 10, source: lectureRef('text', 'Determination of Hardenability: Jominy End Quench Test', 3), provenance: 'lecture' as const },
  book: { minutes: 20, approximate: true, source: bookRef('text', 'Section 6.3.2', 114), provenance: 'book-text' as const },
  /** the lecture also states readings every 1/16 in; the book adds 1/32 in near the quenched end */
  lectureReadingIntervalIn: 1 / 16,
} as const;

/**
 * The lecture's worked example on p.7 uses a curve the slide itself labels illustrative ('Illustrative Jominy
 * curve'): 0.40% C, 43 HRC for 50% martensite, J50 = 5/16 in. These readings retrace that teaching example
 * so a student can see the five steps work; they are not measured readings and carry the 'illustrative' badge.
 * Positions in sixteenths of an inch (J), HRC.
 */
export const lectureIllustrativeExample = {
  id: 'lecture04-illustrative-example',
  source: lectureRef('figure', 'Jominy Hardness Curve', 7),
  provenance: 'illustrative' as const,
  titleAr: ar('مثال المحاضرة (توضيحي)'),
  descriptionAr: ar('قراءات توضيحية تعيد مثال المحاضرة في الصفحة 7: كربون 0.40% مع منحنى تصفه المحاضرة نفسها بأنه توضيحي، فيكون J50 عند 5/16 in؛ ليست قراءات مقيسة ولا قيمًا من مصدر'),
  carbonWt: 0.4,
  readings: [
    { J: 1, hrc: 59 },
    { J: 2, hrc: 54 },
    { J: 3, hrc: 50 },
    { J: 4, hrc: 46 },
    { J: 6, hrc: 40 },
    { J: 8, hrc: 35 },
  ],
} as const;

/** Other lecture statements recorded for context (lecture only; the book does not give them). */
export const lectureNotes = [
  {
    id: 'astm-a255',
    source: lectureRef('text', 'Determination of Hardenability: Jominy End Quench Test', 3),
    provenance: 'lecture' as const,
    textAr: ar('تذكر المحاضرة أن اختبار جوميني محدد في المواصفة ASTM A255، وأنه طُوّر على يد جوميني مع بوجهولد'),
  },
  {
    id: 'illustrative-curve-p7',
    source: lectureRef('figure', 'Jominy Hardness Curve', 7),
    provenance: 'illustrative' as const,
    textAr: ar('منحنى جوميني ومخطط غروسمان في الصفحة 7 من المحاضرة توضيحيان، والمحاضرة نفسها تصف المنحنى بأنه توضيحي؛ لذلك لا تُستخرج منهما أي قيم'),
  },
] as const;

/**
 * Lecture p.10-11 "Factors Affecting Hardenability": statements on alloying elements the book gives no number for.
 * Shown on the factors page with the 'lecture' badge; the app computes nothing from them beyond the book's range.
 */
export const lectureAlloyingNotes = {
  manganeseRoute: {
    id: 'lecture04-mn-route',
    source: lectureRef('text', 'Factors Affecting Hardenability: Alloying Elements', 10),
    provenance: 'lecture' as const,
    fromWt: 0.6,
    toWt: 1.4,
    textAr: ar('تذكر المحاضرة أن أرخص طريقة لرفع قابلية التصليد في الفولاذ الكربوني هي زيادة المنغنيز من 0.60% إلى 1.40% بالوزن، فتتحسن قابلية التصليد كثيرًا'),
  },
  chromiumMolybdenum: {
    id: 'lecture04-cr-mo',
    source: lectureRef('text', 'Factors Affecting Hardenability: Alloying Elements', 10),
    provenance: 'lecture' as const,
    textAr: ar('تذكر المحاضرة أن الكروم مع الموليبدنوم فعالان جدًا، وأنهما من أرخص الإضافات لكل وحدة زيادة في قابلية التصليد'),
  },
  boronLevel: {
    id: 'lecture04-boron',
    source: lectureRef('text', 'Factors Affecting Hardenability: Alloying Elements', 10),
    provenance: 'lecture' as const,
    wt: 0.0005,
    textAr: ar('تذكر المحاضرة أن البورون قد يرفع قابلية التصليد بفاعلية عند تراكيز تبلغ 0.0005% فقط'),
  },
  cobalt: {
    id: 'lecture04-cobalt',
    source: lectureRef('text', 'Alloying Elements: Special Considerations', 11),
    provenance: 'lecture' as const,
    textAr: ar('تذكر المحاضرة أن الكوبالت يميل عمومًا إلى خفض قابلية التصليد، وهذا يوافق الكتاب'),
  },
} as const;
