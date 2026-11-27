/**
 * 'من جوميني إلى القطعة': a Jominy curve (student experiment or a read-only book curve), a bar diameter and a
 * quench medium of Figure 6.10 (mildly agitated water or oil, p.116) give the hardness at the surface, 3/4R,
 * 1/2R and centre, the cross-section with its 50% martensite ring, the U-shaped profile and the verdict.
 * Compare mode: water against oil, or two diameters. Every number comes from src/lib.
 */
import { useMemo } from 'react';
import { BarPanel, PositionsTable } from '../components/bar/BarPanel';
import { ProfileChart, type ProfileSeries } from '../components/bar/ProfileChart';
import { SectionLegend } from '../components/bar/CrossSection';
import { InchesResult } from '../components/common/Bounded';
import { Expr } from '../components/common/Expr';
import { LengthField } from '../components/common/LengthField';
import { Segmented } from '../components/common/Segmented';
import { experimentLabel } from '../components/jominy/ExperimentPicker';
import { Icon } from '../components/Icon';
import { BarSceneCard, SceneToggle } from '../components/scene/SceneCard';
import { barSceneCase, type BarSceneCase } from '../components/scene/sceneInputs';
import { ProvenanceList } from '../components/ProvenanceBadge';
import { t } from '../i18n/ar';
import { digits, formatInchMm, isolate } from '../i18n/format';
import { inchesToMm } from '../lib/units';
import { barDiameterRange, barHardness, throughHardenedLimit, type Medium } from '../lib/bar';
import type { Result } from '../lib/result';
import { useBarStore, type CompareMode } from '../state/barStore';
import { bookCurves } from '../state/bookCurves';
import { useExperimentsStore } from '../state/experimentsStore';
import { useLabStore } from '../state/labStore';
import { useNavStore } from '../state/navStore';
import { useBarCurve, type BarCurve } from '../state/useBarCurve';

const MEDIA: readonly Medium[] = ['water', 'oil'];

function rangeOf(media: readonly Medium[]): [number, number] {
  const rs = media.map(barDiameterRange);
  return [Math.max(...rs.map((r) => r[0])), Math.min(...rs.map((r) => r[1]))];
}

const clamp = (v: number, [a, b]: [number, number]) => Math.min(b, Math.max(a, v));

function CurvePicker({ curve }: { curve: BarCurve }) {
  const experiments = useExperimentsStore((s) => s.experiments);
  const setBarExperiment = useLabStore((s) => s.setBarExperiment);
  return (
    <label className="flex min-w-0 flex-col gap-1 text-sm">
      <span className="text-xs font-semibold text-muted">{t.bar.curve}</span>
      <span className="flex flex-wrap items-center gap-2">
        <select
          value={curve.id}
          onChange={(e) => setBarExperiment(e.target.value)}
          className="max-w-full min-w-0 rounded-lg border border-hairline bg-surface px-2.5 py-1.5 outline-none transition-colors duration-300 focus:border-action"
        >
          {experiments.length > 0 && (
            <optgroup label={t.bar.studentGroup}>
              {experiments.map((e) => (
                <option key={e.id} value={e.id}>
                  {experimentLabel(e)}
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label={t.bar.bookGroup}>
            {bookCurves.map((c) => (
              <option key={c.id} value={c.id}>
                {isolate(c.steel)}
              </option>
            ))}
          </optgroup>
        </select>
        <ProvenanceList items={curve.provenance} />
      </span>
    </label>
  );
}

/** Diameter: slider over the figure's range (with the through-hardening limit marked) and a typed value. */
function DiameterControl({
  label,
  valueIn,
  onChange,
  range,
  limit,
}: {
  label: string;
  valueIn: number;
  onChange: (d: number) => void;
  range: [number, number];
  limit: Result | null;
}) {
  const unit = useBarStore((s) => s.unit);
  const [lo, hi] = range;
  const pct = (d: number) => ((d - lo) / (hi - lo)) * 100;
  const mark = limit?.value != null && limit.value >= lo && limit.value <= hi ? limit.value : null;
  return (
    <div className="min-w-0 space-y-2">
      <LengthField
        label={label}
        valueIn={valueIn}
        unit={unit}
        onCommit={onChange}
        min={lo}
        max={hi}
        invalidLabel={`${t.bar.outOfRange}: ${formatInchMm(lo, 2, 1)} – ${formatInchMm(hi, 2, 1)}`}
      />
      <div className="relative pt-1 pb-5">
        <input
          type="range"
          min={lo}
          max={hi}
          step={0.005}
          value={clamp(valueIn, range)}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-label={label}
          aria-valuetext={formatInchMm(valueIn, 3, 1)}
          className="w-full accent-[var(--action)]"
        />
        {mark != null && (
          <span
            aria-hidden="true"
            title={t.bar.limitMark}
            className="absolute top-[1.55rem] h-2.5 w-0.5 -translate-x-1/2 rounded bg-indigo transition-[inset-inline-start] duration-500 rtl:translate-x-1/2"
            style={{ insetInlineStart: `${pct(mark)}%` }}
          />
        )}
        <div className="absolute inset-x-0 bottom-0 flex justify-between text-[11px] text-muted">
          <span className="num">{formatInchMm(lo, 2, 1)}</span>
          <span className="num">{formatInchMm(hi, 2, 1)}</span>
        </div>
      </div>
    </div>
  );
}

function LimitLine({ limit, medium }: { limit: Result; medium: Medium }) {
  const s = t.bar;
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm" data-limit-medium={medium} data-limit-in={limit.value ?? ''}>
      <span aria-hidden="true" className="inline-block h-3 w-0.5 rounded bg-indigo" />
      <span className="text-muted">{s.mediumOf} {medium === 'water' ? s.water : s.oil}:</span>
      {limit.value != null ? (
        <span>
          {s.limit} <strong className="num">{formatInchMm(limit.value, 2, 1)}</strong>
        </span>
      ) : limit.bound?.lower !== undefined ? (
        <span>
          {s.limitAbove} <InchesResult r={limit} />
        </span>
      ) : (
        <span>{s.limitBelow}</span>
      )}
      <ProvenanceList items={limit.provenance} />
    </p>
  );
}

export function Bar() {
  const curve = useBarCurve();
  const { diameterIn, diameter2In, medium, compare, unit, setDiameter, setDiameter2, setMedium, setCompare, setUnit } = useBarStore();
  const go = useNavStore((s) => s.go);
  const setActive = useLabStore((s) => s.setActive);
  const s = t.bar;

  const media: Medium[] = compare === 'media' ? [...MEDIA] : [medium];
  const range = rangeOf(media);
  const d1 = clamp(diameterIn, range);
  const d2 = clamp(diameter2In, range);

  const jominy = curve.jominy;
  const cases = useMemo(() => {
    if (!jominy) return [];
    if (compare === 'media') return MEDIA.map((m) => ({ key: m, medium: m, D: d1 }));
    if (compare === 'diameters')
      return [
        { key: 'd1', medium, D: d1 },
        { key: 'd2', medium, D: d2 },
      ];
    return [{ key: 'one', medium, D: d1 }];
  }, [jominy, compare, medium, d1, d2]);
  const results = useMemo(() => (jominy ? cases.map((c) => ({ ...c, r: barHardness(jominy, c.D, c.medium) })) : []), [jominy, cases]);
  const mediaKey = media.join(',');
  const limits = useMemo(
    () => (jominy && curve.missing == null ? (mediaKey.split(',') as Medium[]).map((m) => ({ m, r: throughHardenedLimit(jominy, m) })) : []),
    [jominy, curve.missing, mediaKey],
  );
  const limitOf = (m: Medium) => limits.find((l) => l.m === m)?.r ?? null;

  const sceneCases = useMemo(
    () => (jominy ? results.map((x) => barSceneCase(x.key, x.medium, x.r, jominy)).filter((c): c is BarSceneCase => c != null) : []),
    [results, jominy],
  );

  const conditions = results[0]?.r.warnings.filter((w) => w.code === 'CHART_CONDITIONS') ?? [];
  const condMedia = compare === 'media' ? results.flatMap((x) => x.r.warnings.filter((w) => w.code === 'CHART_CONDITIONS')) : conditions;
  const Dmax = Math.max(...results.map((x) => x.D), 0.01);

  const caseTitle = (c: { medium: Medium; D: number }) => (
    <>
      <span>{c.medium === 'water' ? s.water : s.oil}</span>
      <span className="text-muted">·</span>
      <Expr>{isolate(`D = ${digits(c.D, { digits: 3 })} in (${digits(inchesToMm(c.D), { digits: 1 })} mm)`)}</Expr>
    </>
  );

  const withProfile = results.filter((x) => x.r.value);
  const positionsCard = withProfile.length > 0 && (
    <section data-positions-card aria-labelledby="positions-title" className="min-w-0 space-y-4 xl:col-span-2 rounded-2xl border border-hairline bg-surface p-4 shadow-card">
      <h2 id="positions-title" className="font-semibold">
        {s.positions}
      </h2>
      {withProfile.map((x) => (
        <PositionsTable key={x.key} profile={x.r.value!} figProv={x.r.provenance.find((p) => p.badge === 'book-figure')!} caption={caseTitle(x)} />
      ))}
    </section>
  );

  const series: ProfileSeries[] = results
    .filter((x) => x.r.value)
    .map((x) => ({
      key: x.key,
      label: `${x.medium === 'water' ? s.water : s.oil}، ${formatInchMm(x.D, 3, 1)}`,
      profile: x.r.value!,
      figProv: x.r.provenance.find((p) => p.badge === 'book-figure')!,
    }));

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="flex items-center gap-3 text-2xl font-bold sm:text-3xl">
            <span className="grid size-11 place-items-center rounded-xl bg-action-soft text-action">
              <Icon name="bar" className="size-6" />
            </span>
            {t.pages.bar.title}
          </h1>
          <p className="mt-2 max-w-3xl text-[15px] leading-7 text-muted">{s.lead}</p>
        </div>
        <SceneToggle page="bar" />
      </header>

      {/* inputs */}
      <section aria-label={s.inputs} className="grid gap-4 rounded-2xl border border-hairline bg-surface p-4 shadow-card lg:grid-cols-2 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-3">
          <CurvePicker curve={curve} />
          {curve.missing && (
            <p role="note" className="rounded-lg border border-sand/60 bg-sand/10 p-2.5 text-sm leading-6">
              {curve.missing === 'readings' ? s.needReadings : s.needCarbon}{' '}
              <button
                type="button"
                onClick={() => {
                  setActive(curve.id);
                  go('jominy');
                }}
                className="font-semibold text-action"
              >
                {s.openJominy}
              </button>
            </p>
          )}
          <div className="flex flex-wrap gap-4">
            <Segmented
              label={s.compare}
              value={compare}
              onChange={(c: CompareMode) => setCompare(c)}
              options={[
                { value: 'none', label: s.compareNone },
                { value: 'media', label: s.compareMedia },
                { value: 'diameters', label: s.compareDiameters },
              ]}
            />
          </div>
        </div>

        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap gap-4">
            {compare !== 'media' && (
              <Segmented
                label={s.medium}
                value={medium}
                onChange={(m: Medium) => setMedium(m)}
                options={[
                  { value: 'water', label: s.water },
                  { value: 'oil', label: s.oil },
                ]}
              />
            )}
            <Segmented
              label={s.unit}
              value={unit}
              onChange={setUnit}
              options={[
                { value: 'mm', label: t.length.mm },
                { value: 'in', label: t.length.in },
              ]}
            />
          </div>
          <div className="space-y-1 text-xs leading-5 text-muted">
            <div className="font-semibold">{s.conditions}</div>
            {condMedia.map((w, i) => (
              <p key={i} className="flex flex-wrap items-center gap-x-1.5" data-conditions={w.source?.id}>
                <span>{w.messageAr}</span>
                {w.source && <ProvenanceList items={[{ badge: 'book-figure', source: w.source }]} />}
              </p>
            ))}
          </div>
        </div>

        <div className="min-w-0 space-y-3 lg:col-span-2 xl:col-span-1">
          <DiameterControl label={s.diameter} valueIn={d1} onChange={setDiameter} range={range} limit={compare === 'media' ? null : limitOf(medium)} />
          {compare === 'diameters' && <DiameterControl label={s.diameter2} valueIn={d2} onChange={setDiameter2} range={range} limit={limitOf(medium)} />}
          {limits.map(({ m, r }) => (
            <LimitLine key={m} limit={r} medium={m} />
          ))}
        </div>
      </section>

      {sceneCases.length > 0 && <BarSceneCard cases={sceneCases} />}

      {!jominy ? null : compare === 'none' ? (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] xl:items-start">
          <BarPanel title={caseTitle(results[0]!)} result={results[0]!.r} scale={1}>
            <SectionLegend />
          </BarPanel>
          {series.length > 0 && (
            <section className="min-w-0 rounded-2xl border border-hairline bg-surface p-4 shadow-card">
              <h2 className="mb-2 font-semibold">{s.profile}</h2>
              <ProfileChart series={series} />
            </section>
          )}
          {positionsCard}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-2">
            {results.map((x) => (
              <BarPanel key={x.key} title={caseTitle(x)} result={x.r} scale={compare === 'diameters' ? x.D / Dmax : 1} />
            ))}
          </div>
          <SectionLegend />
          {series.length > 0 && (
            <section className="min-w-0 rounded-2xl border border-hairline bg-surface p-4 shadow-card">
              <h2 className="mb-2 font-semibold">{s.profile}</h2>
              <ProfileChart series={series} />
            </section>
          )}
          {positionsCard}
        </div>
      )}
    </div>
  );
}
