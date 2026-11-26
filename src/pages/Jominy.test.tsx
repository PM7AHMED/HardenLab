// Jominy page states (server render): the compact start card replaces the five step cards until there is a
// reading; the lecture's illustrative example loads as an experiment marked 'illustrative'.
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import { lectureIllustrativeExample } from '../data/lecture/lecture04';
import { fiveSteps } from '../lib/fiveSteps';
import { parseExperiment, useExperimentsStore } from '../state/experimentsStore';
import { useLabStore } from '../state/labStore';
import { lectureExampleInput } from '../state/lectureExample';
import { Jominy } from './Jominy';

const render = () => {
  syncServerSnapshot();
  return renderToString(<Jominy />);
};
const stepCards = (html: string) => (html.match(/data-step="/g) ?? []).length;

// renderToString reads a Zustand store's server snapshot, which is its initial-state object; copy the live
// state into that object before rendering so the page shows what the test put in the stores
const syncServerSnapshot = () => {
  for (const store of [useExperimentsStore, useLabStore] as { getState: () => object; getInitialState: () => object }[])
    Object.assign(store.getInitialState(), store.getState());
};

beforeEach(() => {
  useExperimentsStore.getState().reset();
  useLabStore.setState({ activeId: null });
});

describe('Jominy page: empty state', () => {
  it('no experiment: the start card with the example button, no step cards', () => {
    const html = render();
    expect(html).toContain('data-start-card');
    expect(html).toContain('data-try-example');
    expect(stepCards(html)).toBe(0);
  });

  it('an experiment with 0 readings: start card, no step cards, no few-readings warning', () => {
    useLabStore.setState({ activeId: useExperimentsStore.getState().add({ carbonWt: 0.4 }) });
    const html = render();
    expect(html).toContain('data-start-card');
    expect(stepCards(html)).toBe(0);
    expect(html).not.toContain('أقل من');
  });

  it('one reading: the full step cards and the few-readings warning', () => {
    useLabStore.setState({ activeId: useExperimentsStore.getState().add({ carbonWt: 0.4, readings: [{ positionIn: 1 / 16, hrc: 59 }] }) });
    const html = render();
    expect(html).not.toContain('data-start-card');
    expect(stepCards(html)).toBe(6); // 5 numbered steps and the book route
    expect(html).toContain('أقل من');
  });
});

describe('the lecture example (illustrative)', () => {
  it('loads the phase 2 readings with C = 0.40, marked illustrative', () => {
    const input = lectureExampleInput();
    expect(input.illustrative).toBe(true);
    expect(input.carbonWt).toBe(0.4);
    expect(input.readings!.map((r) => [r.positionIn * 16, r.hrc])).toEqual([[1, 59], [2, 54], [3, 50], [4, 46], [6, 40], [8, 35]]);
    expect(lectureIllustrativeExample.provenance).toBe('illustrative');
    expect(lectureIllustrativeExample.source.printedPage).toBe(7);
    // it retraces the lecture's worked example: J50 = 5/16 in at 0.40% C
    const s = fiveSteps({ readings: input.readings!, carbonWt: input.carbonWt!, quenchKey: null });
    expect(s.j50!.value).toBeCloseTo(5, 9);
  });

  it('shows the illustrative banner and badge, and is removable in one click', () => {
    const id = useExperimentsStore.getState().add(lectureExampleInput());
    useLabStore.setState({ activeId: id });
    const html = render();
    expect(html).toContain('data-illustrative-banner');
    expect(html).toContain('data-remove-example');
    expect(html).toContain('data-badge="illustrative"');
    // one click = remove(id) + clear the active choice
    useExperimentsStore.getState().remove(id);
    useLabStore.setState({ activeId: null });
    expect(useExperimentsStore.getState().experiments).toHaveLength(0);
  });

  it('the flag survives export and import, and is absent for student experiments', () => {
    const id = useExperimentsStore.getState().add(lectureExampleInput());
    const e = useExperimentsStore.getState().experiments.find((x) => x.id === id)!;
    const back = parseExperiment(JSON.parse(JSON.stringify(e)));
    expect(typeof back !== 'string' && back.illustrative).toBe(true);
    const plainId = useExperimentsStore.getState().add({});
    const plain = useExperimentsStore.getState().experiments.find((x) => x.id === plainId)!;
    expect('illustrative' in plain).toBe(false);
  });
});
