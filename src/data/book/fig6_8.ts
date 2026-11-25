// GENERATED from the book's vector figure (see `method`). Do not edit values by hand;
// disagreements with the book's text or tables belong in src/data/audit.ts.
import { ar } from '../../lib/arabicText';
import { bookRef, type DigitizedFigure, type BookConstruction } from '../types';

export const fig6_8: DigitizedFigure = {
  id: "fig6_8",
  figure: "6.8",
  source: bookRef('figure', "Figure 6.8", 114),
  provenance: 'book-figure',
  titleAr: ar("العلاقة بين مسافة جوميني J والقطر الحرج المثالي DI في وسط تبريد مثالي"),
  descriptionAr: ar("منحنى رئيسي يحوّل بُعد نقطة نصف المارتنسايت عن الطرف المسقى في عينة جوميني إلى قطر حرج مثالي، محسوبًا لوسط تبريد مثالي"),
  method: "Vector geometry of the printed figure: each curve path was sampled densely (cubic Beziers at 400 steps per segment), mapped through the axis calibration built from the tick marks on the same page, and resampled at evenly spaced arc-length stations. Checked against a 200-600 dpi render of the page. Uncertainty = max(tick residual, calibration-model difference) + half the stroke width, per axis.",
  x: {
    quantity: "J",
    quantityAr: ar("مسافة جوميني"),
    unit: "1/16 in",
    calibration: "linear-lsq",
    ticks: [
      {"value": 4, "pt": 361.1, "labelled": true, "source": "tick", "label": "4", "usedForCalibration": true},
      {"value": 8, "pt": 380.4, "labelled": true, "source": "tick", "label": "8", "usedForCalibration": true},
      {"value": 12, "pt": 399.7, "labelled": true, "source": "tick", "label": "12", "usedForCalibration": true},
      {"value": 16, "pt": 419.0, "labelled": true, "source": "tick", "label": "16", "usedForCalibration": true},
      {"value": 20, "pt": 438.3, "labelled": true, "source": "tick", "label": "20", "usedForCalibration": true},
      {"value": 24, "pt": 457.6, "labelled": true, "source": "tick", "label": "24", "usedForCalibration": true},
      {"value": 28, "pt": 476.9, "labelled": true, "source": "text-label", "label": "28", "usedForCalibration": true},
      {"value": 32, "pt": 495.2, "labelled": true, "source": "text-label", "label": "32", "usedForCalibration": true},
    ],
    maxCalibrationResidual: 0.12194,
    fit: {"unitsPerPt": 0.2081448, "valueAtPt0": -71.19526},
  },
  y: {
    quantity: "DI",
    quantityAr: ar("القطر الحرج المثالي"),
    unit: "in",
    calibration: "linear-lsq",
    ticks: [
      {"value": 0, "pt": 610.2, "labelled": true, "source": "frame", "label": "0", "usedForCalibration": true},
      {"value": 1.0, "pt": 590.4, "labelled": true, "source": "tick", "label": "1.0", "usedForCalibration": true},
      {"value": 2.0, "pt": 571.5, "labelled": true, "source": "tick", "label": "2.0", "usedForCalibration": true},
      {"value": 3.0, "pt": 552.2, "labelled": true, "source": "tick", "label": "3.0", "usedForCalibration": true},
      {"value": 4.0, "pt": 532.6, "labelled": true, "source": "tick", "label": "4.0", "usedForCalibration": true},
      {"value": 5.0, "pt": 513.5, "labelled": true, "source": "tick", "label": "5.0", "usedForCalibration": true},
      {"value": 6.0, "pt": 493.5, "labelled": true, "source": "tick", "label": "6.0", "usedForCalibration": true},
    ],
    maxCalibrationResidual: 0.0185,
    fit: {"unitsPerPt": -0.0515825, "valueAtPt0": 31.4728},
  },
  uncertainty: {
    x: 0.2468,
    y: 0.0589,
    components: {"xTickResidual": 0.12194, "yTickResidual": 0.0185, "xModel": 0.08428, "yModel": 0.02793, "xStrokeHalfWidth": 0.12489, "yStrokeHalfWidth": 0.03095},
  },
  curves: [
    {
      key: "Hinf",
      label: "H = ∞",
      param: Infinity,
      trend: "increasing",
      points: [[1.177, 1.092], [2.216, 1.403], [3.273, 1.71], [4.349, 2.014], [5.445, 2.313], [6.562, 2.607], [7.701, 2.896], [8.863, 3.179], [10.049, 3.456], [11.26, 3.727], [12.497, 3.99], [13.761, 4.245], [15.053, 4.491], [16.373, 4.728], [17.722, 4.955], [19.1, 5.17], [20.508, 5.374], [21.946, 5.564], [23.412, 5.74], [24.906, 5.902], [26.427, 6.047], [27.972, 6.176], [29.54, 6.286], [31.127, 6.378]],
    },
  ],
  notes: [
    "Labels 28 and 32 have no tick marks; their positions are the printed label centres (other labels sit 0.15-0.45 pt from their ticks).",
    "The x origin is not labelled; DI ticks are unevenly spaced (18.9-20.0 pt per inch); least-squares calibration on both axes.",
  ],
};

/** The dashed line the book drew for its example (50% martensite at 5/32 in), read with this figure's calibration. */
export const fig6_8Construction: BookConstruction = {
  descriptionAr: ar('الخط المتقطع الذي رسمه الكتاب لمثال نصف المارتنسايت على بعد 5/32 in من الطرف المسقى'),
  readX: 2.363,
  readY: 1.452,
  printed: 'DI = 1.4 in',
};
