/**
 * Grossmann's master graph, Figure 6.6 (p.113), redrawn from the digitized curves: Dc against DI for each
 * drawn H, the chosen H highlighted (an H between two drawn curves is drawn dashed: interpolated in log10 H),
 * H = infinity as the line DI = Dc (the definition), the current point with drop lines, and optionally the
 * book's dashed construction for its worked example. The plot stays left-to-right; values come from src/lib.
 */
import type { CSSProperties, ReactElement } from 'react';
import { bookFacts } from '../../data/book/bookFacts';
import { fig6_6, fig6_6Construction } from '../../data/book/fig6_6';
import { t } from '../../i18n/ar';
import { digits, isolate } from '../../i18n/format';
import { figureProvenance } from '../../lib/figureCurve';
import { FORMULAS } from '../../lib/formulas';
import type { GrossmannCurvePoint } from '../../lib/grossmann';
import type { ProvenanceItem } from '../../lib/result';
import { inchesToMm } from '../../lib/units';
import { ProvenanceList } from '../ProvenanceBadge';

const W = 600;
const VH = 410;
const M = { l: 58, r: 18, t: 20, b: 46 };
const X_MAX = 6;
const Y_MAX = 4;
const PW = W - M.l - M.r;
const PH = VH - M.t - M.b;
const sx = (di: number) => M.l + (di / X_MAX) * PW;
const sy = (dc: number) => M.t + PH - (dc / Y_MAX) * PH;
const EASE = '450ms cubic-bezier(0.3, 0.7, 0.3, 1)';
const css = (s: Record<string, string | number>): CSSProperties => s as CSSProperties;

/** 'H =' taken from the figure's own curve labels */
const hPrefix = isolate(fig6_6.curves[0]!.label.split('=')[0]!.trim() + ' =');
const hinfLabel = isolate(fig6_6.curves.find((c) => c.param === Infinity)!.label.replace(/\s/g, ''));
const idealFact = bookFacts.find((f) => f.id === 'ideal-quench-DI-equals-Dc')!;
const examplesFact = bookFacts.find((f) => f.id === 'example-fig6_6')!;

const poly = (pts: readonly { DI: number; Dc: number }[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${sx(p.DI).toFixed(1)},${sy(p.Dc).toFixed(1)}`).join(' ');

export interface Fig66ChartProps {
  /** H of the selected medium (null: none chosen) */
  H: number | null;
  /** the curve for H (grossmannCurve) */
  curve: { points: GrossmannCurvePoint[]; interpolated: boolean };
  /** curves used for an interpolated H (formula of its badge) */
  curvesUsed: number[];
  point: { DI: number; Dc: number } | null;
  showExample: boolean;
}

export function Fig66Chart({ H, curve, curvesUsed, point, showExample }: Fig66ChartProps) {
  const drawn = fig6_6.curves.filter((c) => Number.isFinite(c.param as number));
  const xTicks = [0, 1, 2, 3, 4, 5, 6];
  const yTicks = [0, 1, 2, 3, 4];
  const inPlot = point && point.DI <= X_MAX && point.Dc <= Y_MAX;
  const topEnds = drawn.map((c) => c.points[c.points.length - 1]!).filter((p) => p[1] > Y_MAX - 0.1);
  const topPrefixX = topEnds.length ? sx(Math.min(...topEnds.map((p) => p[0]))) - 11 : null;
  const figProv = figureProvenance(fig6_6);
  const legend: { key: string; swatch: ReactElement; label: string; prov: ProvenanceItem[] }[] = [
    {
      key: 'drawn',
      swatch: <line x1="2" y1="6" x2="34" y2="6" stroke="var(--muted)" strokeWidth="1.4" />,
      label: t.grossmann.drawnCurves,
      prov: [figProv],
    },
    {
      key: 'ideal',
      swatch: <line x1="2" y1="6" x2="34" y2="6" stroke="var(--indigo)" strokeWidth="1.6" strokeDasharray="2 3" />,
      label: t.grossmann.idealLine,
      prov: [{ badge: idealFact.provenance, source: idealFact.source }],
    },
  ];
  if (curve.interpolated && curvesUsed.length === 2)
    legend.push({
      key: 'interp',
      swatch: <line x1="2" y1="6" x2="34" y2="6" stroke="var(--action)" strokeWidth="2.4" strokeDasharray="6 4" />,
      label: t.grossmann.interpolatedCurve,
      prov: [{ badge: 'computed', formula: FORMULAS.fig66LogH(curvesUsed) }, figProv],
    });
  if (showExample)
    legend.push({
      key: 'example',
      swatch: <line x1="2" y1="6" x2="34" y2="6" stroke="var(--warn)" strokeWidth="1.6" strokeDasharray="4 3" />,
      label: t.grossmann.construction,
      prov: [figProv, { badge: examplesFact.provenance, source: examplesFact.source }],
    });

  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${VH}`} direction="ltr" className="block w-full" role="img" aria-label={`${t.grossmann.figure}: ${t.grossmann.figureDesc}`}>
        {/* grid and axes */}
        {xTicks.map((v) => (
          <g key={`x${v}`}>
            <line x1={sx(v)} x2={sx(v)} y1={M.t} y2={M.t + PH} stroke="var(--hairline)" />
            <text x={sx(v)} y={M.t + PH + 15} textAnchor="middle" fontSize="11" fill="var(--ink)" className="num">
              {digits(v, { digits: 1, trim: false })}
            </text>
            <text x={sx(v)} y={M.t + PH + 28} textAnchor="middle" fontSize="9.5" fill="var(--muted)" className="num">
              {digits(inchesToMm(v), { digits: 1 })}
            </text>
          </g>
        ))}
        {yTicks.map((v) => (
          <g key={`y${v}`}>
            <line x1={M.l} x2={M.l + PW} y1={sy(v)} y2={sy(v)} stroke="var(--hairline)" />
            <text x={M.l - 8} y={sy(v) - 1} textAnchor="end" fontSize="11" fill="var(--ink)" className="num">
              {digits(v, { digits: 1, trim: false })}
            </text>
            <text x={M.l - 8} y={sy(v) + 10} textAnchor="end" fontSize="9" fill="var(--muted)" className="num">
              {digits(inchesToMm(v), { digits: 1 })}
            </text>
          </g>
        ))}
        <rect x={M.l} y={M.t} width={PW} height={PH} fill="none" stroke="var(--muted)" strokeOpacity="0.6" />
        <text x={M.l + PW / 2} y={VH - 4} textAnchor="middle" fontSize="11.5" fill="var(--muted)">
          {t.grossmann.svgX}
        </text>
        <text transform={`translate(13 ${M.t + PH / 2}) rotate(-90)`} textAnchor="middle" fontSize="11.5" fill="var(--muted)">
          {t.grossmann.svgY}
        </text>

        {/* the drawn curves of the figure */}
        {drawn.map((c) => {
          const pts = c.points.map(([DI, Dc]) => ({ DI, Dc }));
          const end = pts[pts.length - 1]!;
          const on = H != null && Math.abs((c.param as number) - H) < 1e-9;
          return (
            <g key={c.key} data-curve={c.key}>
              <path
                d={poly(pts)}
                fill="none"
                stroke={on ? 'var(--action)' : 'var(--muted)'}
                strokeOpacity={on ? 1 : 0.75}
                strokeWidth={on ? 2.6 : 1.3}
                style={{ transition: `stroke ${EASE}, stroke-width ${EASE}` }}
              />
              {/* curves that leave through the top edge are labelled above it (H value only); the others at the right edge */}
              {end.Dc > Y_MAX - 0.1 ? (
                <text x={sx(end.DI)} y={M.t - 3} fontSize="10" fill={on ? 'var(--action)' : 'var(--muted)'} fontWeight={on ? 600 : 400} textAnchor="middle" className="num" data-label={c.key}>
                  {digits(c.param as number, { digits: 1, trim: false })}
                </text>
              ) : (
                <text x={M.l + PW - 4} y={sy(end.Dc) - 5} fontSize="10" fill={on ? 'var(--action)' : 'var(--muted)'} fontWeight={on ? 600 : 400} textAnchor="end" className="num" data-label={c.key}>
                  {isolate(c.label)}
                </text>
              )}
            </g>
          );
        })}
        {topPrefixX != null && (
          <text x={topPrefixX} y={M.t - 3} fontSize="10" fill="var(--muted)" textAnchor="end" className="num">
            {hPrefix}
          </text>
        )}

        {/* H = infinity: DI = Dc by definition (the drawn line is not used, audit fig66-hinf-line) */}
        <path d={`M${sx(0)},${sy(0)} L${sx(Y_MAX)},${sy(Y_MAX)}`} stroke="var(--indigo)" strokeWidth={H === Infinity ? 2.6 : 1.4} strokeDasharray="2 3" fill="none" style={{ transition: `stroke-width ${EASE}` }} />
        <text x={sx(Y_MAX) - 6} y={sy(Y_MAX) + 14} textAnchor="end" fontSize="10" fill="var(--indigo)" className="num">
          {hinfLabel}
        </text>

        {/* an H between drawn curves */}
        {curve.interpolated && curve.points.length > 1 && (
          <path d={poly(curve.points)} fill="none" stroke="var(--action)" strokeWidth="2.4" strokeDasharray="6 4" className="anim-fade" />
        )}

        {/* the book's construction for its example (Dc = 1 in, H = 5) */}
        {showExample && (
          <path
            d={`M${sx(0)},${sy(fig6_6Construction.readY)} L${sx(fig6_6Construction.readX)},${sy(fig6_6Construction.readY)} L${sx(fig6_6Construction.readX)},${sy(0)}`}
            fill="none"
            stroke="var(--warn)"
            strokeWidth="1.6"
            strokeDasharray="4 3"
            className="anim-fade"
          />
        )}

        {/* current point */}
        {inPlot && point && (
          <g data-point-di={point.DI} data-point-dc={point.Dc}>
            <path
              fill="none"
              stroke="var(--action)"
              strokeWidth="1.3"
              strokeDasharray="3 3"
              style={css({ d: `path('M${sx(0)},${sy(point.Dc)} L${sx(point.DI)},${sy(point.Dc)} L${sx(point.DI)},${sy(0)}')`, transition: `d ${EASE}` })}
            />
            <g style={css({ transform: `translate(${sx(point.DI)}px, ${sy(point.Dc)}px)`, transition: `transform ${EASE}` })}>
              <circle r="6.5" fill="var(--action)" stroke="var(--surface)" strokeWidth="2.2" />
            </g>
          </g>
        )}
      </svg>
      <figcaption className="mt-1 text-xs text-muted">
        {t.grossmann.xAxis}؛ {t.grossmann.yAxis}
      </figcaption>
      <ul className="mt-3 grid gap-1.5 text-[13px] sm:grid-cols-2">
        {legend.map((l) => (
          <li key={l.key} className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <svg width="36" height="12" aria-hidden="true">
              {l.swatch}
            </svg>
            <span>{l.label}</span>
            <ProvenanceList items={l.prov} />
          </li>
        ))}
      </ul>
    </figure>
  );
}
