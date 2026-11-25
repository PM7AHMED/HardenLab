/**
 * Every UI string of the app (CLAUDE.md). Strings with Latin tokens or numbers go through ar(),
 * which wraps them in LTR isolates. Data strings (titles, facts) stay in src/data.
 */
import { ar } from '../lib/arabicText';
import type { Provenance } from '../data/types';

export const t = {
  app: {
    name: 'مختبر قابلية التصليد',
    tagline: 'مختبر مقرر المعاملات الحرارية',
    skip: 'تخطَّ إلى المحتوى',
  },

  pages: {
    home: { title: 'الرئيسية', short: 'الرئيسية' },
    jominy: { title: 'تجربة جوميني', short: 'جوميني' },
    bar: { title: 'من جوميني إلى القطعة', short: 'إلى القطعة' },
    grossmann: { title: 'طريقة غروسمان', short: 'غروسمان' },
    composition: { title: 'من التركيب', short: 'التركيب' },
    factors: { title: 'العوامل', short: 'العوامل' },
    select: { title: 'اختيار الفولاذ', short: 'الاختيار' },
    sources: { title: 'المصادر والطريقة', short: 'المصادر' },
    report: { title: 'التقرير', short: 'التقرير' },
  },

  nav: {
    main: 'التنقل الرئيسي',
    more: 'المزيد',
    moreTitle: 'صفحات أخرى',
    close: 'إغلاق',
  },

  theme: {
    label: 'المظهر',
    light: 'فاتح',
    dark: 'داكن',
    system: 'النظام',
    systemHint: 'يتبع إعداد الجهاز',
  },

  placeholder: {
    lead: 'هذه الصفحة قيد البناء وتُكمَل في مرحلة لاحقة',
    back: 'العودة إلى الرئيسية',
  },

  pwa: {
    needRefresh: 'يتوفر إصدار جديد من التطبيق',
    offlineReady: 'التطبيق جاهز للعمل دون اتصال',
    update: 'تحديث',
    dismiss: 'إغلاق',
  },

  home: {
    question: 'هل تتقسّى قطعتي؟',
    lead: 'اختر ما لديك من معطيات، ويقودك المختبر خطوة بخطوة إلى الجواب مع مصدر كل قيمة',
    entries: {
      jominy: { title: 'عندي قراءات جوميني', body: 'أدخل قراءات الصلادة على طول القضيب لتجد موضع نصف المارتنسايت ثم القطر المثالي' },
      composition: { title: 'عندي تركيب الفولاذ', body: 'من نسبة الكربون وحجم الحبيبات وعناصر السبائك إلى القطر الحرج المثالي' },
      diameter: { title: 'عندي قطر ووسط تبريد', body: 'من قطر القطعة وشدة التبريد إلى القطر المثالي المطلوب من الفولاذ' },
    },
    start: 'ابدأ',
    hardenabilityTitle: 'الصلادة غير قابلية التصليد',
  },

  hero: {
    title: 'قضيب جوميني بعد الإخماد من طرفه',
    caption: ar('يُلوَّن القضيب حسب منحنى الكتاب في الشكل 6.9(a)؛ اسحب المؤشر على القضيب أو استعمل المنزلق'),
    curvePicker: 'منحنى الكتاب',
    bookCurve: 'منحنى من الكتاب للقراءة فقط',
    slider: 'الموضع على القضيب',
    position: 'الموضع',
    hardness: 'الصلادة',
    coolingRate: ar('معدل التبريد عند 700 °C'),
    halfMartensite: 'مستوى نصف المارتنسايت',
    halfMartensiteAt: 'يبلغه المنحنى عند',
    beyondDrawn: 'أبعد من الجزء المرسوم',
    outOfCurve: 'خارج الجزء المرسوم من المنحنى',
    outOfScale: ar('خارج المقياس العلوي للشكل 6.10'),
    notDrawn: 'لا يغطيه الشكل',
    quenchedEnd: 'الطرف المسقى',
    water: 'ماء',
    hrcAxis: ar('HRC'),
    distanceAxis: 'البعد عن الطرف المسقى',
    lowConfidence: ar('قراءة أقل دقة فوق J = 20'),
    above: 'أعلى من',
    below: 'أقل من',
    farther: 'أبعد من',
    closer: 'أقرب من',
    jAxis: ar('J (1/16 in)'),
    dragHint: 'اسحب لتغيير الموضع',
  },

  ramp: {
    legend: 'سلّم الصلادة',
    halfMartensite: 'نصف مارتنسايت',
  },

  provenance: {
    label: 'مصدر القيمة',
    source: 'المصدر',
    pages: 'الصفحة',
    pageShort: 'ص',
    formula: 'الصيغة',
    uncertainty: 'عدم دقة القراءة',
    uncertaintyX: 'أفقيًا',
    uncertaintyY: 'رأسيًا',
    note: 'ملاحظة',
    close: 'إغلاق',
  },

  sources: {
    lead: 'تحمل كل قيمة معروضة شارة واحدة تبيّن من أين جاءت؛ اضغط الشارة لترى المصدر والصفحة',
    legend: 'معاني الشارات',
  },

  store: {
    importBookCurve: 'منحنيات الكتاب للقراءة فقط ولا تُستورد كبيانات طالب',
    importBadFile: 'الملف ليس ملف تجارب من هذا التطبيق',
    importBadItem: 'تجربة غير صالحة في الملف',
    untitled: 'تجربة بلا اسم',
  },
} as const;

/** Badge name (pill) and meaning (popover), one per Provenance value of CLAUDE.md. */
export const provenanceAr: Record<Provenance, { label: string; meaning: string }> = {
  'book-table': { label: 'جدول الكتاب', meaning: 'قيمة مطبوعة في الكتاب، في خلية جدول أو رقم مذكور في النص' },
  'book-figure': { label: 'شكل الكتاب', meaning: 'قيمة مقروءة من شكل في الكتاب، وتُعرض دائمًا مع عدم دقة القراءة' },
  lecture: { label: 'المحاضرة', meaning: ar('قيمة من المحاضرة 04، مصدر ثانوي يُستعمل حين لا يعطي الكتاب قيمة') },
  computed: { label: 'محسوب', meaning: 'قيمة يحسبها المختبر من قيم أخرى، وتُعرض معها الصيغة المستعملة' },
  input: { label: 'إدخال', meaning: 'قيمة يضبطها المستخدم بنفسه، مثل موضع المؤشر؛ ليست من المصادر' },
  illustrative: { label: 'توضيحي', meaning: 'مثال تعليمي بلا قيمة في المصادر، لا يُقدَّم على أنه بيانات' },
};
