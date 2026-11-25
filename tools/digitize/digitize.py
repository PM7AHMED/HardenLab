"""Digitize Chapter 6 figures of the course book from the PDF's vector geometry.

Method: every curve in these figures is a vector path. Each path is sampled densely
(cubic Beziers evaluated at 400 parameter steps per segment), mapped through an axis
calibration built from the figure's own tick marks (positions read from the same page),
and then resampled at evenly spaced arc-length stations. Output: JSON consumed by gen_ts.py.
"""
import json, math, sys
import pymupdf

PDF = sys.argv[1]
OUT = sys.argv[2]
doc = pymupdf.open(PDF)
OFFSET = 16  # PDF page = printed page + 16


def page(printed):
    return doc[printed + OFFSET - 1]


_draw_cache = {}


def drawings(printed):
    if printed not in _draw_cache:
        _draw_cache[printed] = page(printed).get_drawings()
    return _draw_cache[printed]


def bez(p0, p1, p2, p3, t):
    u = 1 - t
    return (u**3 * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t**3 * p3.x,
            u**3 * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t**3 * p3.y)


def sample_items(items, steps=400):
    pts = []
    for it in items:
        if it[0] == 'l':
            seg = [(it[1].x + (it[2].x - it[1].x) * k / steps, it[1].y + (it[2].y - it[1].y) * k / steps) for k in range(steps + 1)]
        elif it[0] == 'c':
            seg = [bez(it[1], it[2], it[3], it[4], k / steps) for k in range(steps + 1)]
        else:
            raise ValueError(it[0])
        if pts and math.dist(pts[-1], seg[0]) < 0.05:
            seg = seg[1:]
        elif pts:
            raise ValueError('discontinuous path')
        pts.extend(seg)
    return pts


def path_items(printed, idx, expect_rect=None, item_slice=None):
    d = drawings(printed)[idx]
    if expect_rect:
        r = d['rect']
        assert all(abs(a - b) < 0.2 for a, b in zip((r.x0, r.y0, r.x1, r.y1), expect_rect)), (printed, idx, r)
    items = d['items']
    return items[item_slice] if item_slice else items, d.get('width')


class Axis:
    """ticks: list of dicts {value, pt, labelled, label, source}. mode 'lsq' or 'piecewise'."""

    def __init__(self, quantity, unit, ticks, mode, quantity_ar):
        self.quantity, self.unit, self.ticks, self.mode, self.quantity_ar = quantity, unit, ticks, mode, quantity_ar
        used = [t for t in ticks if t.get('use', True)]
        xs = [t['pt'] for t in used]
        vs = [t['value'] for t in used]
        if mode == 'lsq':
            n = len(xs)
            mx, mv = sum(xs) / n, sum(vs) / n
            sxx = sum((x - mx) ** 2 for x in xs)
            self.slope = sum((x - mx) * (v - mv) for x, v in zip(xs, vs)) / sxx
            self.icpt = mv - self.slope * mx
            self.residual = max(abs(self.map(x) - v) for x, v in zip(xs, vs))
        else:
            order = sorted(zip(xs, vs))
            self.px = [o[0] for o in order]
            self.pv = [o[1] for o in order]
            mono = all(b > a for a, b in zip(self.pv, self.pv[1:])) or all(b < a for a, b in zip(self.pv, self.pv[1:]))
            assert mono, 'piecewise ticks must be monotonic'
            self.residual = 0.0

    def map(self, x):
        if self.mode == 'lsq':
            return self.slope * x + self.icpt
        px, pv = self.px, self.pv
        if x <= px[0]:
            i = 0
        elif x >= px[-1]:
            i = len(px) - 2
        else:
            i = max(k for k in range(len(px) - 1) if px[k] <= x)
        return pv[i] + (pv[i + 1] - pv[i]) * (x - px[i]) / (px[i + 1] - px[i])

    def units_per_pt(self, x_lo=None, x_hi=None):
        if self.mode == 'lsq':
            return abs(self.slope)
        worst = 0
        for i in range(len(self.px) - 1):
            a, b = self.px[i], self.px[i + 1]
            if x_lo is not None and (b < x_lo or a > x_hi):
                continue
            worst = max(worst, abs((self.pv[i + 1] - self.pv[i]) / (b - a)))
        return worst

    def to_json(self):
        out = {'quantity': self.quantity, 'quantityAr': self.quantity_ar, 'unit': self.unit,
               'calibration': 'linear-lsq' if self.mode == 'lsq' else 'piecewise-linear',
               'ticks': [{k: v for k, v in t.items() if k != 'use'} | {'usedForCalibration': t.get('use', True)} for t in self.ticks],
               'maxCalibrationResidual': round(self.residual, 5)}
        if self.mode == 'lsq':
            out['fit'] = {'unitsPerPt': round(self.slope, 7), 'valueAtPt0': round(self.icpt, 5)}
        return out


def T(value, pt, labelled=True, source='tick', label=None, use=True):
    d = {'value': value, 'pt': round(pt, 2), 'labelled': labelled, 'source': source}
    if label is not None:
        d['label'] = label
    if not use:
        d['use'] = False
    return d


def resample(pts, n):
    """Even arc-length stations in page space (so steep parts are covered too)."""
    cum = [0.0]
    for a, b in zip(pts, pts[1:]):
        cum.append(cum[-1] + math.dist(a, b))
    L = cum[-1]
    out = []
    j = 0
    for k in range(n):
        s = L * k / (n - 1)
        while j < len(cum) - 2 and cum[j + 1] < s:
            j += 1
        seg = cum[j + 1] - cum[j]
        f = 0 if seg == 0 else (s - cum[j]) / seg
        out.append((pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f))
    return out


def digitize_curve(printed, idx, xa, ya, n, expect_rect=None, item_slice=None, sort_x=True):
    items, width = path_items(printed, idx, expect_rect, item_slice)
    pts = sample_items(items)
    if sort_x and pts[0][0] > pts[-1][0]:
        pts = pts[::-1]
    st = resample(pts, n)
    data = [(xa.map(x), ya.map(y)) for x, y in st]
    xlo, xhi = min(p[0] for p in pts), max(p[0] for p in pts)
    ylo, yhi = min(p[1] for p in pts), max(p[1] for p in pts)
    return data, width, (xlo, xhi, ylo, yhi)


def rnd(v, nd):
    return float(f'{v:.{nd}f}')


figures = {}


def model_diff(axis, lo, hi):
    """Largest difference between this calibration and the other model (LSQ vs piecewise) over [lo, hi] pt."""
    if getattr(axis, 'nonlinear', False):
        return 0.0
    other = Axis(axis.quantity, axis.unit, axis.ticks, 'piecewise' if axis.mode == 'lsq' else 'lsq', axis.quantity_ar)
    return max(abs(axis.map(lo + (hi - lo) * k / 200) - other.map(lo + (hi - lo) * k / 200)) for k in range(201))


def add_figure(fid, meta, xa, ya, curves_cfg, n, ndx, ndy, x_stroke_clip=None):
    curves = []
    ux_stroke = uy_stroke = ux_model = uy_model = 0.0
    for c in curves_cfg:
        data, width, (xlo, xhi, ylo, yhi) = digitize_curve(meta['printedPage'], c['idx'], xa, ya, n, c.get('rect'), c.get('slice'))
        half = (width or 1.2) / 2
        ux_stroke = max(ux_stroke, half * xa.units_per_pt(xlo, min(xhi, x_stroke_clip) if x_stroke_clip else xhi))
        uy_stroke = max(uy_stroke, half * ya.units_per_pt(ylo, yhi))
        ux_model = max(ux_model, model_diff(xa, xlo, xhi))
        uy_model = max(uy_model, model_diff(ya, ylo, yhi))
        curves.append({'key': c['key'], 'label': c['label'], 'trend': c['trend'],
                       'points': [[rnd(x, ndx), rnd(y, ndy)] for x, y in data]})
    ux = max(xa.residual, ux_model) + ux_stroke
    uy = max(ya.residual, uy_model) + uy_stroke
    figures[fid] = meta | {'x': xa.to_json(), 'y': ya.to_json(), 'curves': curves,
                           'uncertainty': {'x': rnd(ux, ndx + 1), 'y': rnd(uy, ndy + 1),
                                           'components': {'xTickResidual': rnd(xa.residual, 5), 'yTickResidual': rnd(ya.residual, 5),
                                                          'xModel': rnd(ux_model, 5), 'yModel': rnd(uy_model, 5),
                                                          'xStrokeHalfWidth': rnd(ux_stroke, 5), 'yStrokeHalfWidth': rnd(uy_stroke, 5)}}}


# ---------------- Figure 6.6 (p.113) ----------------
x66 = Axis('DI', 'in', [T(0, 207.9, True, 'frame', '0'), T(1.0, 240.5, label='1.0'), T(2.0, 272.9, label='2.0'), T(3.0, 305.2, label='3.0'),
                        T(4.0, 337.5, label='4.0'), T(5.0, 369.8, label='5.0'), T(6.0, 404.6, True, 'frame', '6.0')], 'lsq', 'القطر الحرج المثالي')
y66 = Axis('Dc', 'in', [T(0, 475.9, True, 'frame', '0'), T(1.0, 446.0, label='1.0'), T(2.0, 413.0, label='2.0'), T(3.0, 380.1, label='3.0'),
                        T(4.0, 348.1, True, 'frame', '4.0')], 'lsq', 'القطر الحرج')
add_figure('fig6_6', {'figure': '6.6', 'printedPage': 113}, x66, y66, [
    {'key': 'Hinf', 'label': 'H = ∞', 'idx': 14, 'rect': (208.3, 348.4, 337.8, 474.1), 'trend': 'increasing'},
    {'key': 'H5.0', 'label': 'H = 5.0', 'idx': 15, 'rect': (208.3, 348.6, 344.0, 474.9), 'trend': 'increasing'},
    {'key': 'H2.0', 'label': 'H = 2.0', 'idx': 16, 'rect': (208.4, 348.5, 354.1, 475.5), 'trend': 'increasing'},
    {'key': 'H1.0', 'label': 'H = 1.0', 'idx': 17, 'rect': (209.4, 348.4, 368.4, 475.4), 'trend': 'increasing'},
    {'key': 'H0.5', 'label': 'H = 0.5', 'idx': 18, 'rect': (210.9, 348.5, 392.7, 475.5), 'trend': 'increasing'},
    {'key': 'H0.2', 'label': 'H = 0.2', 'idx': 19, 'rect': (214.4, 376.9, 404.5, 475.5), 'trend': 'increasing'},
    {'key': 'H0.1', 'label': 'H = 0.1', 'idx': 20, 'rect': (213.8, 408.9, 405.4, 475.7), 'trend': 'increasing'},
], 16, 3, 3)
# the book's own construction line for the worked example (dashed, path 13)
it13, _ = path_items(113, 13, (214.4, 446.0, 245.6, 475.9))
figures['fig6_6']['bookConstruction'] = {'description': 'dashed construction line drawn by the book for Dc = 1 in, H = 5',
                                         'DcAtDashedLine': rnd(y66.map(446.0), 3), 'DIAtDashedLine': rnd(x66.map(245.6), 3), 'printedLabel': '1.2'}

# ---------------- Figure 6.8 (p.114) ----------------
x68 = Axis('J', '1/16 in', [T(4, 361.1, label='4'), T(8, 380.4, label='8'), T(12, 399.7, label='12'), T(16, 419.0, label='16'),
                            T(20, 438.3, label='20'), T(24, 457.6, label='24'),
                            T(28, 476.9, True, 'text-label', '28'), T(32, 495.2, True, 'text-label', '32')], 'lsq', 'مسافة جوميني')
y68 = Axis('DI', 'in', [T(0, 610.2, True, 'frame', '0'), T(1.0, 590.4, label='1.0'), T(2.0, 571.5, label='2.0'), T(3.0, 552.2, label='3.0'),
                        T(4.0, 532.6, label='4.0'), T(5.0, 513.5, label='5.0'), T(6.0, 493.5, label='6.0')], 'lsq', 'القطر الحرج المثالي')
add_figure('fig6_8', {'figure': '6.8', 'printedPage': 114}, x68, y68, [
    {'key': 'Hinf', 'label': 'H = ∞', 'idx': 15, 'rect': (347.7, 486.5, 491.6, 589.0), 'trend': 'increasing'},
], 24, 3, 3)
figures['fig6_8']['bookConstruction'] = {'description': 'dashed construction line for 5/32 in (2.5 sixteenths)',
                                         'JAtDashedLine': rnd(x68.map(353.4), 3), 'DIAtDashedLine': rnd(y68.map(582.0), 3), 'printedLabel': 'DI = 1.4"'}

# ---------------- Figure 6.9 (p.115) ----------------
# Printed labels are floor(k x 6.25): quarter inches converted with 25 mm per inch. Each labelled tick is
# calibrated as the exact quarter inch k/4 in = k x 6.35 mm (4k sixteenths); the printed label is kept for display.
mm_labels = [0, 6, 12, 18, 25, 31, 37, 43, 50]
MM_PER_QUARTER_INCH = 25.4 / 4


def mm_axis(frame_l, ticks, frame_r):
    pts = [frame_l] + ticks + [frame_r]
    tk = [T(round(k * MM_PER_QUARTER_INCH, 4), p, True, 'frame' if k in (0, len(pts) - 1) else 'tick', str(lab))
          for k, (lab, p) in enumerate(zip(mm_labels, pts))]
    return Axis('distance', 'mm', tk, 'lsq', 'المسافة من الطرف المسقى')


x69a = mm_axis(129.2, [150.51, 170.87, 191.22, 212.26, 233.3, 254.34, 275.38], 295.1)
y69a = Axis('HRC', 'HRC', [T(20, 542.8, True, 'frame', '20'), T(30, 522.17, label='30'), T(40, 502.47, label='40'), T(50, 482.77, label='50'),
                           T(60, 463.06, label='60'), T(70, 443.0, True, 'frame', '70')], 'lsq', 'الصلادة')
add_figure('fig6_9a', {'figure': '6.9(a)', 'printedPage': 115}, x69a, y69a, [
    {'key': '1045', 'label': 'AISI 1045', 'idx': 796, 'rect': (141.4, 467.6, 295.1, 537.8), 'trend': 'decreasing'},
    {'key': '5145', 'label': 'AISI 5145', 'idx': 795, 'rect': (141.7, 460.3, 295.2, 507.7), 'trend': 'decreasing'},
    {'key': '6165', 'label': 'AISI 6165', 'idx': 794, 'rect': (141.6, 462.6, 295.2, 502.7), 'trend': 'decreasing'},
    {'key': '4145', 'label': 'AISI 4145', 'idx': 793, 'rect': (141.7, 458.8, 292.8, 484.7), 'trend': 'decreasing'},
], 20, 2, 2)
x69b = mm_axis(331.1, [352.39, 372.74, 393.1, 414.14, 435.18, 456.22, 477.26], 497.0)
y69b = Axis('HRC', 'HRC', [T(20, 541.5, True, 'frame', '20'), T(30, 520.92, label='30'), T(40, 501.21, label='40'), T(50, 481.51, label='50'),
                           T(60, 461.81, label='60'), T(70, 441.7, True, 'frame', '70')], 'lsq', 'الصلادة')
add_figure('fig6_9b', {'figure': '6.9(b)', 'printedPage': 115}, x69b, y69b, [
    {'key': 'upper', 'label': '4145H upper limit', 'idx': 632, 'rect': (335.1, 455.7, 496.7, 470.0), 'trend': 'decreasing'},
    {'key': 'lower', 'label': '4145H lower limit', 'idx': 633, 'rect': (334.7, 469.2, 497.0, 509.6), 'trend': 'decreasing'},
], 20, 2, 2)

# ---------------- Figure 6.10 (p.116) ----------------
LABELLED_J = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 24, 32, 48]


def jominy_axis(frame_l, lines, frame_r, has_half=True):
    """lines: x positions of every vertical grid line left->right (excluding frame)."""
    # Assignment (see notes): 1.5 | 2..20 every integer | then 22, 24, 28, 32, 40 ; frame right = 48
    vals = ([1, 1.5] if has_half else [1]) + list(range(2, 21)) + [22, 24, 28, 32, 40]
    assert len(vals) == len(lines), (len(vals), len(lines))
    tk = [T(0, frame_l, True, 'frame', '0')]
    for v, p in zip(vals, lines):
        lab = v in LABELLED_J
        # unlabelled lines: integers 11..19 are unambiguous and used; 1.5, 22, 28, 40 are inferred and NOT used
        use = lab or (isinstance(v, int) and 11 <= v <= 19)
        tk.append(T(v, p, lab, 'grid', str(v) if lab else None, use))
    tk.append(T(48, frame_r, True, 'frame', '48'))
    ax = Axis('J', '1/16 in', tk, 'piecewise', 'موضع جوميني')
    ax.nonlinear = True
    return ax


def dia_axis(top, lines, bottom):
    vals = [round(4 - 0.2 * (k + 1), 1) for k in range(len(lines))]
    tk = [T(4, top, True, 'frame', '4')]
    for v, p in zip(vals, lines):
        lab = abs(v - round(v)) < 1e-9
        tk.append(T(v, p, lab, 'grid', str(int(round(v))) if lab else None))
    tk.append(T(0, bottom, False, 'frame'))
    return Axis('D', 'in', tk, 'piecewise', 'قطر القضيب')


v10a = [167.74, 203.8, 239.62, 280.18, 300.48, 317.89, 331.91, 345.45, 356.57, 366.24, 376.8, 386.54, 393.56, 404.26, 412.56,
        420.3, 426.61, 432.37, 437.95, 442.63, 447.85, 456.84, 464.94, 471.96, 479.52, 485.1]
h10a = [152.33, 162.27, 170.93, 179.15, 188.58, 196.52, 206.06, 214.0, 222.65, 231.48, 240.31, 249.23, 258.78, 267.07, 275.56,
        284.18, 293.57, 301.86, 310.22]
v10b = [158.1, 230.0, 270.5, 290.8, 308.3, 322.3, 335.8, 346.9, 356.6, 367.2, 376.9, 383.9, 394.6, 402.9, 410.7, 417.0,
        422.8, 428.3, 433.0, 438.2, 447.2, 455.3, 462.4, 469.9, 475.5]
h10b = [427.8, 437.7, 446.4, 454.6, 464.0, 472.0, 481.5, 489.4, 498.1, 506.9, 515.7, 524.7, 534.2, 542.5, 551.0, 559.6, 569.0, 577.3, 585.7]


def exact_lines(printed, approx, vertical):
    """Snap approximate grid positions to the exact stroked line positions on the page."""
    found = []
    for d in drawings(printed):
        if d['type'] != 's':
            continue
        for it in d['items']:
            if it[0] != 'l':
                continue
            p, q = it[1], it[2]
            if vertical and abs(p.x - q.x) < 0.05 and abs(p.y - q.y) > 100:
                found.append(p.x)
            if not vertical and abs(p.y - q.y) < 0.05 and abs(p.x - q.x) > 200:
                found.append(p.y)
    out = []
    for a in approx:
        best = min(found, key=lambda f: abs(f - a))
        assert abs(best - a) < 0.3, (printed, a, best)
        out.append(best)
    return out


x610a = jominy_axis(130.9, exact_lines(116, v10a, True), 496.4)
y610a = dia_axis(143.1, exact_lines(116, h10a, False), 318.3)
x610b = jominy_axis(121.2, exact_lines(116, v10b, True), 486.8, has_half=False)
y610b = dia_axis(418.6, exact_lines(116, h10b, False), 593.8)


def cooling_scale(printed, axis, y_lo, y_hi):
    """Top scale: rotated text labels; glyph centre = baseline x - 2.3 pt (calibrated on the 7 labels
    that coincide with grid lines; spread +/-0.35 pt)."""
    out = []
    for blk in page(printed).get_text('rawdict')['blocks']:
        for l in blk.get('lines', []):
            if abs(l['dir'][1] + 1) > 1e-3:
                continue
            for s in l['spans']:
                t = ''.join(c['c'] for c in s['chars']).strip()
                o = s['chars'][0]['origin']
                if not (y_lo < o[1] < y_hi) or not t.isdigit():
                    continue
                xc = o[0] - 2.3
                J = axis.map(xc)
                uJ = 0.35 * axis.units_per_pt(xc - 1, xc + 1) + (2.5 if J > 21 else 0.0)
                out.append({'rateCPerS': int(t), 'pt': rnd(xc, 2), 'J': rnd(J, 2), 'JUncertainty': rnd(uJ, 2)})
    return sorted(out, key=lambda d: d['pt'])


x_note = ('Jominy axis is not linear. Piecewise-linear calibration through every labelled grid line '
          '(0-10, 12, 14, 16, 18, 20, 24, 32, 48) plus the unlabelled integer lines 11-19. '
          'Lines at 1.5, 22, 28, 40 are inferred (one unlabelled line splits each labelled interval above 20) and not used. '
          'Labels 24 and 32 fall between two grid lines; they are assigned to the left line of each pair (464.9/479.5 pt in (a)), '
          'consistent with the +2.5..+3.5 pt rightward drift of labels 20, 24, 32 and with the one-line-per-interval pattern. '
          'The alternative assignment would move points above J = 20 by up to about 2 sixteenths.')

add_figure('fig6_10a', {'figure': '6.10(a)', 'printedPage': 116, 'medium': 'water'}, x610a, y610a, [
    {'key': 'surface', 'label': 'Surface', 'idx': 46, 'rect': (168.4, 143.2, 250.5, 232.3), 'trend': 'increasing'},
    {'key': 'r34', 'label': '3/4 Radius', 'idx': 48, 'rect': (168.6, 143.3, 364.0, 286.3), 'trend': 'increasing'},
    {'key': 'r12', 'label': '1/2 Radius', 'idx': 49, 'rect': (168.3, 143.3, 403.3, 295.5), 'trend': 'increasing'},
    {'key': 'centre', 'label': 'Centre', 'idx': 50, 'rect': (168.6, 143.4, 440.5, 306.8), 'trend': 'increasing'},
], 24, 3, 3, x_stroke_clip=447.85)
figures['fig6_10a']['coolingRateScale'] = cooling_scale(116, x610a, 130, 150)
figures['fig6_10a']['xAxisNote'] = x_note
figures['fig6_10a']['uncertainty']['xAbove20'] = 2.5

add_figure('fig6_10b', {'figure': '6.10(b)', 'printedPage': 116, 'medium': 'oil'}, x610b, y610b, [
    {'key': 'surface', 'label': 'Surface', 'idx': 97, 'rect': (229.8, 418.6, 394.6, 559.6), 'trend': 'increasing'},
    {'key': 'r34', 'label': '3/4 Radius', 'idx': 98, 'rect': (229.8, 418.6, 429.1, 571.2), 'trend': 'increasing'},
    {'key': 'r12', 'label': '1/2 Radius', 'idx': 99, 'rect': (230.1, 418.7, 443.3, 574.3), 'trend': 'increasing'},
    {'key': 'centre', 'label': 'Centre', 'idx': 100, 'rect': (230.0, 418.7, 458.8, 582.2), 'trend': 'increasing'},
], 24, 3, 3, x_stroke_clip=438.2)
figures['fig6_10b']['coolingRateScale'] = cooling_scale(116, x610b, 405, 425)
figures['fig6_10b']['uncertainty']['xAbove20'] = 2.5
figures['fig6_10b']['xAxisNote'] = x_note.replace('464.9/479.5 pt in (a)', '455.3/469.9 pt in (b)')

# ---------------- Figure 6.11 (p.117) ----------------
cx = [358.29, 374.55, 390.82, 407.08, 423.35, 439.61, 455.88, 472.14, 488.41]
x611 = Axis('C', 'wt%', [T(0, 342.6, True, 'frame', '0')] + [
    T(round(0.1 * (k + 1), 1), p, (k + 1) % 2 == 0, 'tick', f'{0.1 * (k + 1):.2f}' if (k + 1) % 2 == 0 else None) for k, p in enumerate(cx)] +
    [T(1.0, 502.6, True, 'frame', '1.00', use=False)], 'lsq', 'نسبة الكربون')
cy = {0.38: 222.67, 0.36: 238.81, 0.34: 254.94, 0.32: 271.08, 0.30: 287.22, 0.28: 303.35, 0.26: 319.49, 0.24: 335.63, 0.22: 351.76, 0.20: 367.9, 0.18: 381.82}
y611 = Axis('DI_base', 'in', [T(0.40, 206.6, True, 'frame', '0.40')] + [T(v, p, label=f'{v:.2f}') for v, p in cy.items()] +
            [T(0.16, 397.3, True, 'frame', '0.16')], 'piecewise', 'القطر الأساسي')
add_figure('fig6_11', {'figure': '6.11', 'printedPage': 117}, x611, y611, [
    {'key': 'GS4', 'label': 'ASTM grain size 4', 'idx': 26, 'rect': (393.8, 224.4, 465.0, 325.1), 'trend': 'increasing'},
    {'key': 'GS5', 'label': 'ASTM grain size 5', 'idx': 25, 'rect': (393.8, 235.6, 477.2, 343.2), 'trend': 'increasing'},
    {'key': 'GS6', 'label': 'ASTM grain size 6', 'idx': 24, 'rect': (393.1, 251.3, 484.7, 357.2), 'trend': 'increasing'},
    {'key': 'GS7', 'label': 'ASTM grain size 7', 'idx': 23, 'rect': (391.4, 270.8, 487.8, 375.3), 'trend': 'increasing'},
    {'key': 'GS8', 'label': 'ASTM grain size 8', 'idx': 22, 'rect': (391.4, 287.8, 489.5, 388.6), 'trend': 'increasing'},
], 16, 3, 4)
# y-axis note: piecewise because the 0.20-0.16 ticks are compressed (13.9 and 15.5 pt instead of 16.1 pt)

# ---------------- Figure 6.12 (p.117) ----------------
gx = {0.8: 256.1, 1.6: 307.1, 2.4: 358.1, 3.2: 409.0, 3.6: 434.5}
grid_x = exact_lines(117, [230.6, 256.1, 281.6, 307.1, 332.6, 358.1, 383.5, 409.0, 434.5], True)
xv = [0.4, 0.8, 1.2, 1.6, 2.0, 2.4, 2.8, 3.2, 3.6]
x612 = Axis('wt', 'wt%', [T(v, p, v in gx, 'grid', f'{v:.2f}' if v in gx else None) for v, p in zip(xv, grid_x)], 'lsq', 'نسبة العنصر')
grid_y = exact_lines(117, [483.83, 509.08, 534.33, 559.59, 584.84, 610.09], False)
yv = [3.4, 3.0, 2.6, 2.2, 1.8, 1.4]
y612 = Axis('F', '-', [T(3.8, 458.76, True, 'frame', '3.80')] + [T(v, p, label=f'{v:.2f}') for v, p in zip(yv, grid_y)] +
            [T(1.0, 636.19, True, 'frame', '1.00')], 'lsq', 'معامل الضرب')
add_figure('fig6_12', {'figure': '6.12', 'printedPage': 117}, x612, y612, [
    {'key': 'Mn', 'label': 'Mn', 'idx': 251, 'rect': (204.5, 458.8, 258.3, 636.0), 'trend': 'increasing'},
    {'key': 'Cr', 'label': 'Cr', 'idx': 250, 'slice': slice(0, 1), 'trend': 'increasing'},
    {'key': 'Mo', 'label': 'Mo', 'idx': 250, 'slice': slice(1, 2), 'trend': 'increasing'},
    {'key': 'Si', 'label': 'Si', 'idx': 249, 'slice': slice(1, 2), 'trend': 'increasing'},
    {'key': 'Ni', 'label': 'Ni', 'idx': 249, 'slice': slice(0, 1), 'trend': 'increasing'},
], 14, 3, 3)
figures['fig6_12']['clipNote'] = 'The Mn line leaves the plot through the top frame (F = 3.80); points beyond are not drawn in the book.'

json.dump(figures, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

# -------- diagnostics --------
for fid, f in figures.items():
    print(fid, 'u=', f['uncertainty'])
    for c in f['curves']:
        p = c['points']
        print('   ', c['key'], len(p), p[0], p[len(p) // 2], p[-1])
for k in ('fig6_6', 'fig6_8'):
    print(k, figures[k]['bookConstruction'])
print('6.10a scale', figures['fig6_10a']['coolingRateScale'])
print('6.10b scale', figures['fig6_10b']['coolingRateScale'])
