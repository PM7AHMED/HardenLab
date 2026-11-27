// Short facts from Chapter 6 of the course book, paraphrased in Arabic (never quoted) with printed pages.
// Facts and worked examples paraphrased from the book's text carry the 'book-text' badge ('book-table' is only for table cells).
import { ar } from '../../lib/arabicText';
import { bookRef, type SourceRef } from '../types';

export interface FactValue {
  value: number;
  unit: string;
  /** what the value is, in English symbols/words for code use */
  what: string;
}

export interface BookFact {
  id: string;
  source: SourceRef;
  provenance: 'book-text';
  textAr: string;
  /** printed numbers the fact states; empty when the book gives the fact only in words */
  values: readonly FactValue[];
  /** true when the book gives no numeric factor or value for the effect */
  qualitativeOnly?: boolean;
}

const fact = (id: string, page: number, section: string, textAr: string, values: FactValue[] = [], qualitativeOnly = false): BookFact => ({
  id,
  source: bookRef('text', section, page),
  provenance: 'book-text',
  textAr: ar(textAr),
  values,
  ...(qualitativeOnly ? { qualitativeOnly } : {}),
});

export const bookFacts: readonly BookFact[] = [
  fact('hardenability-vs-hardness', 108, 'Introduction / Figure 6.2',
    'قابلية التصليد هي استعداد الفولاذ للتصلّد عند الإخماد، وتُقاس بعمق الصلادة وتوزيعها عبر المقطع لا بأعلى صلادة يبلغها؛ فقد يبلغ فولاذ صلادة قصوى أعلى من فولاذ آخر وهو أقل منه قابلية للتصليد'),
  fact('grossmann-bars-experiment', 111, 'Section 6.3.1 / Figure 6.5',
    'في طريقة غروسمان تُخمد قضبان فولاذية مختلفة الأقطار في ظروف متماثلة، ويكون طول كل قضيب خمسة أضعاف قطره على الأقل حتى لا يؤثر الطرفان؛ القضبان الصغيرة تتقسّى عبر مقطعها كله، وإذا بلغ الكربون 0.6% أو أكثر تكون الصلادة نحو Rc 65 في المقطع كله؛ ومع ازدياد القطر يبطؤ التبريد في المركز فيظهر قلب لين فيه بيرلايت. يعرض الشكل 6.5 قضبانًا أقطارها 1/2 in ثم 3/4 in ثم 1 in ثم 1.5 in، وفي مركز أكبرها بيرلايت ناعم فقط',
    [
      { value: 5, unit: '-', what: 'minimum bar length / diameter' },
      { value: 0.6, unit: 'wt%', what: 'carbon above which about Rc 65 is reached throughout' },
      { value: 65, unit: 'HRC', what: 'hardness throughout, C >= 0.6%' },
      { value: 0.5, unit: 'in', what: 'bar diameter, Figure 6.5' },
      { value: 0.75, unit: 'in', what: 'bar diameter, Figure 6.5' },
      { value: 1, unit: 'in', what: 'bar diameter, Figure 6.5' },
      { value: 1.5, unit: 'in', what: 'bar diameter, Figure 6.5' },
    ]),
  fact('half-martensite-zone', 111, 'Section 6.3.1',
    'الجزء من المقطع الذي يزيد فيه المارتنسايت على النصف يُعدّ مقسّى، وما يقل فيه عن النصف يُعدّ غير مقسّى، ويُسمّى في القضيب المستدير القلب غير المقسّى؛ ويسهل تمييز حدّ نصف المارتنسايت بالحفر الكيميائي، فعنده تتغير الصلادة بأسرع ما يكون، وقيمتها في مثال الكتاب نحو Rc 54',
    [{ value: 54, unit: 'HRC', what: '50% martensite hardness in the Figure 6.5 example' }]),
  fact('critical-diameter-definition', 111, 'Section 6.3.1',
    'القطر الحرج هو قطر القضيب الذي يكون في مركزه بعد الإخماد نصف مارتنسايت مع نصف بيرلايت، وهو في مثال الشكل 6.5 القضيب ذو القطر 1 in؛ أما القضبان الأكبر منه فلا تتقسّى حتى مراكزها. يعتمد القطر الحرج على تركيب الفولاذ مع وسط الإخماد، وهو مقياس لقابلية التصليد يرفعه كثيرًا إضافة عناصر السبائك',
    [{ value: 1, unit: 'in', what: 'critical diameter in the Figure 6.5 example' }]),
  fact('ideal-quench-definition', 112, 'Section 6.3.1',
    'وضع غروسمان وسطًا مثاليًا للمقارنة يسحب الحرارة من سطح الفولاذ بالسرعة التي تصل بها من داخله، فتبقى حرارة السطح في كل لحظة مساوية لحرارة الوسط، وهذا أسرع تبريد ممكن وشدته H = ∞؛ لا يوجد هذا الوسط عمليًا، لكن القطر الحرج فيه هو القطر الحرج المثالي DI الذي يُقارَن به أي وسط آخر'),
  fact('vapour-blanket', 112, 'Section 6.3.1',
    'في الأوساط الحقيقية يجري انتقال الحرارة من المركز إلى السطح بمعدل محدود، وعند غمر الفولاذ الساخن في سائل تتكوّن على سطحه طبقة بخار تبطئ انتقال الحرارة؛ يزيلها التحريك فيرتفع معدل التبريد، وترتيب الأوساط تصاعديًا في شدة التبريد هو الزيت ثم الماء ثم المحلول الملحي، أما الهواء فأبطأ من أي سائل'),
  fact('severity-H-definition', 112, 'Section 6.3.1',
    'تُعرَّف شدة التبريد H بأنها نسبة معامل انتقال الحرارة بين الفولاذ ووسط الإخماد إلى الموصلية الحرارية للفولاذ، وأسرع تبريد ممكن يوافق قيمة لا نهائية لها'),
  fact('brine-composition', 112, 'Section 6.3.1',
    'المحلول الملحي المستعمل في الإخماد يحوي نحو 12% من كلوريد الصوديوم، وتؤدي انفجارات صغيرة قرب طبقة البخار إلى تحريك عنيف عند سطح الفولاذ',
    [{ value: 12, unit: '%', what: 'NaCl in brine (about; the book does not say by weight)' }]),
  fact('ideal-quench-DI-equals-Dc', 113, 'Figure 6.6',
    'في الإخماد المثالي يساوي القطر الحرج المثالي القطر الحرج نفسه، أما في أي وسط حقيقي فيكون القطر الحرج المثالي أكبر منه'),
  fact('example-fig6_6', 113, 'Section 6.3.1',
    'مثال الكتاب: قضيب قطره الحرج 1 in يُخمد في محلول ملحي محرَّك بعنف (H = 5) فيكون قطره الحرج المثالي نحو 1.2 in بالقراءة من الشكل 6.6',
    [{ value: 1, unit: 'in', what: 'Dc' }, { value: 5, unit: '-', what: 'H' }, { value: 1.2, unit: 'in', what: 'DI' }]),
  fact('jominy-setup', 114, 'Section 6.3.2 / Figure 6.7(a)',
    'عينة جوميني قضيب قطره 1 in وطوله 4 in يُسخَّن إلى درجة الأوستنة ثم يوضع في حامل؛ يخرج الماء من فتحة قطرها 1/2 in تبعد 1/2 in عن الطرف السفلي، ارتفاع النافورة الحرة 2.5 in، حرارة الماء نحو 24 °C',
    [
      { value: 1, unit: 'in', what: 'bar diameter' },
      { value: 4, unit: 'in', what: 'bar length' },
      { value: 0.5, unit: 'in', what: 'orifice diameter' },
      { value: 0.5, unit: 'in', what: 'orifice to bar end' },
      { value: 2.5, unit: 'in', what: 'free jet height' },
      { value: 24, unit: '°C', what: 'water temperature (about)' },
    ]),
  fact('jominy-procedure', 114, 'Section 6.3.2',
    'يستمر الإخماد من الطرف نحو 20 دقيقة حتى يقترب القضيب من حرارة الغرفة؛ بعدها يُجلخ سطحان مستويان متقابلان بعمق 0.02 in، بين أحدهما والآخر 180° حول محور القضيب، ثم تُقاس الصلادة كل 1/16 in على طول القضيب مع تقليص الخطوة إلى 1/32 in قرب الطرف المُخمَد لأن الصلادة تتغير هناك بسرعة',
    [
      { value: 20, unit: 'min', what: 'end-quench duration (about)' },
      { value: 0.02, unit: 'in', what: 'depth of the two ground flats' },
      { value: 180, unit: '°', what: 'angle between the two ground flats' },
      { value: 1 / 16, unit: 'in', what: 'hardness reading interval' },
      { value: 1 / 32, unit: 'in', what: 'reading interval near the quenched end' },
    ]),
  fact('rc54-half-martensite-0.8C', 114, 'Section 6.3.2',
    'صلادة البنية التي نصفها مارتنسايت في فولاذ كربونه 0.8% تبلغ Rc 54 حسب الكتاب',
    [{ value: 54, unit: 'HRC', what: '50% martensite hardness at 0.8% C' }, { value: 0.8, unit: 'wt%', what: 'carbon' }]),
  fact('jominy-distance-J50', 114, 'Section 6.3.2',
    'تُقاس مسافة جوميني من الطرف المُخمَد بوحدات 1/16 in؛ فإذا بلغت الصلادة Rc 50 على بعد 5/16 in كُتب ذلك J50 = 5 اختصارًا',
    [{ value: 5, unit: '1/16 in', what: 'J50 example' }]),
  fact('example-fig6_8', 114, 'Section 6.3.2',
    'مثال الكتاب: إذا تكوّن نصف المارتنسايت في فولاذ كربونه 0.8% على بعد 5/32 in من الطرف في إخماد مثالي فإن القطر الحرج المثالي نحو 1.4 in بالقراءة من الشكل 6.8',
    [{ value: 5 / 32, unit: 'in', what: 'distance of 50% martensite' }, { value: 1.4, unit: 'in', what: 'DI' }]),
  fact('hardenability-band', 115, 'Figure 6.9(b)',
    'منحنى جوميني يخص صبّة واحدة من الفولاذ؛ ولأن التركيب الكيميائي يُحدَّد بمدى مسموح، تقع منحنيات كل الصبّات داخل نطاق قابلية تصليد تعتمده جمعية مهندسي السيارات'),
  fact('S-P-factors-unity', 118, 'Section 6.3.3',
    'الكبريت مع الفوسفور شوائب قليلة التركيز يمكن إهمال أثرها غالبًا، ومعامل الضرب لكل منهما يساوي واحدًا',
    [{ value: 1, unit: '-', what: 'multiplying factor of S' }, { value: 1, unit: '-', what: 'multiplying factor of P' }]),
  fact('cobalt-lowers-hardenability', 119, 'Section 6.4.3',
    'كل عناصر السبائك الشائعة تزيح أنف منحنى التحول إلى اليمين فترفع قابلية التصليد إلا الكوبالت، فهو يساعد على تنوّي البيرلايت ونموه فيصعب تصليد الفولاذ الحاوي عليه؛ لا يعطي الكتاب معامل ضرب له',
    [], true),
  fact('grain-size-effect', 119, 'Section 6.4.1',
    'الفولاذ ناعم الحبيبات أقل قابلية للتصليد لكثرة حدود الحبيبات التي تنوّي البيرلايت؛ ولا يُنصح بتكبير الحبيبات لرفع قابلية التصليد لأنه يضعف المتانة ويزيد قابلية التشقق عند الإخماد'),
  fact('eutectoid-base-0.28', 119, 'Section 6.4.2',
    'القطر الأساسي لفولاذ يوتكتويدي عند حجم حبيبات ASTM رقم 8 لا يتجاوز 0.28 in، لذلك لا يكفي الإخماد العادي لتصليده',
    [{ value: 0.28, unit: 'in', what: 'base diameter, eutectoid steel, ASTM 8' }]),
  fact('hardenability-falls-above-0.8C', 119, 'Section 6.4.2',
    'تنخفض قابلية التصليد عندما يزيد الكربون على 0.8% لأن الأوستنة تتم في منطقة الطورين فيبقى جزء من السمنتايت دون ذوبان، والكربيدات غير الذائبة تحد من قابلية التصليد',
    [{ value: 0.8, unit: 'wt%', what: 'carbon above which hardenability falls' }]),
  fact('undissolved-carbide', 120, 'Section 6.4.3',
    'لكي تؤثر عناصر السبائك يجب أن تذوب في الأوستنايت؛ فالعنصر المكوّن للكربيد الذي لا يذوب فيه لا يرفع قابلية التصليد، وأقصى ما يفعله أن يعيق نمو الحبيبات، فتنخفض قابلية التصليد عندئذٍ',
    [], true),
  fact('carbide-dissolution', 120, 'Section 6.4.3',
    'كربيد الفاناديوم يذوب في الأوستنايت عند نحو 1050 °C، أما كربيد النيوبيوم فعند نحو 1150 °C، وهي درجات عالية مقارنة بباقي الكربيدات',
    [{ value: 1050, unit: '°C', what: 'VC dissolution (about)' }, { value: 1150, unit: '°C', what: 'NbC dissolution (about)' }]),
  fact('vanadium-effect', 120, 'Section 6.4.3 / Figure 6.14',
    'كربيد الفاناديوم لا يذوب في الأوستنايت إلا عند حرارة عالية، فيبقى الفولاذ الحاوي عليه ناعم الحبيبات؛ ويبيّن الشكل 6.14 أن الفولاذ الكربوني الأخشن حبيبات أعلى قابلية للتصليد من فولاذ الفاناديوم عند التسخين إلى حرارة متقاربة؛ لا يعطي الكتاب معامل ضرب له',
    [], true),
  fact('grain-size-900C', 121, 'Section 6.4.3 / Figure 6.14',
    'عند التسخين إلى 900 °C ثم الإخماد يكون حجم حبيبات الأوستنايت 3 إلى 4 في الفولاذ الكربوني، بينما يبلغ 7 إلى 8 في فولاذ الفاناديوم',
    [{ value: 900, unit: '°C', what: 'austenitizing temperature' }]),
  fact('boron-effect', 121, 'Section 6.4.3',
    'للبورون بتراكيز ضئيلة جدًا بين 0.001% إلى 0.003% أثر بارز في رفع قابلية التصليد، إذ ينعزل عند حدود حبيبات الأوستنايت فيعيق تنوّي الفرايت الأولي؛ لا يعطي الكتاب معامل ضرب له',
    [{ value: 0.001, unit: 'wt%', what: 'boron, lower bound' }, { value: 0.003, unit: 'wt%', what: 'boron, upper bound' }], true),
];

/* ------------------------------------------------------------------ */
/* Worked examples, exactly as printed (inconsistencies go to audit.ts) */
/* ------------------------------------------------------------------ */

export interface PrintedFactor {
  element: 'Mn' | 'Si' | 'Ni' | 'Cr' | 'Mo';
  wt: number;
  /** factor as printed in the example's list */
  printed: number;
}

/** Example on p.118: grain size ASTM 8, 0.5% C, 0.6% Mn, 1% Cr, 2% Ni; factors read from Figs 6.11 and 6.12. */
export const exampleP118 = {
  id: 'example-p118',
  source: bookRef('text', 'Section 6.3.3', 118),
  provenance: 'book-text' as const,
  descriptionAr: ar('مثال الكتاب لحساب القطر الحرج المثالي من التركيب الكيميائي بقراءة الشكلين 6.11 مع 6.12'),
  grainSize: 8,
  composition: { C: 0.5, Mn: 0.6, Cr: 1.0, Ni: 2.0 },
  printedBaseDI: 0.22,
  printedFactors: [
    { element: 'Mn', wt: 0.6, printed: 3.0 },
    { element: 'Cr', wt: 1.0, printed: 3.17 },
    { element: 'Ni', wt: 2.0, printed: 1.77 },
  ] satisfies PrintedFactor[],
  printedDI: 3.7,
};

/** AISI 8640 example on p.121-122: maximum and minimum compositions, factors from Table 6.3. */
export const exampleAisi8640 = {
  id: 'example-aisi-8640',
  source: bookRef('text', 'Section 6.4.3', 121),
  provenance: 'book-text' as const,
  descriptionAr: ar('مثال الكتاب للفولاذ AISI 8640: حساب القطر الحرج المثالي عند الحدود العليا ثم الدنيا للتركيب لبيان اتساع مدى قابلية التصليد لرتبة واحدة'),
  grainSize: 8,
  limits: {
    C: [0.38, 0.43],
    Mn: [0.75, 1.0],
    Si: [0.2, 0.35],
    Ni: [0.4, 0.7],
    Cr: [0.4, 0.6],
    Mo: [0.15, 0.25],
  } as Record<'C' | 'Mn' | 'Si' | 'Ni' | 'Cr' | 'Mo', readonly [number, number]>,
  maximum: {
    /** the text attributes this base value to "0.4% carbon steel and ASTM grain size No. 8" */
    printedBaseDI: 0.1976,
    printedBaseCarbonText: 0.4,
    printedFactors: [
      { element: 'Mn', wt: 1.0, printed: 4.333 },
      { element: 'Si', wt: 0.35, printed: 1.245 },
      { element: 'Ni', wt: 0.7, printed: 1.255 },
      { element: 'Cr', wt: 0.6, printed: 1.255 },
      { element: 'Mo', wt: 0.25, printed: 1.75 },
    ] satisfies PrintedFactor[],
    /** the factors actually multiplied in the printed product line */
    printedProduct: [0.1976, 4.333, 1.245, 1.255, 2.296, 1.75],
    printedDI: 5.4,
  },
  minimum: {
    printedBaseDI: 0.1974,
    printedBaseCarbonText: 0.38,
    printedFactors: [
      { element: 'Mn', wt: 0.75, printed: 3.5 },
      { element: 'Si', wt: 0.2, printed: 1.14 },
      { element: 'Ni', wt: 0.4, printed: 1.146 },
      { element: 'Cr', wt: 0.4, printed: 1.864 },
      { element: 'Mo', wt: 0.15, printed: 1.45 },
    ] satisfies PrintedFactor[],
    printedProduct: [0.1974, 3.5, 1.14, 1.146, 1.864, 1.45],
    printedDI: 2.44,
  },
};
