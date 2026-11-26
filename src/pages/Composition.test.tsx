// Composition page (server render): the receipt's total is the engine's DI, the examples open their audit notes,
// and B/Co/V show the partial product with the book's direction.
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import { idealDiameter } from '../lib/composition';
import { COMPOSITION_EXAMPLES } from '../state/compositionExamples';
import { emptyAmounts, noPresence, useCompositionStore } from '../state/compositionStore';
import { Composition } from './Composition';

const render = () => {
  Object.assign(useCompositionStore.getInitialState(), useCompositionStore.getState());
  return renderToString(<Composition />);
};

beforeEach(() => useCompositionStore.setState({ C: 0.4, grainSize: 8, amounts: { ...emptyAmounts(), Mn: 0.8 }, present: noPresence(), quenchKey: '0.35' }));

describe('composition page', () => {
  it('the total shown is idealDiameter()', () => {
    const html = render();
    const di = idealDiameter({ C: 0.4, Mn: 0.8 }, 8).value!;
    expect(html).toContain(`data-total="${di}"`);
    expect(html).toContain('data-line="base"');
    expect(html).toContain('data-line="Mn"');
  });

  it.each(COMPOSITION_EXAMPLES.map((e) => [e.id, e] as const))('example %s opens its audit notes', (_id, e) => {
    useCompositionStore.getState().load(e.inputs);
    const html = render();
    expect(html).toContain(`data-example-note="${e.id}"`);
    for (const a of e.auditIds) expect(html).toContain(`data-audit-id="${a}"`);
  });

  it.each([
    ['B', 'lower'],
    ['Co', 'upper'],
    ['V', 'none'],
  ] as const)('%s present: partial product, direction %s', (el, dir) => {
    useCompositionStore.getState().togglePresent(el);
    const html = render();
    expect(html).toContain(`data-partial="${dir}"`);
    expect(html).toContain('data-total=""');
  });
});
