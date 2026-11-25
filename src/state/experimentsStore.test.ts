import { beforeEach, describe, expect, it } from 'vitest';
import { bookCurves } from './bookCurves';
import { createExperimentsStore, EXPORT_FORMAT } from './experimentsStore';
import { createSafeStorage } from './safeStorage';

const memoryBackend = (): Storage => {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, String(v)),
  };
};

const sample = {
  name: 'عينة 1',
  steel: 'AISI 4140',
  carbonWt: 0.4,
  grainSize: 7,
  readings: [
    { positionIn: 1 / 16, hrc: 56 },
    { positionIn: 2 / 16, hrc: 55.5 },
    { positionIn: 3 / 16, hrc: 54 },
  ],
  notes: 'إخماد في الماء',
};

describe('safe storage', () => {
  it('falls back to memory when localStorage throws', () => {
    const s = createSafeStorage(() => {
      throw new Error('SecurityError');
    });
    expect(s.persistent).toBe(false);
    s.setItem('k', 'v');
    expect(s.getItem('k')).toBe('v');
  });
  it('falls back to memory when writes fail (quota)', () => {
    const backend = memoryBackend();
    const s = createSafeStorage(() => backend);
    backend.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    s.setItem('k', 'v');
    expect(s.getItem('k')).toBe('v');
    expect(s.persistent).toBe(false);
  });
  it('works with no window at all', () => {
    const s = createSafeStorage(() => undefined);
    s.setItem('a', '1');
    expect(s.getItem('a')).toBe('1');
  });
});

describe('experiments store', () => {
  let store: ReturnType<typeof createExperimentsStore>;
  beforeEach(() => {
    store = createExperimentsStore(createSafeStorage(memoryBackend));
  });

  it('adds experiments with the expected fields', () => {
    const id = store.getState().add(sample);
    const e = store.getState().experiments.find((x) => x.id === id)!;
    expect(e.kind).toBe('student');
    expect(e.scale).toBe('HRC');
    expect(e.readings).toEqual(sample.readings);
    expect(e.readings).not.toBe(sample.readings); // copied, never shared
    expect(Number.isNaN(Date.parse(e.createdAt))).toBe(false);
  });

  it('round-trips through JSON export and import', () => {
    store.getState().add(sample);
    store.getState().add({ name: 'عينة 2', carbonWt: null, readings: [] });
    const before = store.getState().experiments;
    const json = store.getState().exportJSON();
    expect(JSON.parse(json).format).toBe(EXPORT_FORMAT);

    const other = createExperimentsStore(createSafeStorage(memoryBackend));
    const report = other.getState().importJSON(json);
    expect(report).toEqual({ added: 2, skipped: 0, errors: [] });
    expect(other.getState().experiments).toEqual(before);

    // importing the same file again changes nothing
    expect(other.getState().importJSON(json)).toEqual({ added: 0, skipped: 2, errors: [] });
    expect(other.getState().experiments).toEqual(before);
  });

  it('never overwrites an experiment whose id clashes with different content', () => {
    const id = store.getState().add(sample);
    const json = store.getState().exportJSON();
    store.getState().update(id, { notes: 'ملاحظة معدلة' });
    const r = store.getState().importJSON(json);
    expect(r.added).toBe(1);
    expect(store.getState().experiments).toHaveLength(2);
    expect(store.getState().experiments[0]!.notes).toBe('ملاحظة معدلة');
    expect(store.getState().experiments[1]!.id).not.toBe(id);
  });

  it('refuses malformed files and items', () => {
    expect(store.getState().importJSON('not json').errors).toHaveLength(1);
    expect(store.getState().importJSON('{"format":"other"}').errors).toHaveLength(1);
    const bad = JSON.stringify({ format: EXPORT_FORMAT, version: 1, experiments: [{ kind: 'student', id: 'x', scale: 'HRC', readings: [{ positionIn: 'a', hrc: 1 }], createdAt: '2026-01-01' }] });
    const r = store.getState().importJSON(bad);
    expect(r.added).toBe(0);
    expect(r.errors).toHaveLength(1);
  });

  it('persists through the safe storage', () => {
    const backend = memoryBackend();
    const a = createExperimentsStore(createSafeStorage(() => backend));
    a.getState().add(sample);
    expect(backend.getItem('hardenlab.experiments')).toContain('AISI 4140');
  });

  it('keeps the report fields (H choice, student, date, discussion) and defaults them for older files', () => {
    const id = store.getState().add({ ...sample, quenchKey: '∞', student: 'طالب', testDate: '2026-11-20', discussion: 'نص الطالب' });
    const other = createExperimentsStore(createSafeStorage(memoryBackend));
    other.getState().importJSON(store.getState().exportJSON());
    expect(other.getState().experiments[0]).toMatchObject({ id, quenchKey: '∞', student: 'طالب', testDate: '2026-11-20', discussion: 'نص الطالب' });

    const old = JSON.stringify({
      format: EXPORT_FORMAT,
      version: 1,
      experiments: [{ kind: 'student', id: 'old', scale: 'HRC', readings: [], createdAt: '2026-01-01T00:00:00.000Z' }],
    });
    const fresh = createExperimentsStore(createSafeStorage(memoryBackend));
    expect(fresh.getState().importJSON(old).added).toBe(1);
    expect(fresh.getState().experiments[0]).toMatchObject({ quenchKey: null, student: '', testDate: '', discussion: '' });
  });

  it('loads experiments saved before the report fields existed', async () => {
    const backend = memoryBackend();
    backend.setItem(
      'hardenlab.experiments',
      JSON.stringify({ state: { experiments: [{ kind: 'student', id: 'old', name: 'قديمة', steel: '', carbonWt: 0.4, grainSize: null, scale: 'HRC', readings: [], notes: '', createdAt: '2026-01-01T00:00:00.000Z' }] }, version: 1 }),
    );
    const s = createExperimentsStore(createSafeStorage(() => backend));
    await s.persist.rehydrate();
    expect(s.getState().experiments[0]).toMatchObject({ id: 'old', name: 'قديمة', quenchKey: null, discussion: '' });
  });
});

describe('book curves are read-only', () => {
  it('offers the four Fig 6.9(a) curves with the book-figure badge', () => {
    expect(bookCurves.map((c) => c.steel)).toEqual(['AISI 1045', 'AISI 5145', 'AISI 6165', 'AISI 4145']);
    for (const c of bookCurves) {
      expect(c.kind).toBe('book');
      expect(c.provenance).toBe('book-figure');
      expect(c.carbonSource.printedPage).toBe(115);
    }
  });
  it('stores positions in inches (Fig 6.9 prints mm)', () => {
    const c = bookCurves[0]!;
    // first point of AISI 1045 is printed at 3.68 mm
    expect(c.points[0]![0]).toBeCloseTo(3.68 / 25.4, 10);
  });
  it('is deeply frozen', () => {
    expect(Object.isFrozen(bookCurves)).toBe(true);
    const c = bookCurves[0]!;
    expect(Object.isFrozen(c)).toBe(true);
    expect(Object.isFrozen(c.points)).toBe(true);
    expect(Object.isFrozen(c.points[0])).toBe(true);
    expect(() => {
      (c.points[0] as unknown as number[])[1] = 70;
    }).toThrow(TypeError);
    expect(() => {
      (bookCurves as unknown as unknown[]).push({});
    }).toThrow(TypeError);
  });
  it('is never mixed with student data', () => {
    const store = createExperimentsStore(createSafeStorage(memoryBackend));
    const exported = JSON.parse(store.getState().exportJSON());
    expect(exported.experiments).toEqual([]);
    const smuggled = JSON.stringify({
      format: EXPORT_FORMAT,
      version: 1,
      experiments: [
        { ...bookCurves[0], kind: 'student', id: bookCurves[0]!.id, readings: [], createdAt: '2026-01-01' },
        { kind: 'book', id: 'x', scale: 'HRC', readings: [], createdAt: '2026-01-01' },
      ],
    });
    const r = store.getState().importJSON(smuggled);
    expect(r.added).toBe(0);
    expect(r.errors).toHaveLength(2);
    expect(store.getState().experiments).toEqual([]);
  });
});
