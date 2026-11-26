/**
 * Figure 6.12 (p.117) redrawn on the book's axes (0-3.6 wt%, factor 1-3.8): the drawn line of each element,
 * the Table 6.3 cells (p.122) on top, and the current content of each element as the engine computes it.
 * An element whose content is outside the book's range gets a mark on the x axis only (no value is drawn).
 */
import type { CSSProperties } from 'react';
import { fig6_12 } from '../../data/book/fig6_12';
import { table6_3, TABLE6_3_ELEMENTS, type Element } from '../../data/book/table6_3';
import { t } from '../../i18n/ar';
import { digits } from '../../i18n/format';
import { figureProvenance } from '../../lib/figureCurve';
import type { ProvenanceItem } from '../../lib/result';
import { ProvenanceList } from '../ProvenanceBadge';

const W = 600;
const VH = 400;
const M = { l: 50, r: 18, t: 16, b: 44 };
const X_MAX = 3.6;
const Y_MIN = 1;
const Y_MAX = 3.8;
const PW = W - M.l - M.r;
const PH = VH - M.t - M.b;
const sx = (x: number) => M.l + (x / X_MAX) * PW;
const sy = (y: number) => M.t + PH - ((y - Y_MIN) / (Y_MAX - Y_MIN)) * PH;
const EASE = '450ms cubic-bezier(0.3, 0.7, 0.3, 1)';
const css = (s: Record<string, string | number>): CSSProperties => s as CSSProperties;

/** one colour per element (tokens only); the symbol is always written beside the line as well */
export const ELEMENT_COLOR: Record<Element, string> = {
  Mn: 'var(--indigo)',
  Cr: 'var(--teal)',
  Mo: 'var(--action)',
  Si: 'var(--warn)',
  Ni: 'var(--ink)',
};

const poly = (pts: readonly (readonly [number, number])[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${sx(Math.max(0, x)).toFixed(1)},${sy(y).toFixed(1)}`).join(' ');

export interface Fig612ChartProps {
  /** current content (wt%) and computed factor (null outside the book's range) of each element */
  current: Record<Element, { wt: number; value: number | null }>;
}

export function Fig612Chart({ current }: Fig612ChartProps) {
  const s = t.factors;
  const xTicks = Array.from({ length: 10 }, (_, i) => i * 0.4);
  const yTicks = [1, 1.4, 1.8, 2.2, 2.6, 3.0, 3.4, 3.8];
  const tableProv: ProvenanceItem = { badge: 'book-table', source: table6_3.source };
  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${VH}`} direction="ltr" className="block w-full" role="img" aria-label={`${s.fig612}: ${s.fig612Desc}`}>
        <defs>
          <clipPath id="fig612-plot">
            <rect x={M.l} y={M.t} width={PW} height={PH} />
          </clipPath>
        </defs>
        {xTicks.map((v, i) => (
          <g key={`x${i}`}>
            <line x1={sx(v)} x2={sx(v)} y1={M.t} y2={M.t + PH} stroke="var(--hairline)" />
            <text x={sx(v)} y={M.t + PH + 15} textAnchor="middle" fontSize="11" fill="var(--ink)" className="num">
              {digits(v, { digits: 1, trim: false })}
            </text>
          </g>
        ))}
        {yTicks.map((v, i) => (
          <g key={`y${i}`}>
            <line x1={M.l} x2={M.l + PW} y1={sy(v)} y2={sy(v)} stroke="var(--hairline)" />
            <text x={M.l - 8} y={sy(v) + 4} textAnchor="end" fontSize="11" fill="var(--ink)" className="num">
              {digits(v, { digits: 1, trim: false })}
            </text>
          </g>
        ))}
        <rect x={M.l} y={M.t} width={PW} height={PH} fill="none" stroke="var(--muted)" strokeOpacity="0.6" />
        <text x={M.l + PW / 2} y={VH - 6} textAnchor="middle" fontSize="11.5" fill="var(--muted)">
          {s.alloyX}
        </text>
        <text transform={`translate(13 ${M.t + PH / 2}) rotate(-90)`} textAnchor="middle" fontSize="11.5" fill="var(--muted)">
          {s.alloyY}
        </text>

        <g clipPath="url(#fig612-plot)">
          {fig6_12.curves.map((c) => {
            const el = c.key as Element;
            return <path key={c.key} d={poly(c.points)} fill="none" stroke={ELEMENT_COLOR[el]} strokeOpacity="0.55" strokeWidth="1.6" data-curve={c.key} />;
          })}
          {TABLE6_3_ELEMENTS.map((el) =>
            table6_3.percent.map((x, i) => {
              const v = table6_3.factors[el][i];
              return v == null ? null : <circle key={`${el}-${i}`} cx={sx(x)} cy={sy(v)} r="2.1" fill={ELEMENT_COLOR[el]} data-cell={`${el}-${x}`} />;
            }),
          )}
        </g>

        {/* element labels at the end of each drawn line (inside the frame) */}
        {fig6_12.curves.map((c) => {
          const el = c.key as Element;
          const inside = c.points.filter(([, y]) => y <= Y_MAX);
          const end = inside[inside.length - 1]!;
          return (
            <text key={`l-${c.key}`} x={Math.min(sx(end[0]) + 5, M.l + PW - 16)} y={Math.max(sy(end[1]) - 4, M.t + 12)} fontSize="11.5" fontWeight="600" fill={ELEMENT_COLOR[el]} className="num">
              {c.label}
            </text>
          );
        })}

        {/* current contents */}
        {TABLE6_3_ELEMENTS.map((el) => {
          const p = current[el];
          if (p.wt <= 0) return null;
          if (p.value == null)
            return (
              <g key={`p-${el}`} style={css({ transform: `translate(${sx(Math.min(p.wt, X_MAX))}px, ${M.t + PH}px)`, transition: `transform ${EASE}` })} data-out-of-range={el}>
                <path d="M-5,-9 L5,-9 L0,-1 Z" fill="var(--warn)" />
              </g>
            );
          return (
            <g key={`p-${el}`} style={css({ transform: `translate(${sx(p.wt)}px, ${sy(p.value)}px)`, transition: `transform ${EASE}` })} data-point={el}>
              <circle r="6" fill={ELEMENT_COLOR[el]} stroke="var(--surface)" strokeWidth="2.2" />
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-1 text-xs text-muted">{s.fig612Desc}</figcaption>
      <ul className="mt-3 grid gap-1.5 text-[13px] sm:grid-cols-2">
        <li className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <svg width="36" height="12" aria-hidden="true">
            <line x1="2" y1="6" x2="34" y2="6" stroke="var(--muted)" strokeWidth="1.6" />
          </svg>
          <span>{s.drawnLines}</span>
          <ProvenanceList items={[figureProvenance(fig6_12)]} />
        </li>
        <li className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <svg width="36" height="12" aria-hidden="true">
            <circle cx="18" cy="6" r="2.4" fill="var(--muted)" />
          </svg>
          <span>{s.tableCells}</span>
          <ProvenanceList items={[tableProv]} />
        </li>
      </ul>
    </figure>
  );
}
