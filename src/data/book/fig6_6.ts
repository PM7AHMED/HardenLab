// GENERATED from the book's vector figure (see `method`). Do not edit values by hand;
// disagreements with the book's text or tables belong in src/data/audit.ts.
import { ar } from '../../lib/arabicText';
import { bookRef, type DigitizedFigure, type BookConstruction } from '../types';

export const fig6_6: DigitizedFigure = {
  id: "fig6_6",
  figure: "6.6",
  source: bookRef('figure', "Figure 6.6", 113),
  provenance: 'book-figure',
  titleAr: ar("العلاقة بين القطر الحرج المثالي DI والقطر الحرج Dc لقيم مختلفة من شدة التبريد H"),
  descriptionAr: ar("مخطط غروسمان الرئيسي: لكل وسط تبريد ذي قيمة H يُقرأ القطر الحرج Dc المقابل لقطر حرج مثالي DI، وفي التبريد المثالي يتساوى القطران"),
  method: "Vector geometry of the printed figure: each curve path was sampled densely (cubic Beziers at 400 steps per segment), mapped through the axis calibration built from the tick marks on the same page, and resampled at evenly spaced arc-length stations. Checked against a 200-600 dpi render of the page. Uncertainty = max(tick residual, calibration-model difference) + half the stroke width, per axis.",
  x: {
    quantity: "DI",
    quantityAr: ar("القطر الحرج المثالي"),
    unit: "in",
    calibration: "linear-lsq",
    ticks: [
      {"value": 0, "pt": 207.9, "labelled": true, "source": "frame", "label": "0", "usedForCalibration": true},
      {"value": 1.0, "pt": 240.5, "labelled": true, "source": "tick", "label": "1.0", "usedForCalibration": true},
      {"value": 2.0, "pt": 272.9, "labelled": true, "source": "tick", "label": "2.0", "usedForCalibration": true},
      {"value": 3.0, "pt": 305.2, "labelled": true, "source": "tick", "label": "3.0", "usedForCalibration": true},
      {"value": 4.0, "pt": 337.5, "labelled": true, "source": "tick", "label": "4.0", "usedForCalibration": true},
      {"value": 5.0, "pt": 369.8, "labelled": true, "source": "tick", "label": "5.0", "usedForCalibration": true},
      {"value": 6.0, "pt": 404.6, "labelled": true, "source": "frame", "label": "6.0", "usedForCalibration": true},
    ],
    maxCalibrationResidual: 0.03834,
    fit: {"unitsPerPt": 0.0306549, "valueAtPt0": -6.36465},
  },
  y: {
    quantity: "Dc",
    quantityAr: ar("القطر الحرج"),
    unit: "in",
    calibration: "linear-lsq",
    ticks: [
      {"value": 0, "pt": 475.9, "labelled": true, "source": "frame", "label": "0", "usedForCalibration": true},
      {"value": 1.0, "pt": 446.0, "labelled": true, "source": "tick", "label": "1.0", "usedForCalibration": true},
      {"value": 2.0, "pt": 413.0, "labelled": true, "source": "tick", "label": "2.0", "usedForCalibration": true},
      {"value": 3.0, "pt": 380.1, "labelled": true, "source": "tick", "label": "3.0", "usedForCalibration": true},
      {"value": 4.0, "pt": 348.1, "labelled": true, "source": "frame", "label": "4.0", "usedForCalibration": true},
    ],
    maxCalibrationResidual: 0.03797,
    fit: {"unitsPerPt": -0.0310955, "valueAtPt0": 14.83064},
  },
  uncertainty: {
    x: 0.0583,
    y: 0.0566,
    components: {"xTickResidual": 0.03834, "yTickResidual": 0.03797, "xModel": 0.0399, "yModel": 0.03792, "xStrokeHalfWidth": 0.01839, "yStrokeHalfWidth": 0.01866},
  },
  curves: [
    {
      key: "Hinf",
      label: "H = ∞",
      param: Infinity,
      trend: "increasing",
      points: [[0.021, 0.087], [0.286, 0.348], [0.55, 0.608], [0.815, 0.869], [1.079, 1.129], [1.344, 1.39], [1.609, 1.651], [1.873, 1.911], [2.138, 2.172], [2.402, 2.433], [2.667, 2.693], [2.931, 2.954], [3.196, 3.214], [3.461, 3.475], [3.725, 3.736], [3.99, 3.996]],
    },
    {
      key: "H5.0",
      label: "H = 5.0",
      param: 5,
      trend: "increasing",
      points: [[0.021, 0.065], [0.324, 0.295], [0.623, 0.533], [0.917, 0.776], [1.206, 1.025], [1.491, 1.279], [1.772, 1.538], [2.05, 1.8], [2.325, 2.065], [2.597, 2.334], [2.866, 2.605], [3.133, 2.878], [3.398, 3.154], [3.661, 3.431], [3.922, 3.711], [4.182, 3.991]],
    },
    {
      key: "H2.0",
      label: "H = 2.0",
      param: 2,
      trend: "increasing",
      points: [[0.024, 0.045], [0.362, 0.255], [0.691, 0.479], [1.012, 0.715], [1.327, 0.959], [1.636, 1.21], [1.941, 1.467], [2.241, 1.73], [2.537, 1.997], [2.828, 2.27], [3.116, 2.546], [3.399, 2.827], [3.678, 3.112], [3.953, 3.402], [4.224, 3.696], [4.49, 3.994]],
    },
    {
      key: "H1.0",
      label: "H = 1.0",
      param: 1,
      trend: "increasing",
      points: [[0.054, 0.048], [0.447, 0.195], [0.818, 0.391], [1.173, 0.617], [1.514, 0.862], [1.846, 1.121], [2.17, 1.391], [2.488, 1.667], [2.801, 1.95], [3.11, 2.237], [3.415, 2.527], [3.719, 2.819], [4.021, 3.114], [4.323, 3.408], [4.625, 3.703], [4.927, 3.997]],
    },
    {
      key: "H0.5",
      label: "H = 0.5",
      param: 0.5,
      trend: "increasing",
      points: [[0.1, 0.046], [0.542, 0.16], [0.964, 0.339], [1.368, 0.555], [1.76, 0.795], [2.141, 1.052], [2.515, 1.32], [2.881, 1.597], [3.242, 1.882], [3.599, 2.173], [3.951, 2.469], [4.301, 2.768], [4.647, 3.072], [4.991, 3.377], [5.333, 3.685], [5.674, 3.995]],
    },
    {
      key: "H0.2",
      label: "H = 0.2",
      param: 0.2,
      trend: "increasing",
      points: [[0.209, 0.043], [0.646, 0.11], [1.074, 0.222], [1.492, 0.365], [1.903, 0.532], [2.306, 0.717], [2.702, 0.916], [3.092, 1.128], [3.476, 1.35], [3.855, 1.58], [4.229, 1.819], [4.599, 2.065], [4.964, 2.318], [5.325, 2.577], [5.682, 2.841], [6.035, 3.112]],
    },
    {
      key: "H0.1",
      label: "H = 0.1",
      param: 0.1,
      trend: "increasing",
      points: [[0.19, 0.048], [0.608, 0.066], [1.025, 0.115], [1.438, 0.187], [1.848, 0.276], [2.254, 0.381], [2.657, 0.5], [3.055, 0.631], [3.45, 0.775], [3.84, 0.931], [4.225, 1.099], [4.605, 1.279], [4.979, 1.47], [5.348, 1.673], [5.709, 1.889], [6.063, 2.117]],
    },
  ],
  notes: [
    "Dc ticks are unevenly spaced on the page (0-1.0: 29.9 pt; other unit intervals 32.0-33.0 pt); least-squares calibration is used.",
    "The H = infinity line starts at Dc = 0.09 in, not at the origin; DI/Dc reaches 0.97 only above Dc = 1.5 in (see audit).",
  ],
};

/** The dashed line the book drew for its example (Dc = 1 in, H = 5), read with this figure's calibration. */
export const fig6_6Construction: BookConstruction = {
  descriptionAr: ar('الخط المتقطع الذي رسمه الكتاب لمثال القطر الحرج 1 in عند H = 5'),
  readX: 1.164,
  readY: 0.962,
  printed: 'DI = 1.2 in',
};
