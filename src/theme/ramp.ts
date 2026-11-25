/**
 * Hardness ramp of the 'Quench gradient' identity (CLAUDE.md): indigo at 65 HRC, teal at 45 HRC,
 * sand at 20 HRC, interpolated in OKLCH. Used everywhere a hardness is drawn. Presentation only.
 */

export const RAMP_STOPS = [
  { hrc: 65, hex: '#2E2A7A' }, // indigo
  { hrc: 45, hex: '#1E9A8A' }, // teal
  { hrc: 20, hex: '#D8B36A' }, // sand
] as const;

/** colour of the 50% martensite line (always dashed) */
export const HALF_MARTENSITE_COLOR = '#2E2A7A';

type Rgb = [number, number, number];
type Lch = [number, number, number];

const hexToRgb = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255) as Rgb;
};

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function rgbToOklch([r, g, b]: Rgb): Lch {
  const [lr, lg, lb] = [toLinear(r), toLinear(g), toLinear(b)];
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), (Math.atan2(B, A) * 180) / Math.PI];
}

function oklchToRgb([L, C, h]: Lch): Rgb {
  const A = C * Math.cos((h * Math.PI) / 180);
  const B = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const b = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  return [r, g, b].map((c) => Math.min(1, Math.max(0, toGamma(c)))) as Rgb;
}

const rgbToHex = (rgb: Rgb) => '#' + rgb.map((c) => Math.round(c * 255).toString(16).padStart(2, '0')).join('').toUpperCase();

const LCH_STOPS = RAMP_STOPS.map((s) => ({ hrc: s.hrc, lch: rgbToOklch(hexToRgb(s.hex)) }));

/** Colour of a hardness value on the ramp (clamped to 20-65 HRC). */
export function hardnessColor(hrc: number): string {
  const top = LCH_STOPS[0]!;
  const bottom = LCH_STOPS[LCH_STOPS.length - 1]!;
  if (!Number.isFinite(hrc)) return RAMP_STOPS[RAMP_STOPS.length - 1]!.hex;
  const v = Math.min(top.hrc, Math.max(bottom.hrc, hrc));
  for (let i = 0; i < LCH_STOPS.length - 1; i++) {
    const a = LCH_STOPS[i]!;
    const b = LCH_STOPS[i + 1]!;
    if (v <= a.hrc && v >= b.hrc) {
      const t = (a.hrc - v) / (a.hrc - b.hrc);
      let dh = b.lch[2] - a.lch[2];
      if (dh > 180) dh -= 360;
      if (dh < -180) dh += 360;
      return rgbToHex(oklchToRgb([a.lch[0] + t * (b.lch[0] - a.lch[0]), a.lch[1] + t * (b.lch[1] - a.lch[1]), a.lch[2] + t * dh]));
    }
  }
  return RAMP_STOPS[0].hex;
}
