// GENERATED from the book's vector figure (see `method`). Do not edit values by hand;
// disagreements with the book's text or tables belong in src/data/audit.ts.
import { ar } from '../../lib/arabicText';
import { bookRef, type DigitizedFigure, type CoolingRateMark } from '../types';

export const fig6_10a: DigitizedFigure = {
  id: "fig6_10a",
  figure: "6.10(a)",
  source: bookRef('figure', "Figure 6.10(a)", 116),
  provenance: 'book-figure',
  titleAr: ar("قطر القضيب مقابل موضع جوميني المكافئ للقضبان المستديرة المسقاة في الماء"),
  descriptionAr: ar("لكل موضع داخل قضيب مستدير مسقى في ماء محرَّك تحريكًا خفيفًا (السطح، ثلاثة أرباع نصف القطر، منتصف نصف القطر، المركز) يعطي الشكل موضع جوميني الذي يبرد بالمعدل نفسه، ويحمل المحور العلوي معدل التبريد عند 700 °C"),
  method: "Vector geometry of the printed figure: each curve path was sampled densely (cubic Beziers at 400 steps per segment), mapped through the axis calibration built from the tick marks on the same page, and resampled at evenly spaced arc-length stations. Checked against a 200-600 dpi render of the page. Uncertainty = max(tick residual, calibration-model difference) + half the stroke width, per axis.",
  x: {
    quantity: "J",
    quantityAr: ar("موضع جوميني"),
    unit: "1/16 in",
    calibration: "piecewise-linear",
    ticks: [
      {"value": 0, "pt": 130.9, "labelled": true, "source": "frame", "label": "0", "usedForCalibration": true},
      {"value": 1, "pt": 167.74, "labelled": true, "source": "grid", "label": "1", "usedForCalibration": true},
      {"value": 1.5, "pt": 203.8, "labelled": false, "source": "grid", "usedForCalibration": false},
      {"value": 2, "pt": 239.62, "labelled": true, "source": "grid", "label": "2", "usedForCalibration": true},
      {"value": 3, "pt": 280.18, "labelled": true, "source": "grid", "label": "3", "usedForCalibration": true},
      {"value": 4, "pt": 300.48, "labelled": true, "source": "grid", "label": "4", "usedForCalibration": true},
      {"value": 5, "pt": 317.89, "labelled": true, "source": "grid", "label": "5", "usedForCalibration": true},
      {"value": 6, "pt": 331.91, "labelled": true, "source": "grid", "label": "6", "usedForCalibration": true},
      {"value": 7, "pt": 345.45, "labelled": true, "source": "grid", "label": "7", "usedForCalibration": true},
      {"value": 8, "pt": 356.57, "labelled": true, "source": "grid", "label": "8", "usedForCalibration": true},
      {"value": 9, "pt": 366.24, "labelled": true, "source": "grid", "label": "9", "usedForCalibration": true},
      {"value": 10, "pt": 376.8, "labelled": true, "source": "grid", "label": "10", "usedForCalibration": true},
      {"value": 11, "pt": 386.54, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 12, "pt": 393.56, "labelled": true, "source": "grid", "label": "12", "usedForCalibration": true},
      {"value": 13, "pt": 404.26, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 14, "pt": 412.56, "labelled": true, "source": "grid", "label": "14", "usedForCalibration": true},
      {"value": 15, "pt": 420.3, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 16, "pt": 426.61, "labelled": true, "source": "grid", "label": "16", "usedForCalibration": true},
      {"value": 17, "pt": 432.37, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 18, "pt": 437.95, "labelled": true, "source": "grid", "label": "18", "usedForCalibration": true},
      {"value": 19, "pt": 442.63, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 20, "pt": 447.85, "labelled": true, "source": "grid", "label": "20", "usedForCalibration": true},
      {"value": 22, "pt": 456.84, "labelled": false, "source": "grid", "usedForCalibration": false},
      {"value": 24, "pt": 464.94, "labelled": true, "source": "grid", "label": "24", "usedForCalibration": true},
      {"value": 28, "pt": 471.96, "labelled": false, "source": "grid", "usedForCalibration": false},
      {"value": 32, "pt": 479.52, "labelled": true, "source": "grid", "label": "32", "usedForCalibration": true},
      {"value": 40, "pt": 485.1, "labelled": false, "source": "grid", "usedForCalibration": false},
      {"value": 48, "pt": 496.4, "labelled": true, "source": "frame", "label": "48", "usedForCalibration": true},
    ],
    maxCalibrationResidual: 0.0,
  },
  y: {
    quantity: "D",
    quantityAr: ar("قطر القضيب"),
    unit: "in",
    calibration: "piecewise-linear",
    ticks: [
      {"value": 4, "pt": 143.1, "labelled": true, "source": "frame", "label": "4", "usedForCalibration": true},
      {"value": 3.8, "pt": 152.33, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 3.6, "pt": 162.27, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 3.4, "pt": 170.93, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 3.2, "pt": 179.15, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 3.0, "pt": 188.58, "labelled": true, "source": "grid", "label": "3", "usedForCalibration": true},
      {"value": 2.8, "pt": 196.52, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 2.6, "pt": 206.06, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 2.4, "pt": 214.0, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 2.2, "pt": 222.65, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 2.0, "pt": 231.48, "labelled": true, "source": "grid", "label": "2", "usedForCalibration": true},
      {"value": 1.8, "pt": 240.31, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 1.6, "pt": 249.23, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 1.4, "pt": 258.78, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 1.2, "pt": 267.07, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 1.0, "pt": 275.56, "labelled": true, "source": "grid", "label": "1", "usedForCalibration": true},
      {"value": 0.8, "pt": 284.18, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 0.6, "pt": 293.57, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 0.4, "pt": 301.86, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 0.2, "pt": 310.22, "labelled": false, "source": "grid", "usedForCalibration": true},
      {"value": 0, "pt": 318.3, "labelled": false, "source": "frame", "usedForCalibration": true},
    ],
    maxCalibrationResidual: 0.0,
  },
  uncertainty: {
    x: 0.1282,
    y: 0.0392,
    components: {"xTickResidual": 0.0, "yTickResidual": 0.0, "xModel": 0.0, "yModel": 0.02406, "xStrokeHalfWidth": 0.12821, "yStrokeHalfWidth": 0.01511},
    xAbove20: 2.5,
  },
  curves: [
    {
      key: "surface",
      label: "Surface",
      param: "surface",
      trend: "increasing",
      points: [[1.01, 1.981], [1.078, 2.029], [1.143, 2.087], [1.205, 2.154], [1.265, 2.226], [1.323, 2.303], [1.379, 2.385], [1.433, 2.475], [1.486, 2.57], [1.538, 2.656], [1.588, 2.738], [1.637, 2.826], [1.686, 2.929], [1.733, 3.028], [1.779, 3.116], [1.824, 3.207], [1.868, 3.312], [1.912, 3.416], [1.954, 3.518], [1.996, 3.617], [2.064, 3.708], [2.134, 3.799], [2.202, 3.898], [2.268, 3.998]],
    },
    {
      key: "r34",
      label: "3/4 Radius",
      param: "3/4 R",
      trend: "increasing",
      points: [[1.013, 0.816], [1.166, 0.812], [1.319, 0.826], [1.471, 0.857], [1.621, 0.907], [1.769, 0.975], [1.913, 1.061], [2.095, 1.164], [2.336, 1.284], [2.57, 1.418], [2.794, 1.547], [3.02, 1.693], [3.433, 1.854], [3.83, 2.024], [4.245, 2.202], [4.67, 2.39], [5.096, 2.601], [5.588, 2.781], [6.074, 2.996], [6.565, 3.183], [7.051, 3.397], [7.613, 3.606], [8.176, 3.792], [8.767, 3.995]],
    },
    {
      key: "r12",
      label: "1/2 Radius",
      param: "1/2 R",
      trend: "increasing",
      points: [[1.008, 0.61], [1.184, 0.607], [1.36, 0.623], [1.535, 0.655], [1.708, 0.706], [1.878, 0.773], [2.081, 0.86], [2.372, 0.967], [2.656, 1.09], [2.933, 1.229], [3.404, 1.383], [3.927, 1.53], [4.506, 1.69], [5.1, 1.864], [5.791, 2.049], [6.476, 2.242], [7.178, 2.451], [7.966, 2.667], [8.838, 2.877], [9.629, 3.101], [10.414, 3.326], [11.284, 3.562], [12.228, 3.772], [12.906, 3.995]],
    },
    {
      key: "centre",
      label: "Centre",
      param: "centre",
      trend: "increasing",
      points: [[1.013, 0.487], [1.209, 0.456], [1.406, 0.458], [1.603, 0.489], [1.798, 0.543], [1.99, 0.617], [2.319, 0.7], [2.649, 0.799], [2.974, 0.921], [3.584, 1.059], [4.24, 1.211], [4.947, 1.381], [5.785, 1.544], [6.624, 1.728], [7.535, 1.929], [8.578, 2.138], [9.608, 2.357], [10.63, 2.6], [11.918, 2.812], [12.867, 3.058], [13.993, 3.29], [15.269, 3.539], [16.819, 3.762], [18.545, 3.993]],
    },
  ],
  notes: [
    "Jominy axis is not linear. Piecewise-linear calibration through every labelled grid line (0-10, 12, 14, 16, 18, 20, 24, 32, 48) plus the unlabelled integer lines 11-19. Lines at 1.5, 22, 28, 40 are inferred (one unlabelled line splits each labelled interval above 20) and not used. Labels 24 and 32 fall between two grid lines; they are assigned to the left line of each pair (464.9/479.5 pt in (a)), consistent with the +2.5..+3.5 pt rightward drift of labels 20, 24, 32 and with the one-line-per-interval pattern. The alternative assignment would move points above J = 20 by up to about 2 sixteenths.",
  ],
};

/** quench medium of this panel */
export const fig6_10aMedium = "water" as const;

/**
 * Top scale of the figure: cooling rate (°C/s at 700 °C) printed above Jominy positions.
 * Label centre = text baseline - 2.3 pt (offset measured on the 7 labels that coincide with grid lines, spread +/-0.35 pt).
 */
export const fig6_10aCoolingRateScale: readonly CoolingRateMark[] = [
  {"rateCPerS": 270, "pt": 167.46, "J": 0.99, "JUncertainty": 0.01},
  {"rateCPerS": 170, "pt": 239.7, "J": 2.0, "JUncertainty": 0.01},
  {"rateCPerS": 70, "pt": 300.64, "J": 4.01, "JUncertainty": 0.02},
  {"rateCPerS": 30, "pt": 331.85, "J": 6.0, "JUncertainty": 0.03},
  {"rateCPerS": 15, "pt": 366.13, "J": 8.99, "JUncertainty": 0.04},
  {"rateCPerS": 9, "pt": 393.68, "J": 12.01, "JUncertainty": 0.05},
  {"rateCPerS": 6, "pt": 419.69, "J": 14.92, "JUncertainty": 0.06},
  {"rateCPerS": 4, "pt": 448.46, "J": 20.14, "JUncertainty": 0.08},
  {"rateCPerS": 2, "pt": 493.45, "J": 45.21, "JUncertainty": 2.83},
];
