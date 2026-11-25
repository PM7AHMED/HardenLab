import json, sys

F = json.load(open(sys.argv[1], encoding='utf-8'))
OUT = sys.argv[2]

META = {
    'fig6_6': dict(
        title='العلاقة بين القطر الحرج المثالي DI والقطر الحرج Dc لقيم مختلفة من شدة التبريد H',
        desc='مخطط غروسمان الرئيسي: لكل وسط تبريد ذي قيمة H يُقرأ القطر الحرج Dc المقابل لقطر حرج مثالي DI، وفي التبريد المثالي يتساوى القطران',
        params={'Hinf': 'Infinity', 'H5.0': '5', 'H2.0': '2', 'H1.0': '1', 'H0.5': '0.5', 'H0.2': '0.2', 'H0.1': '0.1'}),
    'fig6_8': dict(
        title='العلاقة بين مسافة جوميني J والقطر الحرج المثالي DI في وسط تبريد مثالي',
        desc='منحنى رئيسي يحوّل بُعد نقطة نصف المارتنسايت عن الطرف المسقى في عينة جوميني إلى قطر حرج مثالي، محسوبًا لوسط تبريد مثالي',
        params={'Hinf': 'Infinity'}),
    'fig6_9a': dict(
        title='منحنيات جوميني لأربعة أنواع من الفولاذ نسبة الكربون فيها 0.45%',
        desc='الصلادة بمقياس روكويل C مقابل البعد عن الطرف المسقى بالمليمتر للفولاذات AISI 1045، 5145، 6165، 4145؛ يبيّن الشكل أثر عناصر السبائك في إبطاء هبوط الصلادة',
        params={'1045': '"AISI 1045"', '5145': '"AISI 5145"', '6165': '"AISI 6165"', '4145': '"AISI 4145"'}),
    'fig6_9b': dict(
        title='نطاق قابلية التصليد للفولاذ AISI 4145H',
        desc='الحدّان الأعلى والأدنى لنطاق قابلية التصليد؛ تقع منحنيات جوميني لكل صبّات هذه الرتبة بين الحدّين',
        params={'upper': '"upper"', 'lower': '"lower"'}),
    'fig6_10a': dict(
        title='قطر القضيب مقابل موضع جوميني المكافئ للقضبان المستديرة المسقاة في الماء',
        desc='لكل موضع داخل قضيب مستدير مسقى في ماء محرَّك تحريكًا خفيفًا (السطح، ثلاثة أرباع نصف القطر، منتصف نصف القطر، المركز) يعطي الشكل موضع جوميني الذي يبرد بالمعدل نفسه، ويحمل المحور العلوي معدل التبريد عند 700 °C',
        params={'surface': '"surface"', 'r34': '"3/4 R"', 'r12': '"1/2 R"', 'centre': '"centre"'}),
    'fig6_10b': dict(
        title='قطر القضيب مقابل موضع جوميني المكافئ للقضبان المستديرة المسقاة في الزيت',
        desc='الشكل نفسه للتبريد في زيت محرَّك تحريكًا خفيفًا: لكل موضع داخل القضيب يُقرأ موضع جوميني المكافئ، ويحمل المحور العلوي معدل التبريد عند 700 °C',
        params={'surface': '"surface"', 'r34': '"3/4 R"', 'r12': '"1/2 R"', 'centre': '"centre"'}),
    'fig6_11': dict(
        title='القطر الأساسي بدلالة نسبة الكربون وحجم الحبيبة',
        desc='قابلية التصليد الأساسية (قطر حرج مثالي لفولاذ كربوني نقي) بدلالة نسبة الكربون لأحجام حبيبات ASTM من 4 إلى 8؛ المحور الرأسي معنون Dc في الكتاب مع أن النص يسميه القطر الأساسي',
        params={'GS4': '4', 'GS5': '5', 'GS6': '6', 'GS7': '7', 'GS8': '8'}),
    'fig6_12': dict(
        title='معاملات الضرب لعناصر السبائك بدلالة النسبة الوزنية',
        desc='معامل الضرب F لكل من Mn، Cr، Mo، Si، Ni على كامل المدى المرسوم؛ يُضرب القطر الأساسي في معاملات العناصر للحصول على القطر الحرج المثالي',
        params={'Mn': '"Mn"', 'Cr': '"Cr"', 'Mo': '"Mo"', 'Si': '"Si"', 'Ni': '"Ni"'}),
}

METHOD = ('Vector geometry of the printed figure: each curve path was sampled densely (cubic Beziers at 400 steps per segment), '
          'mapped through the axis calibration built from the tick marks on the same page, and resampled at evenly spaced '
          'arc-length stations. Checked against a 200-600 dpi render of the page. Uncertainty = max(tick residual, '
          'calibration-model difference) + half the stroke width, per axis.')

NOTES = {
    'fig6_6': ['Dc ticks are unevenly spaced on the page (0-1.0: 29.9 pt; other unit intervals 32.0-33.0 pt); least-squares calibration is used.',
               'The H = infinity line starts at Dc = 0.09 in, not at the origin; DI/Dc reaches 0.97 only above Dc = 1.5 in (see audit).'],
    'fig6_8': ['Labels 28 and 32 have no tick marks; their positions are the printed label centres (other labels sit 0.15-0.45 pt from their ticks).',
               'The x origin is not labelled; DI ticks are unevenly spaced (18.9-20.0 pt per inch); least-squares calibration on both axes.'],
    'fig6_9a': ['x labels 0, 6, 12, 18, 25, 31, 37, 43, 50 mm sit on equally spaced ticks and equal floor(k x 6.25), i.e. quarter inches converted with 25 mm per inch. Each labelled tick k is calibrated as the exact quarter inch k/4 in = k x 6.35 mm (4k sixteenths); tick.label keeps the printed text (see audit fig69-mm-labels).'],
    'fig6_9b': ['Same x axis construction as Fig 6.9(a). The hatched band between the limits is not digitized.'],
    'fig6_10a': [], 'fig6_10b': [],
    'fig6_11': ['The 0.20-0.18-0.16 ticks are compressed on the page (13.9 and 15.5 pt against 16.1 pt elsewhere), so the y axis is calibrated piecewise through every tick.',
                'x ticks every 0.10 wt% (labelled every 0.20); the right frame (1.00) is 2 pt short of the tick spacing and is not used.'],
    'fig6_12': ['Mn, Cr, Mo and Si are straight lines in the vector drawing; Ni is a single cubic curve.',
                'The Mn line leaves the plot through the top frame (F = 3.80) at about 0.84 wt%; nothing is drawn beyond it.'],
}


def axis_ts(a):
    keys = ['value', 'pt', 'labelled', 'source', 'label', 'usedForCalibration']
    ticks = ',\n'.join('      ' + json.dumps({k: t[k] for k in keys if k in t}, ensure_ascii=False) for t in a['ticks'])
    fit = f"\n    fit: {json.dumps(a['fit'])}," if 'fit' in a else ''
    return (f"{{\n    quantity: {json.dumps(a['quantity'])},\n"
            f"    quantityAr: ar({json.dumps(a['quantityAr'], ensure_ascii=False)}),\n"
            f"    unit: {json.dumps(a['unit'])},\n"
            f"    calibration: {json.dumps(a['calibration'])},\n"
            f"    ticks: [\n{ticks},\n    ],\n"
            f"    maxCalibrationResidual: {a['maxCalibrationResidual']},{fit}\n  }}")


for fid, f in F.items():
    m = META[fid]
    curves = []
    for c in f['curves']:
        pts = ', '.join(f'[{p[0]}, {p[1]}]' for p in c['points'])
        curves.append('    {\n'
                      f"      key: {json.dumps(c['key'])},\n"
                      f"      label: {json.dumps(c['label'], ensure_ascii=False)},\n"
                      f"      param: {m['params'][c['key']]},\n"
                      f"      trend: {json.dumps(c['trend'])},\n"
                      f"      points: [{pts}],\n"
                      '    }')
    notes = NOTES[fid] + ([f['xAxisNote']] if 'xAxisNote' in f else [])
    imports = ['DigitizedFigure']
    extra = ''
    if fid == 'fig6_6':
        imports.append('BookConstruction')
        bc = f['bookConstruction']
        extra = ("\n/** The dashed line the book drew for its example (Dc = 1 in, H = 5), read with this figure's calibration. */\n"
                 "export const fig6_6Construction: BookConstruction = {\n"
                 "  descriptionAr: ar('الخط المتقطع الذي رسمه الكتاب لمثال القطر الحرج 1 in عند H = 5'),\n"
                 f"  readX: {bc['DIAtDashedLine']},\n  readY: {bc['DcAtDashedLine']},\n  printed: 'DI = 1.2 in',\n}};\n")
    if fid == 'fig6_8':
        imports.append('BookConstruction')
        bc = f['bookConstruction']
        extra = ("\n/** The dashed line the book drew for its example (50% martensite at 5/32 in), read with this figure's calibration. */\n"
                 "export const fig6_8Construction: BookConstruction = {\n"
                 "  descriptionAr: ar('الخط المتقطع الذي رسمه الكتاب لمثال نصف المارتنسايت على بعد 5/32 in من الطرف المسقى'),\n"
                 f"  readX: {bc['JAtDashedLine']},\n  readY: {bc['DIAtDashedLine']},\n  printed: 'DI = 1.4 in',\n}};\n")
    if 'coolingRateScale' in f:
        imports.append('CoolingRateMark')
        marks = ',\n'.join('  ' + json.dumps(mk) for mk in f['coolingRateScale'])
        extra = ("\n/**\n * Top scale of the figure: cooling rate (°C/s at 700 °C) printed above Jominy positions.\n"
                 " * Label centre = text baseline - 2.3 pt (offset measured on the 7 labels that coincide with grid lines, spread +/-0.35 pt).\n */\n"
                 f"export const {fid}CoolingRateScale: readonly CoolingRateMark[] = [\n{marks},\n];\n")
    u = f['uncertainty']
    unc_ts = ('{\n' f"    x: {u['x']},\n    y: {u['y']},\n    components: {json.dumps(u['components'])},\n"
              + (f"    xAbove20: {u['xAbove20']},\n" if 'xAbove20' in u else '') + '  }')
    notes_ts = '[\n' + ''.join(f'    {json.dumps(n, ensure_ascii=False)},\n' for n in notes) + '  ]'
    type_imports = ', '.join(f'type {i}' for i in imports)
    medium = f"\n/** quench medium of this panel */\nexport const {fid}Medium = {json.dumps(f['medium'])} as const;\n" if 'medium' in f else ''
    ts = ("// GENERATED from the book's vector figure (see `method`). Do not edit values by hand;\n"
          "// disagreements with the book's text or tables belong in src/data/audit.ts.\n"
          "import { ar } from '../../lib/arabicText';\n"
          f"import {{ bookRef, {type_imports} }} from '../types';\n\n"
          f"export const {fid}: DigitizedFigure = {{\n"
          f"  id: {json.dumps(fid)},\n"
          f"  figure: {json.dumps(f['figure'])},\n"
          f"  source: bookRef('figure', {json.dumps('Figure ' + f['figure'])}, {f['printedPage']}),\n"
          "  provenance: 'book-figure',\n"
          f"  titleAr: ar({json.dumps(m['title'], ensure_ascii=False)}),\n"
          f"  descriptionAr: ar({json.dumps(m['desc'], ensure_ascii=False)}),\n"
          f"  method: {json.dumps(METHOD)},\n"
          f"  x: {axis_ts(f['x'])},\n"
          f"  y: {axis_ts(f['y'])},\n"
          f"  uncertainty: {unc_ts},\n"
          f"  curves: [\n{(',' + chr(10)).join(curves)},\n  ],\n"
          f"  notes: {notes_ts},\n"
          "};\n" + medium + extra)
    open(f'{OUT}/{fid}.ts', 'w', encoding='utf-8', newline='\n').write(ts)
    print('wrote', fid)
