/**
 * Jominy chart (Recharts): HRC against the distance from the quenched end.
 *  - bottom axis in J (1/16 in) with mm under each label; top axis: cooling rate at 700 °C from the
 *    top scale of Figure 6.10 (book-figure badge in the legend)
 *  - the student's readings drawn with the hardness ramp; the 50% martensite level as a dashed indigo
 *    line; J50 as a dot with a drop line
 *  - optional overlays: the four Fig 6.9(a) curves and the 4145H band of Fig 6.9(b)
 * The chart only maps values from src/lib to drawing coordinates; the plot area stays left-to-right.
 */
import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { Area, CartesianGrid, ComposedChart, Line, ReferenceDot, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { fig6_9a } from '../../data/book/fig6_9a';
import { t } from '../../i18n/ar';
import { digits, isolate } from '../../i18n/format';
import { bandProvenance, bandSamples } from '../../lib/band';
import { figureProvenance } from '../../lib/figureCurve';
import { coolingRateScaleProvenance, coolingRateTicks, positionProvenance, type FiveSteps } from '../../lib/fiveSteps';
import type { ProvenanceItem } from '../../lib/result';
import { inchesToMm, inchesToSixteenths, sixteenthsToInches } from '../../lib/units';
import { bookCurves } from '../../state/bookCurves';
import { hardnessColor } from '../../theme/ramp';
import { ProvenanceList } from '../ProvenanceBadge';

const BOOK_DASH = ['', '7 3', '2 3', '9 3 2 3'];
const BOOK_MAX_J = 32; // Fig 6.9 runs to 50.8 mm = 2 in

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const m = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!m) return;
    setReduced(m.matches);
    const on = () => setReduced(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return reduced;
}

const tickStep = (maxJ: number) => (maxJ <= 10 ? 1 : maxJ <= 20 ? 2 : 4);

interface TickProps {
  x?: number;
  y?: number;
  payload?: { value: number };
}

function BottomTick({ x = 0, y = 0, payload }: TickProps) {
  const J = payload?.value ?? 0;
  return (
    <g transform={`translate(${x},${y})`}>
      <text dy={13} textAnchor="middle" fontSize={11} fill="var(--ink)" className="num">
        {digits(J, { digits: 1 })}
      </text>
      <text dy={26} textAnchor="middle" fontSize={9.5} fill="var(--muted)" className="num">
        {digits(inchesToMm(sixteenthsToInches(J)), { digits: 1 })}
      </text>
    </g>
  );
}

export interface JominyChartProps {
  steps: FiveSteps;
  showBookCurves: boolean;
  showBand: boolean;
  /** fixed size (report / print); otherwise the chart fills its container */
  width?: number;
  height?: number;
  /** extra legend content (overlay toggles) */
  controls?: ReactNode;
}

function LegendItem({ swatch, label, prov }: { swatch: ReactNode; label: string; prov: readonly ProvenanceItem[] }) {
  return (
    <li className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span aria-hidden="true" className="inline-flex w-7 justify-center">
        {swatch}
      </span>
      <span className="text-[13px]">{label}</span>
      <ProvenanceList items={prov} />
    </li>
  );
}

export function JominyChart({ steps, showBookCurves, showBand, width, height = 380, controls }: JominyChartProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const reduced = useReducedMotion();
  const animate = !reduced && width === undefined;
  const data = useMemo(() => steps.readings.map((r) => ({ J: r.J, hrc: r.hrc })), [steps.readings]);
  const h50 = steps.h50?.value ?? null;
  const j50 = steps.j50?.value ?? null;

  const lastJ = data.length ? Math.max(...data.map((d) => d.J)) : 0;
  const wantJ = Math.max(lastJ, showBookCurves || showBand ? BOOK_MAX_J : 0, 8);
  const step = tickStep(wantJ);
  const maxJ = Math.ceil((wantJ + (wantJ === lastJ ? 0.25 : 0)) / step) * step;
  const xTicks = Array.from({ length: Math.floor(maxJ / step) + 1 }, (_, i) => i * step);
  const rateTicks = coolingRateTicks(maxJ);

  const hrcs = data.map((d) => d.hrc);
  const yMin = Math.min(20, ...hrcs.map((h) => Math.floor(h / 10) * 10));
  const yMax = Math.max(70, ...hrcs.map((h) => Math.ceil(h / 10) * 10));
  const yTicks = Array.from({ length: (yMax - yMin) / 10 + 1 }, (_, i) => yMin + i * 10);

  const book = useMemo(
    () => bookCurves.map((c, i) => ({ id: c.id, steel: c.steel, dash: BOOK_DASH[i % BOOK_DASH.length]!, pts: c.points.map(([x, hrc]) => ({ J: inchesToSixteenths(x), hrc })) })),
    [],
  );
  const band = useMemo(() => bandSamples().map((s) => ({ J: s.J, range: [s.lower, s.upper] as [number, number] })), []);

  // ramp along the student's curve: offsets over the J range of the readings
  const spanJ = data.length > 1 ? data[data.length - 1]!.J - data[0]!.J : 0;
  const stroke = spanJ > 0 ? `url(#${uid}-ramp)` : hardnessColor(data[0]?.hrc ?? 45);

  const chart = (
    <ComposedChart data={data} margin={{ top: 8, right: 16, bottom: 4, left: 4 }} {...(width ? { width, height } : {})}>
      <defs>
        <linearGradient id={`${uid}-ramp`} x1="0" y1="0" x2="1" y2="0">
          {spanJ > 0 && data.map((d, i) => <stop key={i} offset={(d.J - data[0]!.J) / spanJ} stopColor={hardnessColor(d.hrc)} />)}
        </linearGradient>
      </defs>
      <CartesianGrid stroke="var(--hairline)" strokeDasharray="0" />
      <XAxis
        xAxisId="J"
        type="number"
        dataKey="J"
        domain={[0, maxJ]}
        ticks={xTicks}
        interval={0}
        allowDataOverflow
        tick={<BottomTick />}
        height={36}
        stroke="var(--muted)"
      />
      <XAxis
        xAxisId="rate"
        orientation="top"
        type="number"
        dataKey="J"
        domain={[0, maxJ]}
        ticks={rateTicks.map((m) => m.J)}
        // marks crowd near the quenched end on a long axis: labels that would overlap are skipped
        interval="preserveStart"
        minTickGap={4}
        allowDataOverflow
        tickFormatter={(J: number) => digits(rateTicks.find((m) => Math.abs(m.J - J) < 1e-6)?.rateCPerS ?? NaN, { digits: 0 })}
        tick={{ fontSize: 10.5, fill: 'var(--muted)' }}
        height={22}
        stroke="var(--muted)"
      />
      <YAxis type="number" domain={[yMin, yMax]} ticks={yTicks} interval={0} width={34} tick={{ fontSize: 11, fill: 'var(--ink)' }} stroke="var(--muted)" />

      {showBand && (
        <Area
          xAxisId="J"
          data={band}
          dataKey="range"
          type="linear"
          stroke="var(--teal)"
          strokeDasharray="4 3"
          fill="var(--teal)"
          fillOpacity={0.12}
          isAnimationActive={animate}
          animationDuration={600}
        />
      )}
      {showBookCurves &&
        book.map((c) => (
          <Line
            key={c.id}
            xAxisId="J"
            data={c.pts}
            dataKey="hrc"
            type="linear"
            stroke="var(--muted)"
            strokeWidth={1.3}
            strokeDasharray={c.dash}
            dot={false}
            activeDot={false}
            isAnimationActive={animate}
            animationDuration={600}
          />
        ))}

      {h50 != null && <ReferenceLine xAxisId="J" y={h50} stroke="var(--indigo)" strokeWidth={1.6} strokeDasharray="6 4" ifOverflow="extendDomain" />}

      <Line
        xAxisId="J"
        dataKey="hrc"
        type="linear"
        stroke={stroke}
        strokeWidth={2.6}
        isAnimationActive={animate}
        animationDuration={700}
        dot={(p: { cx?: number; cy?: number; index?: number; payload?: { hrc: number } }) => (
          <circle key={p.index} cx={p.cx} cy={p.cy} r={3.6} fill={hardnessColor(p.payload?.hrc ?? 45)} stroke="var(--surface)" strokeWidth={1.2} />
        )}
        activeDot={false}
      />

      {h50 != null && j50 != null && (
        <>
          <ReferenceLine
            xAxisId="J"
            segment={[
              { x: j50, y: h50 },
              { x: j50, y: yMin },
            ]}
            stroke="var(--indigo)"
            strokeWidth={1.4}
            strokeDasharray="3 3"
          />
          <ReferenceDot xAxisId="J" x={j50} y={h50} r={5.5} fill="var(--indigo)" stroke="var(--surface)" strokeWidth={2} />
        </>
      )}
    </ComposedChart>
  );

  const studentSwatch = (
    <svg width="28" height="10">
      <line x1="2" y1="5" x2="26" y2="5" stroke={`url(#${uid}-legend)`} strokeWidth="3" strokeLinecap="round" />
      <defs>
        <linearGradient id={`${uid}-legend`}>
          <stop offset="0" stopColor={hardnessColor(65)} />
          <stop offset="0.5" stopColor={hardnessColor(45)} />
          <stop offset="1" stopColor={hardnessColor(20)} />
        </linearGradient>
      </defs>
    </svg>
  );
  const dashed = (color: string, dash: string, w = 1.6) => (
    <svg width="28" height="10">
      <line x1="1" y1="5" x2="27" y2="5" stroke={color} strokeWidth={w} strokeDasharray={dash} />
    </svg>
  );

  return (
    <figure className="m-0">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span className="flex flex-wrap items-center gap-1.5">
          {t.jominy.chart.topAxis} <ProvenanceList items={coolingRateScaleProvenance} />
        </span>
      </div>
      <div dir="ltr" className="w-full" role="img" aria-label={`${t.jominy.chart.title}: ${t.jominy.chart.desc}`}>
        {width ? (
          chart
        ) : (
          <ResponsiveContainer width="100%" height={height}>
            {chart}
          </ResponsiveContainer>
        )}
      </div>
      <figcaption className="mt-1 text-xs text-muted">{t.jominy.chart.bottomAxis}</figcaption>
      {data.length < 2 && <p className="mt-2 text-sm text-muted">{t.jominy.chart.noData}</p>}

      <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
        {data.length > 0 && <LegendItem swatch={studentSwatch} label={t.jominy.chart.student} prov={positionProvenance} />}
        {h50 != null && steps.h50 && (
          <LegendItem swatch={dashed('var(--indigo)', '6 4')} label={`${t.jominy.chart.h50} ${isolate(`${digits(h50, { digits: 1 })} HRC`)}`} prov={steps.h50.provenance} />
        )}
        {j50 != null && steps.j50 && (
          <LegendItem
            swatch={
              <svg width="12" height="12">
                <circle cx="6" cy="6" r="5" fill="var(--indigo)" />
              </svg>
            }
            label={t.jominy.chart.j50}
            prov={steps.j50.provenance.filter((p) => p.badge === 'computed')}
          />
        )}
        {showBookCurves &&
          book.map((c) => (
            <LegendItem key={c.id} swatch={dashed('var(--muted)', c.dash, 1.4)} label={isolate(c.steel)} prov={[figureProvenance(fig6_9a)]} />
          ))}
        {showBand && <LegendItem swatch={dashed('var(--teal)', '4 3', 6)} label={t.jominy.chart.band} prov={bandProvenance.filter((p) => p.badge === 'book-figure')} />}
      </ul>
      {controls}
    </figure>
  );
}
