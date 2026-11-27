/**
 * Figure 6.11 (p.117) redrawn: base DI against carbon for ASTM grain sizes 4-8 (the drawn curves), the Table 6.3
 * cells (p.122) for grain sizes 6-8 on top, the chosen grain size as the engine computes it, and the current point.
 * The zone above 0.8% C is marked (hardenability falls, p.119) and the zone above 0.90% C has no table value.
 * The y axis starts at 0 so the table rows below the figure's own 0.16 in are visible. Values come from src/lib.
 */
import type { CSSProperties } from 'react';
import { bookFacts } from '../../data/book/bookFacts';
import { fig6_11 } from '../../data/book/fig6_11';
import { table6_3, TABLE6_3_GRAIN_SIZES } from '../../data/book/table6_3';
import { t } from '../../i18n/ar';
import { digits, isolate } from '../../i18n/format';
import { figureProvenance } from '../../lib/figureCurve';
import type { ProvenanceItem } from '../../lib/result';
import { inchesToMm } from '../../lib/units';
import { ProvenanceList } from '../ProvenanceBadge';

const W = 600;
const VH = 380;
const M = { l: 58, r: 30, t: 16, b: 44 };
const X_MAX = 1.0;
const Y_MAX = 0.4;
const PW = W - M.l - M.r;
const PH = VH - M.t - M.b;
const sx = (c: number) => M.l + (c / X_MAX) * PW;
const sy = (d: number) => M.t + PH - (d / Y_MAX) * PH;
const EASE = '450ms cubic-bezier(0.3, 0.7, 0.3, 1)';
const css = (s: Record<string, string | number>): CSSProperties => s as CSSProperties;
/** p.119: hardenability falls above this carbon content (book-text) */
const HYPER_C = bookFacts.find((f) => f.id === 'hardenability-falls-above-0.8C')!.values[0]!.value;
/** last Table 6.3 carbon row with a base DI cell (p.122) */
const TABLE_C_MAX = Math.max(...table6_3.percent.filter((_, i) => table6_3.baseDI[8][i] !== null));

const poly = (pts: readonly (readonly [number, number])[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(' ');

const ZONE_LABEL_H = 30;

/** a two-line label centred in the band [from, to] % C, on a small background inset from the band's edges */
function ZoneLabel({ from, to, lines, color, id }: { from: number; to: number; lines: readonly string[]; color: string; id: string }) {
  const x0 = sx(from) + 2;
  const w = sx(to) - sx(from) - 4;
  const y0 = sy(0) - ZONE_LABEL_H - 4;
  return (
    <g data-zone-label={id} data-zone-x0={sx(from)} data-zone-x1={sx(to)}>
      <rect x={x0} y={y0} width={w} height={ZONE_LABEL_H} rx="3" fill="var(--surface)" fillOpacity="0.92" stroke={color} strokeOpacity="0.45" strokeWidth="0.8" />
      <text x={x0 + w / 2} y={y0 + 12} textAnchor="middle" fontSize="9.5" fill={color}>
        {lines.map((l, i) => (
          <tspan key={i} x={x0 + w / 2} dy={i === 0 ? 0 : 12}>
            {l}
          </tspan>
        ))}
      </text>
    </g>
  );
}

export interface Fig611ChartProps {
  grainSize: number;
  /** the engine's base DI curve for the chosen grain size */
  curve: readonly { C: number; DI: number }[];
  point: { C: number; DI: number } | null;
  /** badges of the engine curve (computed between rows or curves) */
  curveProvenance: ProvenanceItem[];
}

export function Fig611Chart({ grainSize, curve, point, curveProvenance }: Fig611ChartProps) {
  const s = t.factors;
  const xTicks = Array.from({ length: 11 }, (_, i) => i / 10);
  const yTicks = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4];
  const tableProv: ProvenanceItem = { badge: 'book-table', source: table6_3.source };
  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${VH}`} direction="ltr" className="block w-full" role="img" aria-label={`${s.fig611}: ${s.fig611Desc}`}>
        {/* zones above 0.8% C (p.119) and above the table's 0.90% C */}
        <rect x={sx(HYPER_C)} y={M.t} width={sx(X_MAX) - sx(HYPER_C)} height={PH} fill="var(--warn)" opacity="0.06" />
        <rect x={sx(TABLE_C_MAX)} y={M.t} width={sx(X_MAX) - sx(TABLE_C_MAX)} height={PH} fill="var(--muted)" opacity="0.08" />

        {xTicks.map((v, i) => (
          <g key={`x${i}`}>
            <line x1={sx(v)} x2={sx(v)} y1={M.t} y2={M.t + PH} stroke="var(--hairline)" />
            {i % 2 === 0 && (
              <text x={sx(v)} y={M.t + PH + 15} textAnchor="middle" fontSize="11" fill="var(--ink)" className="num">
                {digits(v, { digits: 1, trim: false })}
              </text>
            )}
          </g>
        ))}
        {yTicks.map((v, i) => (
          <g key={`y${i}`}>
            <line x1={M.l} x2={M.l + PW} y1={sy(v)} y2={sy(v)} stroke="var(--hairline)" />
            <text x={M.l - 8} y={sy(v) - 1} textAnchor="end" fontSize="11" fill="var(--ink)" className="num">
              {digits(v, { digits: 2, trim: false })}
            </text>
            {/* no mm sub-label at 0: the corner keeps the single x-axis label */}
            {v > 0 && (
              <text x={M.l - 8} y={sy(v) + 10} textAnchor="end" fontSize="9" fill="var(--muted)" className="num">
                {digits(inchesToMm(v), { digits: 1 })}
              </text>
            )}
          </g>
        ))}
        <rect x={M.l} y={M.t} width={PW} height={PH} fill="none" stroke="var(--muted)" strokeOpacity="0.6" />
        <text x={M.l + PW / 2} y={VH - 6} textAnchor="middle" fontSize="11.5" fill="var(--muted)">
          {s.svgX}
        </text>
        <text transform={`translate(13 ${M.t + PH / 2}) rotate(-90)`} textAnchor="middle" fontSize="11.5" fill="var(--muted)">
          {s.svgY}
        </text>

        {/* zone labels: each inside its own band (0.8-0.9 and 0.9-1.0% C), at the bottom where no curve is drawn */}
        <ZoneLabel from={HYPER_C} to={TABLE_C_MAX} lines={s.hyperZone} color="var(--warn)" id="hyper" />
        <ZoneLabel from={TABLE_C_MAX} to={X_MAX} lines={s.noTable} color="var(--muted)" id="no-table" />

        {/* the drawn curves of Figure 6.11 */}
        {fig6_11.curves.map((c) => {
          const end = c.points[c.points.length - 1]!;
          const on = Math.abs(Number(c.param) - grainSize) < 1e-9;
          return (
            <g key={c.key} data-curve={c.key}>
              <path d={poly(c.points)} fill="none" stroke="var(--muted)" strokeOpacity={on ? 0.9 : 0.6} strokeWidth={on ? 1.8 : 1.2} style={{ transition: `stroke-width ${EASE}` }} />
              <text x={sx(end[0]) + 4} y={sy(end[1]) + 4} fontSize="10" fill="var(--muted)" className="num">
                {digits(Number(c.param), { digits: 0 })}
              </text>
            </g>
          );
        })}

        {/* Table 6.3 cells, grain sizes 6-8 */}
        {TABLE6_3_GRAIN_SIZES.map((gs) =>
          table6_3.percent.map((C, i) => {
            const v = table6_3.baseDI[gs][i];
            if (v == null) return null;
            const on = Math.abs(gs - grainSize) < 1e-9;
            return <circle key={`${gs}-${i}`} cx={sx(C)} cy={sy(v)} r={on ? 2.8 : 2} fill="var(--ink)" opacity={on ? 0.85 : 0.35} data-cell={`${gs}-${C}`} />;
          }),
        )}

        {/* the chosen grain size, as computed */}
        {curve.length > 1 && (
          <path key={grainSize} d={poly(curve.map((p) => [p.C, p.DI] as const))} fill="none" stroke="var(--action)" strokeWidth="2.6" className="anim-fade" data-engine-curve />
        )}

        {/* current point */}
        {point && (
          <g data-point-c={point.C} data-point-di={point.DI}>
            <path
              fill="none"
              stroke="var(--action)"
              strokeWidth="1.2"
              strokeDasharray="3 3"
              style={css({ d: `path('M${sx(0)},${sy(point.DI)} L${sx(point.C)},${sy(point.DI)} L${sx(point.C)},${sy(0)}')`, transition: `d ${EASE}` })}
            />
            <g style={css({ transform: `translate(${sx(point.C)}px, ${sy(point.DI)}px)`, transition: `transform ${EASE}` })}>
              <circle r="6.5" fill="var(--action)" stroke="var(--surface)" strokeWidth="2.2" />
            </g>
          </g>
        )}
      </svg>
      <figcaption className="mt-1 text-xs text-muted">{s.fig611Desc}</figcaption>
      <ul className="mt-3 grid gap-1.5 text-[13px] sm:grid-cols-2">
        <li className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <svg width="36" height="12" aria-hidden="true">
            <line x1="2" y1="6" x2="34" y2="6" stroke="var(--muted)" strokeWidth="1.3" />
          </svg>
          <span>{s.drawn}</span>
          <ProvenanceList items={[figureProvenance(fig6_11)]} />
        </li>
        <li className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <svg width="36" height="12" aria-hidden="true">
            <circle cx="18" cy="6" r="2.8" fill="var(--ink)" />
          </svg>
          <span>{s.tablePoints}</span>
          <ProvenanceList items={[tableProv]} />
        </li>
        <li className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <svg width="36" height="12" aria-hidden="true">
            <line x1="2" y1="6" x2="34" y2="6" stroke="var(--action)" strokeWidth="2.6" />
          </svg>
          <span>
            {s.engineCurve} <span className="num">{isolate(`ASTM ${digits(grainSize, { digits: 1 })}`)}</span>
          </span>
          <ProvenanceList items={curveProvenance} />
        </li>
      </ul>
    </figure>
  );
}
