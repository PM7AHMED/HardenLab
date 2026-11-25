import { describe, expect, it } from 'vitest';
import { BAND_EDGE_HRC, bandCheck, bandSamples } from './band';
import { mmToInches } from './units';

describe('4145H band, Figure 6.9(b)', () => {
  const x = mmToInches(25.4);
  it('places a reading inside, outside or on the edge', () => {
    const c = bandCheck(x, 50);
    expect(c.status).toBe('inside');
    expect(c.lower.value!).toBeLessThan(50);
    expect(c.upper.value!).toBeGreaterThan(50);
    expect(bandCheck(x, c.upper.value! + 3).status).toBe('above');
    expect(bandCheck(x, c.lower.value! - 3).status).toBe('below');
    expect(bandCheck(x, c.upper.value! + BAND_EDGE_HRC / 2).status).toBe('edge');
    expect(c.provenance.map((p) => p.badge)).toEqual(['computed', 'book-figure']);
  });
  it('never extrapolates beyond the drawn limits', () => {
    expect(bandCheck(mmToInches(0.5), 60).status).toBe('not-covered');
    expect(bandCheck(mmToInches(60), 40).status).toBe('not-covered');
  });
  it('samples the band for drawing (lower below upper)', () => {
    const s = bandSamples();
    expect(s.length).toBeGreaterThan(12);
    for (const p of s) expect(p.lower).toBeLessThan(p.upper);
  });
});
