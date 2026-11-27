<div dir="rtl" lang="ar">

# مختبر قابلية التصليد (HardenLab)

مختبر تفاعلي لطلبة هندسة المواد في مقرر المعاملات الحرارية، موضوعه قابلية تصليد الفولاذ. الواجهة عربية من اليمين إلى اليسار، والإنجليزية فيها للرموز والوحدات وأسماء الرتب فقط (مثل DI، Dc، H، HRC، in، mm، AISI 4145).

## ماذا يقدّم المختبر

| الصفحة | ما يفعله الطالب فيها |
|---|---|
| الرئيسية | يمرر المؤشر على قضيب جوميني فيرى الصلادة تتغير مع البعد عن الطرف المُخمَد |
| تجربة جوميني | يدخل قراءاته، فيرسم المختبر المنحنى ويجد موضع نصف المارتنسايت J50، ثم القطر الحرج المثالي DI، ثم القطر الحرج Dc لوسط إخماد يختاره |
| من جوميني إلى القطعة | ينقل منحنى جوميني إلى قضيب مستدير مُخمَد في الماء أو الزيت فيرى صلادة السطح حتى المركز وعمق التقسية |
| طريقة غروسمان | يحوّل بين DI مع Dc بقراءة مخطط غروسمان، مع نموذج حراري للمقارنة |
| من التركيب | يحسب DI من نسبة الكربون مع حجم الحبيبة ومعاملات الضرب للعناصر |
| العوامل | يرى أثر الكربون وحجم الحبيبة وعناصر السبائك |
| اختيار الفولاذ | يختار عائلات AISI التي يتقسّى بها مركز قطعة بقطر معين، مرتبة من الأرخص |
| المصادر والطريقة | كل جدول وشكل مستعمل مع صفحته وحالته، وسجل تدقيق الكتاب، والصيغ |
| التقرير | تقرير مختبر جاهز للطباعة على ورق A4 |

على الحاسوب (عرض 1024 بكسل فأكثر) يمكن تشغيل مشهدين ثلاثيي الأبعاد لتجربة جوميني ولمقطع القضيب. لا يُحمَّل كود المشهدين إلا عند تشغيلهما على متصفح يدعم WebGL، ولا يُحمَّلان على الهاتف أبدًا.

## المصادر: لا قيمة مخترعة

1. المصدر الأساسي هو كتاب المقرر: Rajan, Sharma, Sharma، *Heat Treatment: Principles and Techniques*، الفصل السادس، الصفحات المطبوعة من 108 إلى 122.
2. المصدر الثانوي هو المحاضرة 04، ويُستعمل فقط حين لا يعطي الكتاب قيمة.
3. بجانب كل قيمة معروضة شارة تبيّن مصدرها: جدول الكتاب، نص الكتاب، شكل الكتاب (مع عدم دقة القراءة)، المحاضرة، محسوب (مع الصيغة)، إدخال، أو توضيحي.
4. منحنيات الأشكال مقروءة من الرسوم المتجهة في ملف الكتاب (`tools/digitize`)، وكل خلاف بين الشكل والنص أو الجدول مسجل في `src/data/audit.ts` دون تعديل القيمة المطبوعة.
5. ملفات المصادر بصيغة PDF لا تُرفع إلى المستودع ولا تُضمَّن في التطبيق.

المراجعة العلمية الكاملة في [`docs/science-review.md`](docs/science-review.md): كل ثابت بقيمته ووحدته وصفحته وحالته، وكل صيغة مع مرجعها، وكل بند في سجل التدقيق، وكل عنصر توضيحي. يولَّد الملف من البيانات، ويفشل اختبار إذا لم يُحدَّث.

## التشغيل

يلزم Node.js بالإصدار 20 أو أحدث.

```bash
npm install
npm run dev         # خادم التطوير على http://localhost:5173
npm run typecheck   # فحص الأنواع
npm test            # الاختبارات
npm run build       # بناء نسخة النشر في dist
npm run preview     # معاينة نسخة النشر
```

إعادة توليد المراجعة العلمية بعد تعديل البيانات (PowerShell):

```powershell
$env:WRITE_SCIENCE_REVIEW=1; npx vitest run src/lib/scienceReview.test.ts
```

## العمل دون اتصال

التطبيق تطبيق ويب تقدمي (PWA): بعد الزيارة الأولى يعمل دون اتصال بالإنترنت. تُخزَّن الصفحات والخطوط مسبقًا، أما ملفات المشهدين ثلاثيي الأبعاد فلا تُخزَّن إلا عند أول استعمال لها. عند صدور نسخة جديدة يظهر تنبيه، ولا تُثبَّت النسخة إلا بموافقة المستخدم.

تجارب الطالب محفوظة في متصفحه فقط، ويمكن تصديرها إلى ملف ثم استيرادها.

## بنية المشروع

| المجلد | المحتوى |
|---|---|
| `src/data` | بيانات الكتاب والمحاضرة وسجل التدقيق |
| `src/lib` | كل الحسابات العلمية، بلغة TypeScript دون React، مع اختباراتها |
| `src/i18n` | كل نصوص الواجهة العربية ومساعد تنسيق الأعداد |
| `src/components`، `src/pages` | واجهة React |
| `src/scenes` | المشهدان ثلاثيا الأبعاد |
| `tools` | أداة قراءة الأشكال، فحص الفيض الأفقي، فحص النصوص المنقولة حرفيًا |
| `docs` | المراجعة العلمية وتقرير اتساق مخططات الكتاب |

</div>

---

## English summary

HardenLab is an Arabic, right-to-left web lab on steel hardenability for a heat-treatment course: Jominy end-quench analysis (J50 → DI → Dc), Jominy-to-bar hardness profiles (Fig 6.10), Grossmann's chart (Fig 6.6), DI from chemical composition (Table 6.3, Figs 6.11–6.12), steel selection (Table 6.2), a sources-and-method page, and a printable A4 lab report.

- **Sources:** every value comes from the course book (Rajan, Sharma & Sharma, Ch. 6, pp. 108–122) or, where the book is silent, lecture 04, and carries a provenance badge. Figure curves are digitized from the PDF's vector paths; book inconsistencies are recorded in `src/data/audit.ts`, never silently corrected. The full review is in `docs/science-review.md`, a generated file guarded by a test. Source PDFs are never committed or bundled.
- **Stack:** Vite, React, TypeScript, Tailwind CSS v4, Zustand, Vitest, Recharts; optional desktop-only 3D scenes with three.js / React Three Fiber, loaded on demand.
- **PWA:** works offline after the first visit; the 3D chunks are excluded from the precache and cached at runtime when first used; updates install only after the user accepts.
- **Commands:** `npm install`, `npm run dev`, `npm run typecheck`, `npm test`, `npm run build`.
- **Deploy:** static SPA (`dist/`), e.g. Vercel with the Vite preset; `vercel.json` adds the SPA rewrite.
