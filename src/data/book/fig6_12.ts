// GENERATED from the book's vector figure (see `method`). Do not edit values by hand;
// disagreements with the book's text or tables belong in src/data/audit.ts.
import { ar } from '../../lib/arabicText';
import { bookRef, type DigitizedFigure } from '../types';

export const fig6_12: DigitizedFigure = {
  id: "fig6_12",
  figure: "6.12",
  source: bookRef('figure', "Figure 6.12", 117),
  provenance: 'book-figure',
  titleAr: ar("معاملات الضرب لعناصر السبائك بدلالة النسبة الوزنية"),
  descriptionAr: ar("معامل الضرب F لكل من Mn، Cr، Mo، Si، Ni على كامل المدى المرسوم؛ يُضرب القطر الأساسي في معاملات العناصر للحصول على القطر الحرج المثالي"),
  method: "Vector geometry of the printed figure: each curve path was sampled densely (cubic Beziers at 400 steps per segment), mapped through the axis calibration built from the tick marks on the same page, and resampled at evenly spaced arc-length stations. Checked against a 200-600 dpi render of the page. Uncertainty = max(tick residual, calibration-model difference) + half the stroke width, per axis.",
  x: {
    quantity: "wt",
    quantityAr: ar("نسبة العنصر"),
    unit: "wt%",
    calibration: "linear-lsq",
    ticks: [
      {"value": 0.4, "pt": 230.6, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 0.8, "pt": 256.09, "labelled": true, "source": "grid", "label": "0.80", "usedForCalibration": true},
      {"value": 1.2, "pt": 281.58, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 1.6, "pt": 307.08, "labelled": true, "source": "grid", "label": "1.60", "usedForCalibration": true},
      {"value": 2.0, "pt": 332.57, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 2.4, "pt": 358.06, "labelled": true, "source": "grid", "label": "2.40", "usedForCalibration": true},
      {"value": 2.8, "pt": 383.55, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 3.2, "pt": 409.04, "labelled": true, "source": "grid", "label": "3.20", "usedForCalibration": true},
      {"value": 3.6, "pt": 434.53, "labelled": true, "source": "grid", "label": "3.60", "usedForCalibration": true},
    ],
    maxCalibrationResidual: 8e-05,
    fit: {"unitsPerPt": 0.0156915, "valueAtPt0": -3.21847},
  },
  y: {
    quantity: "F",
    quantityAr: ar("معامل الضرب"),
    unit: "-",
    calibration: "linear-lsq",
    ticks: [
      {"value": 3.8, "pt": 458.76, "labelled": true, "source": "frame", "label": "3.80", "usedForCalibration": true},
      {"value": 3.4, "pt": 483.83, "labelled": true, "source": "tick", "label": "3.40", "usedForCalibration": true},
      {"value": 3.0, "pt": 509.08, "labelled": true, "source": "tick", "label": "3.00", "usedForCalibration": true},
      {"value": 2.6, "pt": 534.33, "labelled": true, "source": "tick", "label": "2.60", "usedForCalibration": true},
      {"value": 2.2, "pt": 559.59, "labelled": true, "source": "tick", "label": "2.20", "usedForCalibration": true},
      {"value": 1.8, "pt": 584.84, "labelled": true, "source": "tick", "label": "1.80", "usedForCalibration": true},
      {"value": 1.4, "pt": 610.09, "labelled": true, "source": "tick", "label": "1.40", "usedForCalibration": true},
      {"value": 1.0, "pt": 636.19, "labelled": true, "source": "frame", "label": "1.00", "usedForCalibration": true},
    ],
    maxCalibrationResidual: 0.00826,
    fit: {"unitsPerPt": -0.0158052, "valueAtPt0": 11.04682},
  },
  uncertainty: {
    x: 0.0095,
    y: 0.0177,
    components: {"xTickResidual": 8e-05, "yTickResidual": 0.00826, "xModel": 8e-05, "yModel": 0.00816, "xStrokeHalfWidth": 0.00941, "yStrokeHalfWidth": 0.00948},
  },
  curves: [
    {
      key: "Mn",
      label: "Mn",
      param: "Mn",
      trend: "increasing",
      points: [[-0.009, 0.995], [0.056, 1.21], [0.121, 1.426], [0.185, 1.641], [0.25, 1.856], [0.315, 2.072], [0.38, 2.287], [0.445, 2.503], [0.51, 2.718], [0.575, 2.933], [0.64, 3.149], [0.705, 3.364], [0.77, 3.579], [0.835, 3.795]],
    },
    {
      key: "Cr",
      label: "Cr",
      param: "Cr",
      trend: "increasing",
      points: [[-0.008, 0.999], [0.093, 1.199], [0.194, 1.399], [0.296, 1.599], [0.397, 1.799], [0.498, 1.999], [0.6, 2.199], [0.701, 2.399], [0.803, 2.599], [0.904, 2.799], [1.005, 2.999], [1.107, 3.199], [1.208, 3.399], [1.31, 3.599]],
    },
    {
      key: "Mo",
      label: "Mo",
      param: "Mo",
      trend: "increasing",
      points: [[-0.008, 0.999], [0.032, 1.118], [0.073, 1.236], [0.113, 1.354], [0.154, 1.472], [0.194, 1.59], [0.235, 1.709], [0.276, 1.827], [0.316, 1.945], [0.357, 2.063], [0.397, 2.181], [0.438, 2.3], [0.478, 2.418], [0.519, 2.536]],
    },
    {
      key: "Si",
      label: "Si",
      param: "Si",
      trend: "increasing",
      points: [[-0.011, 0.996], [0.139, 1.098], [0.289, 1.2], [0.439, 1.303], [0.589, 1.405], [0.739, 1.507], [0.889, 1.609], [1.038, 1.711], [1.188, 1.813], [1.338, 1.916], [1.488, 2.018], [1.638, 2.12], [1.788, 2.222], [1.938, 2.324]],
    },
    {
      key: "Ni",
      label: "Ni",
      param: "Ni",
      trend: "increasing",
      points: [[-0.011, 0.996], [0.289, 1.14], [0.598, 1.262], [0.909, 1.377], [1.22, 1.495], [1.528, 1.619], [1.831, 1.755], [2.127, 1.906], [2.414, 2.075], [2.685, 2.267], [2.937, 2.484], [3.162, 2.73], [3.351, 3.004], [3.499, 3.303]],
    },
  ],
  notes: [
    "Mn, Cr, Mo and Si are straight lines in the vector drawing; Ni is a single cubic curve.",
    "The Mn line leaves the plot through the top frame (F = 3.80) at about 0.84 wt%; nothing is drawn beyond it.",
  ],
};
