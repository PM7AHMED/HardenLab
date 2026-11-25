// GENERATED from the book's vector figure (see `method`). Do not edit values by hand;
// disagreements with the book's text or tables belong in src/data/audit.ts.
import { ar } from '../../lib/arabicText';
import { bookRef, type DigitizedFigure } from '../types';

export const fig6_9a: DigitizedFigure = {
  id: "fig6_9a",
  figure: "6.9(a)",
  source: bookRef('figure', "Figure 6.9(a)", 115),
  provenance: 'book-figure',
  titleAr: ar("منحنيات جوميني لأربعة أنواع من الفولاذ نسبة الكربون فيها 0.45%"),
  descriptionAr: ar("الصلادة بمقياس روكويل C مقابل البعد عن الطرف المسقى بالمليمتر للفولاذات AISI 1045، 5145، 6165، 4145؛ يبيّن الشكل أثر عناصر السبائك في إبطاء هبوط الصلادة"),
  method: "Vector geometry of the printed figure: each curve path was sampled densely (cubic Beziers at 400 steps per segment), mapped through the axis calibration built from the tick marks on the same page, and resampled at evenly spaced arc-length stations. Checked against a 200-600 dpi render of the page. Uncertainty = max(tick residual, calibration-model difference) + half the stroke width, per axis.",
  x: {
    quantity: "distance",
    quantityAr: ar("المسافة من الطرف المسقى"),
    unit: "mm",
    calibration: "linear-lsq",
    ticks: [
      {"value": 0.0, "pt": 129.2, "labelled": true, "source": "frame", "label": "0", "usedForCalibration": true},
      {"value": 6.35, "pt": 150.51, "labelled": true, "source": "tick", "label": "6", "usedForCalibration": true},
      {"value": 12.7, "pt": 170.87, "labelled": true, "source": "tick", "label": "12", "usedForCalibration": true},
      {"value": 19.05, "pt": 191.22, "labelled": true, "source": "tick", "label": "18", "usedForCalibration": true},
      {"value": 25.4, "pt": 212.26, "labelled": true, "source": "tick", "label": "25", "usedForCalibration": true},
      {"value": 31.75, "pt": 233.3, "labelled": true, "source": "tick", "label": "31", "usedForCalibration": true},
      {"value": 38.1, "pt": 254.34, "labelled": true, "source": "tick", "label": "37", "usedForCalibration": true},
      {"value": 44.45, "pt": 275.38, "labelled": true, "source": "tick", "label": "43", "usedForCalibration": true},
      {"value": 50.8, "pt": 295.1, "labelled": true, "source": "frame", "label": "50", "usedForCalibration": true},
    ],
    maxCalibrationResidual: 0.16844,
    fit: {"unitsPerPt": 0.3054641, "valueAtPt0": -39.50025},
  },
  y: {
    quantity: "HRC",
    quantityAr: ar("الصلادة"),
    unit: "HRC",
    calibration: "linear-lsq",
    ticks: [
      {"value": 20, "pt": 542.8, "labelled": true, "source": "frame", "label": "20", "usedForCalibration": true},
      {"value": 30, "pt": 522.17, "labelled": true, "source": "tick", "label": "30", "usedForCalibration": true},
      {"value": 40, "pt": 502.47, "labelled": true, "source": "tick", "label": "40", "usedForCalibration": true},
      {"value": 50, "pt": 482.77, "labelled": true, "source": "tick", "label": "50", "usedForCalibration": true},
      {"value": 60, "pt": 463.06, "labelled": true, "source": "tick", "label": "60", "usedForCalibration": true},
      {"value": 70, "pt": 443.0, "labelled": true, "source": "frame", "label": "70", "usedForCalibration": true},
    ],
    maxCalibrationResidual: 0.18755,
    fit: {"unitsPerPt": -0.502827, "valueAtPt0": 292.74874},
  },
  uncertainty: {
    x: 0.347,
    y: 0.482,
    components: {"xTickResidual": 0.16844, "yTickResidual": 0.18755, "xModel": 0.16821, "yModel": 0.18676, "xStrokeHalfWidth": 0.179, "yStrokeHalfWidth": 0.29465},
  },
  curves: [
    {
      key: "1045",
      label: "AISI 1045",
      param: "AISI 1045",
      trend: "decreasing",
      points: [[3.68, 57.6], [6.22, 55.15], [8.31, 51.71], [9.99, 47.7], [11.42, 43.43], [12.75, 39.09], [14.19, 34.83], [15.98, 30.96], [18.4, 28.23], [21.22, 26.77], [24.1, 25.65], [27.02, 24.81], [29.96, 24.22], [32.9, 23.82], [35.86, 23.56], [38.82, 23.37], [41.77, 23.19], [44.73, 22.95], [47.68, 22.65], [50.64, 22.34]],
    },
    {
      key: "5145",
      label: "AISI 5145",
      param: "AISI 5145",
      trend: "decreasing",
      points: [[3.79, 61.07], [6.4, 61.02], [9.0, 60.7], [11.58, 60.09], [14.13, 59.19], [16.63, 58.02], [19.1, 56.61], [21.52, 55.01], [23.88, 53.21], [26.16, 51.11], [28.43, 49.01], [30.7, 46.9], [33.04, 44.99], [35.45, 43.38], [37.93, 42.02], [40.44, 40.89], [42.98, 39.92], [45.54, 39.06], [48.1, 38.26], [50.66, 37.46]],
    },
    {
      key: "6165",
      label: "AISI 6165",
      param: "AISI 6165",
      trend: "decreasing",
      points: [[3.74, 60.12], [6.32, 59.88], [8.89, 59.59], [11.46, 59.22], [14.02, 58.72], [16.57, 58.06], [19.1, 57.2], [21.59, 56.11], [24.0, 54.63], [26.24, 52.52], [28.47, 50.37], [30.75, 48.39], [33.11, 46.69], [35.56, 45.36], [38.05, 44.21], [40.55, 43.17], [43.07, 42.23], [45.6, 41.4], [48.14, 40.65], [50.68, 39.98]],
    },
    {
      key: "4145",
      label: "AISI 4145",
      param: "AISI 4145",
      trend: "decreasing",
      points: [[3.8, 62.04], [6.28, 61.92], [8.76, 61.79], [11.25, 61.65], [13.73, 61.48], [16.21, 61.3], [18.69, 61.09], [21.17, 60.83], [23.65, 60.53], [26.12, 60.16], [28.59, 59.7], [31.05, 59.07], [33.47, 58.16], [35.87, 57.1], [38.25, 55.96], [40.62, 54.74], [42.98, 53.44], [45.31, 52.05], [47.63, 50.58], [49.93, 49.01]],
    },
  ],
  notes: [
    "x labels 0, 6, 12, 18, 25, 31, 37, 43, 50 mm sit on equally spaced ticks and equal floor(k x 6.25), i.e. quarter inches converted with 25 mm per inch. Each labelled tick k is calibrated as the exact quarter inch k/4 in = k x 6.35 mm (4k sixteenths); tick.label keeps the printed text (see audit fig69-mm-labels).",
  ],
};
