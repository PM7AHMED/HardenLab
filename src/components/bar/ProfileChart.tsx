/**
 * Hardness across the diameter of a quenched bar (the U-shaped survey of the book's Figure 6.4, p.110, and
 * lecture 04 p.2): the four radii read from Figure 6.10 as dots (mirrored on both sides of the axis), the
 * shape between them dashed because it is interpolated, and the 50% martensite hardness as a dashed indigo line.
 * One or two bars (compare mode). The chart only maps values from barHardness() to drawing coordinates.
 */
import { useId, useMemo } from 'react';
import { CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { bookRef, lectureRef } from '../../data/types';
import { t } from '../../i18n/ar';
import { digits, formatQuantity, sourceDocumentAr, sourceItemAr, sourcePagesAr } from '../../i18n/format';
import type { BarProfile } from '../../lib/bar';
import { FORMULAS } from '../../lib/formulas';
import type { ProvenanceItem } from '../../lib/result';
import { inchesToMm, mmToInches } from '../../lib/units';
import { hardnessColor } from '../../theme/ramp';
import { ProvenanceList } from '../ProvenanceBadge';
import { useReducedMotion } from '../common/useReducedMotion';

export interface ProfileSeries {
  key: string;
  label: string;
  profile: BarProfile;
  figProv: ProvenanceItem;
}

const DASHES = ['6 4', '2 3'];
/** where the idea of the chart comes from (a citation, not a value: no badge) */
const IDEA_SOURCES = [bookRef('figure', 'Figure 6.4', 110), lectureRef('figure', 'Hardenability: Surface-to-Core Variation', 2)];

function niceStep(span: number): number {
  const raw = span / 6;
  const p = 10 ** Math.floor(Math.log10(raw));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= raw) return m * p;
  return 10 * p;
}

interface TickProps {
  x?: number;
  y?: number;
  payload?: { value: number };
}

function MmTick({ x = 0, y = 0, payload }: TickProps) {
  const mm = payload?.value ?? 0;
  return (
    <g transform={`translate(${x},${y})`}>
      <text dy={13} textAnchor="middle" fontSize={11} fill="var(--ink)" className="num">
        {digits(mm, { digits: 1 })}
      </text>
      <text dy={26} textAnchor="middle" fontSize={9.5} fill="var(--muted)" className="num">
        {digits(mmToInches(mm), { digits: 2 })}
      </text>
    </g>
  );
}

export function ProfileChart({ series, height = 330 }: { series: readonly ProfileSeries[]; height?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const animate = !useReducedMotion();
  const h50 = series[0]?.profile.hardness50M.value ?? null;

  const drawn = useMemo(
    () =>
      series.map((s, i) => {
        const line = s.profile.profile.filter((p) => p.hrc != null).map((p) => ({ x: inchesToMm(p.xIn), hrc: p.hrc! }));
        const dots = s.profile.profile.filter((p) => p.hrc != null && p.kind === 'chart').map((p) => ({ x: inchesToMm(p.xIn), hrc: p.hrc! }));
        const xs = line.map((p) => p.x);
        const span = xs.length > 1 ? Math.max(...xs) - Math.min(...xs) : 0;
        return { ...s, line, dots, span, xMin: xs.length ? Math.min(...xs) : 0, dash: DASHES[i % DASHES.length]! };
      }),
    [series],
  );

  const rMm = Math.max(...series.map((s) => inchesToMm(s.profile.diameterIn / 2)), 1);
  const step = niceStep(2 * rMm);
  const edge = Math.ceil(rMm / step) * step;
  const xTicks: number[] = [];
  for (let v = -edge; v <= edge + 1e-9; v += step) xTicks.push(Number(v.toFixed(6)));
  const yTicks = [20, 30, 40, 50, 60, 70];

  return (
    <figure className="m-0">
      <div dir="ltr" className="w-full" role="img" aria-label={`${t.bar.profile}: ${t.bar.profileDesc}`}>
        <ResponsiveContainer width="100%" height={height}>
          <ComposedChart margin={{ top: 10, right: 16, bottom: 4, left: 4 }}>
            <defs>
              {drawn.map((s) => (
                <linearGradient key={s.key} id={`${uid}-${s.key}`} x1="0" y1="0" x2="1" y2="0">
                  {s.span > 0 && s.line.map((p, i) => <stop key={i} offset={(p.x - s.xMin) / s.span} stopColor={hardnessColor(p.hrc)} />)}
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid stroke="var(--hairline)" />
            <XAxis type="number" dataKey="x" domain={[-edge, edge]} ticks={xTicks} interval={0} allowDataOverflow tick={<MmTick />} height={36} stroke="var(--muted)" />
            <YAxis type="number" domain={[20, 70]} ticks={yTicks} interval={0} width={34} allowDataOverflow tick={{ fontSize: 11, fill: 'var(--ink)' }} stroke="var(--muted)" />
            <ReferenceLine x={0} stroke="var(--muted)" strokeOpacity={0.5} />
            {h50 != null && <ReferenceLine y={h50} stroke="var(--indigo)" strokeWidth={1.6} strokeDasharray="6 4" />}
            {drawn.map((s) => (
              <Line
                key={`${s.key}-line`}
                data={s.line}
                dataKey="hrc"
                type="linear"
                stroke={s.span > 0 ? `url(#${uid}-${s.key})` : 'var(--teal)'}
                strokeWidth={2.4}
                strokeDasharray={s.dash}
                dot={false}
                activeDot={false}
                isAnimationActive={animate}
                animationDuration={500}
              />
            ))}
            {drawn.map((s) => (
              <Line
                key={`${s.key}-dots`}
                data={s.dots}
                dataKey="hrc"
                stroke="none"
                isAnimationActive={false}
                activeDot={false}
                dot={(p: { cx?: number; cy?: number; index?: number; payload?: { hrc: number } }) => (
                  <circle key={p.index} cx={p.cx} cy={p.cy} r={4.6} fill={hardnessColor(p.payload?.hrc ?? 45)} stroke="var(--surface)" strokeWidth={1.5} style={{ transition: 'cx 450ms, cy 450ms, fill 450ms' }} />
                )}
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-1 text-xs text-muted">
        {t.bar.profileAxis}: <span className="num">{t.length.mm}</span>، {t.jominy.chart.hrcAxis}
      </figcaption>
      <ul className="mt-3 grid gap-1.5 text-[13px]">
        {drawn.map((s) => (
          <li key={s.key} className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <svg width="40" height="12" aria-hidden="true">
              <line x1="2" y1="6" x2="38" y2="6" stroke="var(--teal)" strokeWidth="2.4" strokeDasharray={s.dash} />
              <circle cx="20" cy="6" r="4" fill="var(--teal)" stroke="var(--surface)" strokeWidth="1.2" />
            </svg>
            <span>{s.label}</span>
          </li>
        ))}
        <li className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <svg width="40" height="12" aria-hidden="true">
            <circle cx="20" cy="6" r="4.4" fill="var(--teal)" stroke="var(--surface)" strokeWidth="1.2" />
          </svg>
          <span>{t.bar.chartPoints}</span>
          <ProvenanceList items={[series[0]!.figProv, { badge: 'computed', formula: FORMULAS.barEquivalent() }]} />
        </li>
        <li className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <svg width="40" height="12" aria-hidden="true">
            <line x1="2" y1="6" x2="38" y2="6" stroke="var(--muted)" strokeWidth="2" strokeDasharray="6 4" />
          </svg>
          <span>{t.bar.interpolated}</span>
          <ProvenanceList items={[{ badge: 'computed', formula: FORMULAS.barProfile() }]} />
        </li>
        {h50 != null && (
          <li className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <svg width="40" height="12" aria-hidden="true">
              <line x1="2" y1="6" x2="38" y2="6" stroke="var(--indigo)" strokeWidth="1.8" strokeDasharray="6 4" />
            </svg>
            <span>
              {t.bar.h50} <span className="num">{formatQuantity(h50, 'HRC', { digits: 1 })}</span>
            </span>
            <ProvenanceList items={series[0]!.profile.hardness50M.provenance} />
          </li>
        )}
        <li className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
          <span>{t.bar.profileIdea}</span>
          <span>
            ({IDEA_SOURCES.map((r) => `${sourceDocumentAr(r)}، ${sourceItemAr(r.id)}، ${sourcePagesAr(r)}`).join('؛ ')})
          </span>
        </li>
      </ul>
    </figure>
  );
}
