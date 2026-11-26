/**
 * Student experiments (Zustand, persisted through safeStorage). Book curves are not here: they live
 * read-only in bookCurves.ts and are never stored, exported or imported as student data.
 * Positions are stored in inches (CLAUDE.md, Units).
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { t } from '../i18n/ar';
import { isBookCurveId } from './bookCurves';
import { safeStorage, type SafeStorage } from './safeStorage';

export interface Reading {
  /** distance from the quenched end, inches */
  positionIn: number;
  hrc: number;
}

export interface Experiment {
  kind: 'student';
  id: string;
  name: string;
  steel: string;
  /** wt% */
  carbonWt: number | null;
  /** ASTM grain size number */
  grainSize: number | null;
  scale: 'HRC';
  readings: Reading[];
  notes: string;
  /** H chosen from Table 6.1, as printed ('0.35', '∞'); null until chosen */
  quenchKey: string | null;
  /** report: the student's name */
  student: string;
  /** report: date of the test (YYYY-MM-DD), empty when not given */
  testDate: string;
  /** report: the discussion the student writes (the app never writes it) */
  discussion: string;
  /** ISO date-time */
  createdAt: string;
  /** a teaching example loaded by the app (badge 'illustrative'), never presented as data */
  illustrative?: boolean;
}

export type ExperimentInput = Partial<Omit<Experiment, 'kind' | 'id' | 'createdAt' | 'scale'>>;

export interface ImportReport {
  added: number;
  skipped: number;
  errors: string[];
}

export const EXPORT_FORMAT = 'hardenlab-experiments';
export const EXPORT_VERSION = 1;

export interface ExportFile {
  format: typeof EXPORT_FORMAT;
  version: typeof EXPORT_VERSION;
  exportedAt: string;
  experiments: Experiment[];
}

interface ExperimentsState {
  experiments: Experiment[];
  add: (input?: ExperimentInput) => string;
  update: (id: string, patch: ExperimentInput) => void;
  remove: (id: string) => void;
  exportJSON: () => string;
  importJSON: (text: string) => ImportReport;
  reset: () => void;
}

export const newId = (): string =>
  globalThis.crypto?.randomUUID?.() ?? `exp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const finiteOrNull = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

const cleanReadings = (r: unknown): Reading[] | null => {
  if (!Array.isArray(r)) return null;
  const out: Reading[] = [];
  for (const x of r) {
    if (!x || typeof x !== 'object') return null;
    const { positionIn, hrc } = x as Record<string, unknown>;
    if (typeof positionIn !== 'number' || typeof hrc !== 'number' || !Number.isFinite(positionIn) || !Number.isFinite(hrc) || positionIn < 0)
      return null;
    out.push({ positionIn, hrc });
  }
  return out;
};

/** Validate one experiment from a file; returns an error string when it must be refused. */
export function parseExperiment(raw: unknown): Experiment | string {
  if (!raw || typeof raw !== 'object') return t.store.importBadItem;
  const o = raw as Record<string, unknown>;
  if (o.kind === 'book' || o.provenance === 'book-figure' || (typeof o.id === 'string' && isBookCurveId(o.id))) return t.store.importBookCurve;
  if (o.kind !== 'student' || typeof o.id !== 'string' || !o.id) return t.store.importBadItem;
  const readings = cleanReadings(o.readings);
  if (!readings) return t.store.importBadItem;
  if (o.scale !== 'HRC') return t.store.importBadItem;
  const createdAt = typeof o.createdAt === 'string' && !Number.isNaN(Date.parse(o.createdAt)) ? o.createdAt : null;
  if (!createdAt) return t.store.importBadItem;
  return {
    kind: 'student',
    id: o.id,
    name: typeof o.name === 'string' ? o.name : '',
    steel: typeof o.steel === 'string' ? o.steel : '',
    carbonWt: finiteOrNull(o.carbonWt),
    grainSize: finiteOrNull(o.grainSize),
    scale: 'HRC',
    readings,
    notes: typeof o.notes === 'string' ? o.notes : '',
    quenchKey: typeof o.quenchKey === 'string' ? o.quenchKey : null,
    student: typeof o.student === 'string' ? o.student : '',
    testDate: typeof o.testDate === 'string' ? o.testDate : '',
    discussion: typeof o.discussion === 'string' ? o.discussion : '',
    createdAt,
    ...(o.illustrative === true ? { illustrative: true } : {}),
  };
}

const sameContent = (a: Experiment, b: Experiment) => JSON.stringify(a) === JSON.stringify(b);

export function createExperimentsStore(storage: SafeStorage = safeStorage) {
  return create<ExperimentsState>()(
    persist(
      (set, get) => ({
        experiments: [],
        add: (input = {}) => {
          const id = newId();
          const e: Experiment = {
            kind: 'student',
            id,
            name: input.name ?? '',
            steel: input.steel ?? '',
            carbonWt: input.carbonWt ?? null,
            grainSize: input.grainSize ?? null,
            scale: 'HRC',
            readings: (input.readings ?? []).map((r) => ({ ...r })),
            notes: input.notes ?? '',
            quenchKey: input.quenchKey ?? null,
            student: input.student ?? '',
            testDate: input.testDate ?? '',
            discussion: input.discussion ?? '',
            createdAt: new Date().toISOString(),
            ...(input.illustrative ? { illustrative: true } : {}),
          };
          set({ experiments: [...get().experiments, e] });
          return id;
        },
        update: (id, patch) =>
          set({
            experiments: get().experiments.map((e) =>
              e.id === id ? { ...e, ...patch, readings: patch.readings ? patch.readings.map((r) => ({ ...r })) : e.readings } : e,
            ),
          }),
        remove: (id) => set({ experiments: get().experiments.filter((e) => e.id !== id) }),
        exportJSON: () => {
          const file: ExportFile = {
            format: EXPORT_FORMAT,
            version: EXPORT_VERSION,
            exportedAt: new Date().toISOString(),
            experiments: get().experiments,
          };
          return JSON.stringify(file, null, 2);
        },
        importJSON: (text) => {
          const report: ImportReport = { added: 0, skipped: 0, errors: [] };
          let data: unknown;
          try {
            data = JSON.parse(text);
          } catch {
            report.errors.push(t.store.importBadFile);
            return report;
          }
          const f = data as Partial<ExportFile> | null;
          if (!f || f.format !== EXPORT_FORMAT || typeof f.version !== 'number' || f.version > EXPORT_VERSION || !Array.isArray(f.experiments)) {
            report.errors.push(t.store.importBadFile);
            return report;
          }
          const next = [...get().experiments];
          for (const raw of f.experiments) {
            const e = parseExperiment(raw);
            if (typeof e === 'string') {
              report.errors.push(e);
              continue;
            }
            const existing = next.find((x) => x.id === e.id);
            if (existing && sameContent(existing, e)) {
              report.skipped++;
              continue;
            }
            // an id clash with different content never overwrites the student's data
            next.push(existing ? { ...e, id: newId() } : e);
            report.added++;
          }
          set({ experiments: next });
          return report;
        },
        reset: () => set({ experiments: [] }),
      }),
      {
        name: 'hardenlab.experiments',
        version: EXPORT_VERSION,
        storage: createJSONStorage(() => storage),
        // experiments saved before the report fields existed get their defaults
        merge: (persisted, current) => {
          const p = persisted as { experiments?: unknown[] } | undefined;
          const list = Array.isArray(p?.experiments) ? p.experiments.map(parseExperiment).filter((e): e is Experiment => typeof e !== 'string') : [];
          return { ...current, experiments: list };
        },
        partialize: (s) => ({ experiments: s.experiments }),
      },
    ),
  );
}

export const useExperimentsStore = createExperimentsStore();
