// The etched-sections schematic (Figure 6.5, p.111): each size label sits under its own disc, in the book's
// order along the reading direction (right to left), and the 1 in disc is the one with 50% martensite at its centre.
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { EtchedSections, etchedLayout } from './EtchedSections';

const html = renderToString(<EtchedSections />);
const groups = [...html.matchAll(/<g data-diameter-in="([\d.]+)">([\s\S]*?)<\/g>/g)].map(([, d, body]) => {
  const disc = body!.match(/<circle data-disc="true" cx="([\d.]+)" cy="[\d.]+" r="([\d.]+)"/)!;
  const label = body!.match(/<text data-label="true" x="([\d.]+)"[^>]*>([^<]*)<\/text>/)!;
  return {
    d: Number(d),
    cx: Number(disc[1]),
    r: Number(disc[2]),
    labelX: Number(label[1]),
    label: label[2]!.replace(/[⁦⁩]/g, ''),
    halfAtCentre: body!.includes('data-half-at-centre'),
  };
});

describe('etched-sections schematic', () => {
  it('draws the four bars of the book in its order: 1/2, 3/4, 1, 1 1/2 in', () => {
    expect(groups.map((g) => g.d)).toEqual([0.5, 0.75, 1, 1.5]);
  });

  it.each([
    [0.5, '0.5 in'],
    [0.75, '0.75 in'],
    [1, '1 in'],
    [1.5, '1.5 in'],
  ])('the label of the %s in disc names that diameter and is centred under it', (d, text) => {
    const g = groups.find((x) => x.d === d)!;
    expect(g.label).toBe(text);
    expect(g.labelX).toBe(g.cx);
    // the disc size matches the label (same scale for every bar)
    expect(g.r / d).toBeCloseTo(groups[0]!.r / groups[0]!.d, 9);
  });

  it('runs in the reading direction of the page: the first bar is on the right', () => {
    const xs = groups.map((g) => g.cx);
    for (let i = 1; i < xs.length; i++) expect(xs[i]!).toBeLessThan(xs[i - 1]!);
    const { W } = etchedLayout();
    expect(xs[0]!).toBeGreaterThan(W / 2);
  });

  it('only the 1 in bar shows 50% martensite at its centre', () => {
    expect(groups.filter((g) => g.halfAtCentre).map((g) => g.d)).toEqual([1]);
  });

  it('neighbouring labels do not overlap', () => {
    const sorted = [...groups].sort((a, b) => a.cx - b.cx);
    // 11 px mono digits are about 6.6 px wide
    for (let i = 1; i < sorted.length; i++) {
      const half = (s: string) => (s.length * 6.6) / 2;
      expect(sorted[i]!.cx - half(sorted[i]!.label)).toBeGreaterThan(sorted[i - 1]!.cx + half(sorted[i - 1]!.label));
    }
  });
});
