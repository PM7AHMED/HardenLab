// Bar-section scene layout: the camera sees everything at every diameter (no near-plane clipping), the bar
// always rests in its V-blocks, and the ruler keeps its true 1 in length.
import { describe, expect, it } from 'vitest';
import { allInView, AXIS_Y_PER_R, boundingSphere, caseGeom, contentPoints, fitCamera, sceneLayout, VBLOCK } from './layout';

const DIAMETERS = [0.28, 0.5, 1, 2, 3, 3.3, 4];
const ASPECTS = [980 / 478, 1530 / 478, 610 / 478, 1.3];
/** single, compare media (same diameter twice), compare diameters (each against 2.5 in and against 4 in) */
const MODES: [string, (D: number) => number[]][] = [
  ['single', (D) => [D]],
  ['media', (D) => [D, D]],
  ['diameters 2.5', (D) => [D, 2.5]],
  ['diameters 4', (D) => [4, D]],
];

describe('bar scene camera', () => {
  for (const [mode, ds] of MODES)
    it.each(DIAMETERS)(`${mode}: D = %s in, everything in view and in front of the near plane`, (D) => {
      const layout = sceneLayout(ds(D).map((d) => d / 2));
      const pts = contentPoints(layout);
      const sphere = boundingSphere(pts);
      for (const aspect of ASPECTS) {
        const fit = fitCamera(sphere, aspect, pts);
        expect(fit.distance).toBeLessThanOrEqual(fitCamera(sphere, aspect).distance + 1e-9);
        expect(fit.distance - sphere.r).toBeGreaterThan(fit.near); // the camera is outside the sphere
        expect(fit.near).toBeGreaterThanOrEqual(0.02);
        expect(allInView(pts, fit, aspect)).toBe(true);
        // orbiting keeps the distance, so the near plane never reaches the content either
        for (const k of [0, 1, 2]) {
          const p = [...fit.target] as [number, number, number];
          p[k] = p[k]! + fit.distance * (k === 1 ? 0.9 : -0.9);
          expect(Math.hypot(...p.map((x, i) => x - sphere.c[i]!)) - sphere.r).toBeGreaterThan(fit.near);
        }
      }
    });
});

describe('V-block stand', () => {
  it.each(DIAMETERS)('D = %s in: the bar touches both faces of the 90° notch', (D) => {
    const g = caseGeom(D / 2);
    const apexY = (VBLOCK.height - VBLOCK.notchDepth) * g.R;
    // distance from the axis to each 45° face through the apex equals R
    const dist = Math.abs(g.axisY - apexY) * Math.SQRT1_2;
    expect(dist).toBeCloseTo(g.R, 9);
    // contact points lie inside the notch (below the block top, within its width)
    const contactY = g.axisY - g.R * Math.SQRT1_2;
    expect(contactY).toBeLessThan(VBLOCK.height * g.R);
    expect(g.R * Math.SQRT1_2).toBeLessThan(VBLOCK.notchDepth * g.R);
    expect(g.axisY).toBeCloseTo(AXIS_Y_PER_R * g.R, 12);
  });
  it('the ruler stays 1 in long at every diameter, outside every bar', () => {
    for (const D of DIAMETERS) {
      const l = sceneLayout([D / 2, 2]);
      const left = Math.min(...l.cases.map((c) => c.x - c.g.R - c.g.leader));
      expect(l.ruler[0] + 1).toBeLessThan(left);
    }
  });
});
