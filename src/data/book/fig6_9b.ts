// GENERATED from the book's vector figure (see `method`). Do not edit values by hand;
// disagreements with the book's text or tables belong in src/data/audit.ts.
import { ar } from '../../lib/arabicText';
import { bookRef, type DigitizedFigure } from '../types';

export const fig6_9b: DigitizedFigure = {
  id: "fig6_9b",
  figure: "6.9(b)",
  source: bookRef('figure', "Figure 6.9(b)", 115),
  provenance: 'book-figure',
  titleAr: ar("نطاق قابلية التصليد للفولاذ AISI 4145H"),
  descriptionAr: ar("الحدّان الأعلى والأدنى لنطاق قابلية التصليد؛ تقع منحنيات جوميني لكل صبّات هذه الرتبة بين الحدّين"),
  method: "Vector geometry of the printed figure: each curve path was sampled densely (cubic Beziers at 400 steps per segment), mapped through the axis calibration built from the tick marks on the same page, and resampled at evenly spaced arc-length stations. Checked against a 200-600 dpi render of the page. Uncertainty = max(tick residual, calibration-model difference) + half the stroke width, per axis.",
  x: {
    quantity: "distance",
    quantityAr: ar("المسافة من الطرف المسقى"),
    unit: "mm",
    calibration: "linear-lsq",
    ticks: [
      {"value": 0.0, "pt": 331.1, "labelled": true, "source": "frame", "label": "0", "usedForCalibration": true},
      {"value": 6.35, "pt": 352.39, "labelled": true, "source": "tick", "label": "6", "usedForCalibration": true},
      {"value": 12.7, "pt": 372.74, "labelled": true, "source": "tick", "label": "12", "usedForCalibration": true},
      {"value": 19.05, "pt": 393.1, "labelled": true, "source": "tick", "label": "18", "usedForCalibration": true},
      {"value": 25.4, "pt": 414.14, "labelled": true, "source": "tick", "label": "25", "usedForCalibration": true},
      {"value": 31.75, "pt": 435.18, "labelled": true, "source": "tick", "label": "31", "usedForCalibration": true},
      {"value": 38.1, "pt": 456.22, "labelled": true, "source": "tick", "label": "37", "usedForCalibration": true},
      {"value": 44.45, "pt": 477.26, "labelled": true, "source": "tick", "label": "43", "usedForCalibration": true},
      {"value": 50.8, "pt": 497.0, "labelled": true, "source": "frame", "label": "50", "usedForCalibration": true},
    ],
    maxCalibrationResidual: 0.16713,
    fit: {"unitsPerPt": 0.3054594, "valueAtPt0": -101.16644},
  },
  y: {
    quantity: "HRC",
    quantityAr: ar("الصلادة"),
    unit: "HRC",
    calibration: "linear-lsq",
    ticks: [
      {"value": 20, "pt": 541.5, "labelled": true, "source": "frame", "label": "20", "usedForCalibration": true},
      {"value": 30, "pt": 520.92, "labelled": true, "source": "tick", "label": "30", "usedForCalibration": true},
      {"value": 40, "pt": 501.21, "labelled": true, "source": "tick", "label": "40", "usedForCalibration": true},
      {"value": 50, "pt": 481.51, "labelled": true, "source": "tick", "label": "50", "usedForCalibration": true},
      {"value": 60, "pt": 461.81, "labelled": true, "source": "tick", "label": "60", "usedForCalibration": true},
      {"value": 70, "pt": 441.7, "labelled": true, "source": "frame", "label": "70", "usedForCalibration": true},
    ],
    maxCalibrationResidual: 0.17743,
    fit: {"unitsPerPt": -0.5028293, "valueAtPt0": 292.11126},
  },
  uncertainty: {
    x: 0.346,
    y: 0.472,
    components: {"xTickResidual": 0.16713, "yTickResidual": 0.17743, "xModel": 0.16567, "yModel": 0.12379, "xStrokeHalfWidth": 0.179, "yStrokeHalfWidth": 0.29465},
  },
  curves: [
    {
      key: "upper",
      label: "4145H upper limit",
      param: "upper",
      trend: "decreasing",
      points: [[1.2, 62.77], [3.82, 62.79], [6.43, 62.71], [9.04, 62.51], [11.64, 62.18], [14.24, 61.74], [16.83, 61.19], [19.42, 60.54], [21.99, 59.76], [24.55, 58.95], [27.12, 58.19], [29.71, 57.52], [32.3, 56.97], [34.9, 56.58], [37.51, 56.37], [40.12, 56.19], [42.73, 56.05], [45.34, 55.97], [47.96, 55.96], [50.57, 56.05]],
    },
    {
      key: "lower",
      label: "4145H lower limit",
      param: "lower",
      trend: "decreasing",
      points: [[1.08, 56.17], [3.77, 55.54], [6.44, 54.7], [9.09, 53.67], [11.71, 52.47], [14.3, 51.11], [16.86, 49.59], [19.37, 47.88], [21.77, 45.81], [24.2, 43.78], [26.66, 41.87], [29.16, 40.14], [31.74, 38.7], [34.39, 37.73], [37.08, 37.04], [39.78, 36.56], [42.49, 36.27], [45.21, 36.14], [47.93, 36.17], [50.64, 36.34]],
    },
  ],
  notes: [
    "Same x axis construction as Fig 6.9(a). The hatched band between the limits is not digitized.",
  ],
};
