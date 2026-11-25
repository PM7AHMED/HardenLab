// GENERATED from the book's vector figure (see `method`). Do not edit values by hand;
// disagreements with the book's text or tables belong in src/data/audit.ts.
import { ar } from '../../lib/arabicText';
import { bookRef, type DigitizedFigure, type CoolingRateMark } from '../types';

export const fig6_10b: DigitizedFigure = {
  id: "fig6_10b",
  figure: "6.10(b)",
  source: bookRef('figure', "Figure 6.10(b)", 116),
  provenance: 'book-figure',
  titleAr: ar("قطر القضيب مقابل موضع جوميني المكافئ للقضبان المستديرة المسقاة في الزيت"),
  descriptionAr: ar("الشكل نفسه للتبريد في زيت محرَّك تحريكًا خفيفًا: لكل موضع داخل القضيب يُقرأ موضع جوميني المكافئ، ويحمل المحور العلوي معدل التبريد عند 700 °C"),
  method: "Vector geometry of the printed figure: each curve path was sampled densely (cubic Beziers at 400 steps per segment), mapped through the axis calibration built from the tick marks on the same page, and resampled at evenly spaced arc-length stations. Checked against a 200-600 dpi render of the page. Uncertainty = max(tick residual, calibration-model difference) + half the stroke width, per axis.",
  x: {
    quantity: "J",
    quantityAr: ar("موضع جوميني"),
    unit: "1/16 in",
    calibration: "piecewise-linear",
    ticks: [
      {"value": 0, "pt": 121.2, "labelled": true, "source": "frame", "label": "0", "usedForCalibration": true},
      {"value": 1, "pt": 158.07, "labelled": true, "source": "grid", "label": "1", "usedForCalibration": true},
      {"value": 2, "pt": 229.98, "labelled": true, "source": "grid", "label": "2", "usedForCalibration": true},
      {"value": 3, "pt": 270.54, "labelled": true, "source": "grid", "label": "3", "usedForCalibration": true},
      {"value": 4, "pt": 290.85, "labelled": true, "source": "grid", "label": "4", "usedForCalibration": true},
      {"value": 5, "pt": 308.25, "labelled": true, "source": "grid", "label": "5", "usedForCalibration": true},
      {"value": 6, "pt": 322.28, "labelled": true, "source": "grid", "label": "6", "usedForCalibration": true},
      {"value": 7, "pt": 335.82, "labelled": true, "source": "grid", "label": "7", "usedForCalibration": true},
      {"value": 8, "pt": 346.94, "labelled": true, "source": "grid", "label": "8", "usedForCalibration": true},
      {"value": 9, "pt": 356.61, "labelled": true, "source": "grid", "label": "9", "usedForCalibration": true},
      {"value": 10, "pt": 367.18, "labelled": true, "source": "grid", "label": "10", "usedForCalibration": true},
      {"value": 11, "pt": 376.93, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 12, "pt": 383.95, "labelled": true, "source": "grid", "label": "12", "usedForCalibration": true},
      {"value": 13, "pt": 394.65, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 14, "pt": 402.94, "labelled": true, "source": "grid", "label": "14", "usedForCalibration": true},
      {"value": 15, "pt": 410.69, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 16, "pt": 417.0, "labelled": true, "source": "grid", "label": "16", "usedForCalibration": true},
      {"value": 17, "pt": 422.76, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 18, "pt": 428.34, "labelled": true, "source": "grid", "label": "18", "usedForCalibration": true},
      {"value": 19, "pt": 433.02, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 20, "pt": 438.24, "labelled": true, "source": "grid", "label": "20", "usedForCalibration": true},
      {"value": 22, "pt": 447.24, "labelled": false, "source": "grid", "usedForCalibration": false},
      {"value": 24, "pt": 455.34, "labelled": true, "source": "grid", "label": "24", "usedForCalibration": true},
      {"value": 28, "pt": 462.36, "labelled": false, "source": "grid", "usedForCalibration": false},
      {"value": 32, "pt": 469.92, "labelled": true, "source": "grid", "label": "32", "usedForCalibration": true},
      {"value": 40, "pt": 475.5, "labelled": false, "source": "grid", "usedForCalibration": false},
      {"value": 48, "pt": 486.8, "labelled": true, "source": "frame", "label": "48", "usedForCalibration": true},
    ],
    maxCalibrationResidual: 0.0,
  },
  y: {
    quantity: "D",
    quantityAr: ar("قطر القضيب"),
    unit: "in",
    calibration: "piecewise-linear",
    ticks: [
      {"value": 4, "pt": 418.6, "labelled": true, "source": "frame", "label": "4", "usedForCalibration": true},
      {"value": 3.8, "pt": 427.76, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 3.6, "pt": 437.7, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 3.4, "pt": 446.36, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 3.2, "pt": 454.58, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 3.0, "pt": 464.01, "labelled": true, "source": "grid", "label": "3", "usedForCalibration": true},
      {"value": 2.8, "pt": 471.95, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 2.6, "pt": 481.48, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 2.4, "pt": 489.43, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 2.2, "pt": 498.08, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 2.0, "pt": 506.91, "labelled": true, "source": "grid", "label": "2", "usedForCalibration": true},
      {"value": 1.8, "pt": 515.74, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 1.6, "pt": 524.66, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 1.4, "pt": 534.21, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 1.2, "pt": 542.49, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 1.0, "pt": 550.99, "labelled": true, "source": "grid", "label": "1", "usedForCalibration": true},
      {"value": 0.8, "pt": 559.61, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 0.6, "pt": 569.0, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 0.4, "pt": 577.29, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 0.2, "pt": 585.65, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 0, "pt": 593.8, "labelled": false, "source": "frame", "usedForCalibration": true},
    ],
    maxCalibrationResidual: 0.0,
  },
  uncertainty: {
    x: 0.1282,
    y: 0.0379,
    components: {"xTickResidual": 0.0, "yTickResidual": 0.0, "xModel": 0.0, "yModel": 0.02275, "xStrokeHalfWidth": 0.12821, "yStrokeHalfWidth": 0.01511},
    xAbove20: 2.5,
  },
  curves: [
    {
      key: "surface",
      label: "Surface",
      param: "surface",
      trend: "increasing",
      points: [[1.997, 0.799], [2.212, 0.88], [2.418, 0.985], [2.617, 1.102], [2.811, 1.228], [3.004, 1.362], [3.378, 1.487], [3.747, 1.61], [4.13, 1.743], [4.551, 1.88], [4.969, 2.018], [5.474, 2.159], [5.982, 2.304], [6.503, 2.455], [7.025, 2.614], [7.648, 2.75], [8.304, 2.906], [9.004, 3.062], [9.635, 3.207], [10.277, 3.374], [10.937, 3.537], [11.808, 3.688], [12.445, 3.838], [12.995, 4.001]],
    },
    {
      key: "r34",
      label: "3/4 Radius",
      param: "3/4 R",
      trend: "increasing",
      points: [[1.998, 0.607], [2.269, 0.617], [2.537, 0.664], [2.796, 0.739], [3.092, 0.838], [3.575, 0.959], [4.051, 1.093], [4.582, 1.239], [5.124, 1.395], [5.752, 1.537], [6.382, 1.689], [7.011, 1.85], [7.763, 2.015], [8.581, 2.183], [9.389, 2.357], [10.167, 2.544], [10.989, 2.715], [12.078, 2.893], [12.81, 3.077], [13.681, 3.253], [14.63, 3.449], [15.709, 3.636], [16.918, 3.808], [18.17, 3.999]],
    },
    {
      key: "r12",
      label: "1/2 Radius",
      param: "1/2 R",
      trend: "increasing",
      points: [[2.003, 0.471], [2.294, 0.488], [2.582, 0.533], [2.865, 0.602], [3.284, 0.682], [3.823, 0.777], [4.407, 0.894], [5.006, 1.025], [5.727, 1.17], [6.444, 1.328], [7.186, 1.483], [8.03, 1.638], [8.97, 1.808], [9.811, 1.986], [10.679, 2.169], [11.751, 2.362], [12.598, 2.575], [13.437, 2.763], [14.399, 2.981], [15.474, 3.176], [16.735, 3.394], [18.075, 3.606], [19.58, 3.793], [21.178, 3.997]],
    },
    {
      key: "centre",
      label: "Centre",
      param: "centre",
      trend: "increasing",
      points: [[2.0, 0.283], [2.31, 0.307], [2.616, 0.359], [2.917, 0.434], [3.424, 0.53], [4.001, 0.637], [4.661, 0.749], [5.379, 0.878], [6.168, 1.022], [6.961, 1.178], [7.895, 1.347], [8.938, 1.508], [9.888, 1.675], [10.876, 1.855], [12.115, 2.044], [12.963, 2.244], [13.996, 2.461], [15.1, 2.681], [16.447, 2.898], [17.885, 3.119], [19.514, 3.344], [21.252, 3.574], [23.063, 3.778], [25.896, 3.998]],
    },
  ],
  notes: [
    "Jominy axis is not linear. Piecewise-linear calibration through every labelled grid line (0-10, 12, 14, 16, 18, 20, 24, 32, 48) plus the unlabelled integer lines 11-19. Lines at 1.5, 22, 28, 40 are inferred (one unlabelled line splits each labelled interval above 20) and not used. Labels 24 and 32 fall between two grid lines; they are assigned to the left line of each pair (455.3/469.9 pt in (b)), consistent with the +2.5..+3.5 pt rightward drift of labels 20, 24, 32 and with the one-line-per-interval pattern. The alternative assignment would move points above J = 20 by up to about 2 sixteenths.",
  ],
};

/** quench medium of this panel */
export const fig6_10bMedium = "oil" as const;

/**
 * Top scale of the figure: cooling rate (°C/s at 700 °C) printed above Jominy positions.
 * Label centre = text baseline - 2.3 pt (offset measured on the 7 labels that coincide with grid lines, spread +/-0.35 pt).
 */
export const fig6_10bCoolingRateScale: readonly CoolingRateMark[] = [
  {"rateCPerS": 270, "pt": 157.8, "J": 0.99, "JUncertainty": 0.01},
  {"rateCPerS": 170, "pt": 230.05, "J": 2.0, "JUncertainty": 0.01},
  {"rateCPerS": 70, "pt": 291.01, "J": 4.01, "JUncertainty": 0.02},
  {"rateCPerS": 30, "pt": 322.22, "J": 6.0, "JUncertainty": 0.03},
  {"rateCPerS": 15, "pt": 356.51, "J": 8.99, "JUncertainty": 0.04},
  {"rateCPerS": 9, "pt": 384.06, "J": 12.01, "JUncertainty": 0.05},
  {"rateCPerS": 6, "pt": 410.08, "J": 14.92, "JUncertainty": 0.06},
  {"rateCPerS": 4, "pt": 438.86, "J": 20.14, "JUncertainty": 0.08},
  {"rateCPerS": 2, "pt": 483.86, "J": 45.21, "JUncertainty": 2.83},
];
