/**
 * Home hero: a Jominy bar standing on its quenched end over the water jet, coloured along its length by
 * the hardness ramp from a selectable book curve (Fig 6.9(a), p.115). A pointer shows the position, the
 * HRC read on the curve and the cooling rate at 700 °C (Fig 6.10 top scale), each with its badges.
 * All values come from src/lib; this component only maps them to drawing coordinates.
 */
import { useId, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { bookFacts } from '../data/book/bookFacts';
import { t } from '../i18n/ar';
import { digits, formatInchMm, formatJominy, formatQuantity, isolate, NO_VALUE, sourceItemAr } from '../i18n/format';
import { curveHalfMartensite, curveHardnessAt, drawnRangeIn, figureProvenance, sampleCurve } from '../lib/figureCurve';
import { coolingRateAt } from '../lib/jominy';
import type { ProvenanceItem, Result } from '../lib/result';
import { FORMULAS } from '../lib/formulas';
import { inchesToSixteenths, sixteenthsToInches } from '../lib/units';
import { bookCurves } from '../state/bookCurves';
import { hardnessColor, RAMP_STOPS } from '../theme/ramp';
import { ProvenanceList } from './ProvenanceBadge';

/* ---------------- drawing geometry (SVG user units) ---------------- */
const VB_W = 368;
const VB_H = 486;
const PX_PER_IN = 88; // the bar is drawn to scale: 1 in wide, 4 in long
const BAR_X0 = 256;
const BAR_W = PX_PER_IN;
const BAR_X1 = BAR_X0 + BAR_W;
const BAR_TOP = 20;
const BAR_BOTTOM = BAR_TOP + 4 * PX_PER_IN; // 372
const BAR_CX = BAR_X0 + BAR_W / 2;
const CX0 = 54; // 20 HRC
const CX1 = 228; // 70 HRC
const HRC_MIN = 20;
const HRC_MAX = 70;
const CHART_TOP_IN = 2; // Fig 6.9 runs to 50 mm (about 2 in)

const yOf = (inch: number) => BAR_BOTTOM - inch * PX_PER_IN;
const inchOf = (y: number) => (BAR_BOTTOM - y) / PX_PER_IN;
const xOfHrc = (h: number) => CX0 + ((h - HRC_MIN) / (HRC_MAX - HRC_MIN)) * (CX1 - CX0);

/* jet geometry from the book's set-up (p.114): orifice 1/2 in wide, 1/2 in below the bar end */
const jominySetup = bookFacts.find((f) => f.id === 'jominy-setup')!;
const ORIFICE_IN = jominySetup.values.find((v) => v.what === 'orifice diameter')!.value;
const GAP_IN = jominySetup.values.find((v) => v.what === 'orifice to bar end')!.value;
const NOZZLE_TOP = BAR_BOTTOM + GAP_IN * PX_PER_IN;
const JET_W = ORIFICE_IN * PX_PER_IN;

const MAX_IN = 4;
const DEFAULT_IN = sixteenthsToInches(6);

/** the pointer position is set by the user ('input'); its mm and J forms are unit conversions */
const positionProv: ProvenanceItem[] = [{ badge: 'input', formula: FORMULAS.unitConversion() }];

function Bounded({ r, digitsN }: { r: Result; digitsN: number }) {
  if (r.value != null) return <span className="num">{formatQuantity(r.value, r.unit, { digits: digitsN })}</span>;
  if (r.bound?.lower !== undefined)
    return (
      <span>
        {t.hero.above} <span className="num">{formatQuantity(r.bound.lower, r.unit, { digits: digitsN })}</span>
      </span>
    );
  if (r.bound?.upper !== undefined)
    return (
      <span>
        {t.hero.below} <span className="num">{formatQuantity(r.bound.upper, r.unit, { digits: digitsN })}</span>
      </span>
    );
  return <span>{NO_VALUE}</span>;
}

function Row({ label, children, prov, note }: { label: string; children: ReactNode; prov: readonly ProvenanceItem[]; note?: string | null }) {
  return (
    <div className="border-b border-hairline py-2.5 last:border-b-0">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
        <div className="text-lg leading-7 font-semibold">{children}</div>
        <ProvenanceList items={prov} />
      </div>
      {note && <div className="mt-0.5 text-xs text-warn">{note}</div>}
    </div>
  );
}

export function JominyHero() {
  const uid = useId().replace(/:/g, '');
  const [curveId, setCurveId] = useState(bookCurves[0]!.id);
  const [posIn, setPosIn] = useState(DEFAULT_IN);
  const [dragging, setDragging] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const curve = bookCurves.find((c) => c.id === curveId)!;

  /* ----- science: all from src/lib ----- */
  const layers = useMemo(
    () =>
      bookCurves.map((c) => {
        const [a, b] = drawnRangeIn(c);
        return { c, a, b, samples: sampleCurve(c, 72) };
      }),
    [],
  );
  const half = useMemo(() => curveHalfMartensite(curve, curve.carbonWt), [curve]);
  const hrc = curveHardnessAt(curve, posIn);
  const J = inchesToSixteenths(posIn);
  const rate = coolingRateAt(J);
  const h50 = half.hardness.value;

  /* ----- pointer on the bar ----- */
  const setFromEvent = (e: ReactPointerEvent) => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    setPosIn(Math.min(MAX_IN, Math.max(0, inchOf(p.y))));
  };

  const yPos = yOf(posIn);
  const rateDigits = rate.value != null && rate.value < 10 ? 1 : 0;
  const curveProv = [figureProvenance(curve.figure)];

  return (
    <section aria-labelledby={`${uid}-title`} className="rounded-2xl border border-hairline bg-surface p-4 shadow-card sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`${uid}-title`} className="text-lg font-bold">
            {t.hero.title}
          </h2>
          <p className="mt-1 text-sm leading-6 text-muted">{t.hero.caption}</p>
        </div>
      </div>

      {/* curve picker */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span id={`${uid}-picker`} className="text-xs text-muted">
          {t.hero.curvePicker}
        </span>
        <div role="radiogroup" aria-labelledby={`${uid}-picker`} className="flex flex-wrap gap-1.5">
          {bookCurves.map((c) => {
            const on = c.id === curveId;
            return (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setCurveId(c.id)}
                className={`num rounded-full border px-3 py-1 text-[13px] transition-colors duration-300 ${on ? 'border-action bg-action text-action-ink' : 'border-hairline bg-surface text-ink hover:border-action'}`}
              >
                {isolate(c.steel)}
              </button>
            );
          })}
        </div>
        <ProvenanceList items={curveProv} />
        <span className="text-xs text-muted">{t.hero.bookCurve}</span>
      </div>

      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
        <div className="mx-auto w-full max-w-[30rem]">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${VB_W} ${VB_H}`}
            className="block h-auto w-full select-none"
            role="img"
            aria-labelledby={`${uid}-svgdesc`}
          >
            <desc id={`${uid}-svgdesc`}>{t.hero.caption}</desc>
            <defs>
              <pattern id={`${uid}-hatch`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="7" height="7" fill="var(--paper)" />
                <line x1="0" y1="0" x2="0" y2="7" stroke="var(--hairline)" strokeWidth="2.4" />
              </pattern>
              {layers.map(({ c, a, b, samples }) => (
                <linearGradient key={c.id} id={`${uid}-g-${c.curveKey}`} gradientUnits="userSpaceOnUse" x1="0" y1={yOf(a)} x2="0" y2={yOf(b)}>
                  {samples.map((s) => (
                    <stop key={s.positionIn} offset={(s.positionIn - a) / (b - a)} stopColor={hardnessColor(s.hrc)} />
                  ))}
                </linearGradient>
              ))}
              <clipPath id={`${uid}-barclip`}>
                <rect x={BAR_X0} y={BAR_TOP} width={BAR_W} height={BAR_BOTTOM - BAR_TOP} rx="5" />
              </clipPath>
            </defs>

            {/* ---------- chart: HRC (horizontal) against distance (vertical, shared with the bar) ---------- */}
            <g fontSize="10.5" fill="var(--muted)">
              {[20, 30, 40, 50, 60, 70].map((h) => (
                <g key={h}>
                  <line x1={xOfHrc(h)} x2={xOfHrc(h)} y1={yOf(CHART_TOP_IN)} y2={BAR_BOTTOM} stroke="var(--hairline)" />
                  <text x={xOfHrc(h)} y={yOf(CHART_TOP_IN) - 7} textAnchor="middle" className="num">
                    {digits(h)}
                  </text>
                </g>
              ))}
              {[0, 8, 16, 24, 32].map((j) => (
                <g key={j}>
                  <line x1={CX0} x2={CX1} y1={yOf(sixteenthsToInches(j))} y2={yOf(sixteenthsToInches(j))} stroke="var(--hairline)" />
                  <text x={CX0 - 16} y={yOf(sixteenthsToInches(j)) + 3.5} textAnchor="middle" className="num">
                    {digits(j)}
                  </text>
                </g>
              ))}
              <text x={CX1} y={yOf(CHART_TOP_IN) - 21} textAnchor="middle" fontSize="9.5" className="num">
                {isolate('HRC')}
              </text>
              <text x={CX0 - 16} y={BAR_BOTTOM + 22} textAnchor="middle" className="num">
                {isolate('J')}
              </text>
              <text x={CX0 - 16} y={BAR_BOTTOM + 35} textAnchor="middle" fontSize="9" className="num">
                {isolate('1/16 in')}
              </text>
            </g>

            {/* selected steel, large */}
            <text x={(CX0 + CX1) / 2} y={70} textAnchor="middle" fontSize="22" fontWeight="600" fill="var(--ink)" className="num">
              {isolate(curve.steel)}
            </text>
            <text x={(CX0 + CX1) / 2} y={90} textAnchor="middle" fontSize="11" fill="var(--muted)">
              {sourceItemAr(curve.figure.source.id)}
            </text>

            {/* curve layers: crossfade between book curves (0.5 s) */}
            {layers.map(({ c, samples }) => (
              <polyline
                key={c.id}
                points={samples.map((s) => `${xOfHrc(s.hrc).toFixed(2)},${yOf(s.positionIn).toFixed(2)}`).join(' ')}
                fill="none"
                stroke={`url(#${uid}-g-${c.curveKey})`}
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ opacity: c.id === curveId ? 1 : 0, transition: 'opacity 0.5s ease' }}
              />
            ))}

            {/* 50% martensite hardness: always a dashed indigo line */}
            {h50 != null && (
              <g>
                <line x1={xOfHrc(h50)} x2={xOfHrc(h50)} y1={yOf(CHART_TOP_IN)} y2={BAR_BOTTOM} stroke="var(--indigo)" strokeWidth="1.6" strokeDasharray="5 4" />
                <text x={xOfHrc(h50)} y={yOf(CHART_TOP_IN) - 36} textAnchor="middle" fontSize="10.5" fill="var(--indigo)" fontWeight="600">
                  {t.ramp.halfMartensite}
                </text>
                <text x={xOfHrc(h50)} y={yOf(CHART_TOP_IN) - 23} textAnchor="middle" fontSize="10" fill="var(--indigo)" className="num">
                  {formatQuantity(h50, 'HRC', { digits: 1 })}
                </text>
              </g>
            )}

            {/* ---------- the bar ---------- */}
            <g clipPath={`url(#${uid}-barclip)`}>
              <rect x={BAR_X0} y={BAR_TOP} width={BAR_W} height={BAR_BOTTOM - BAR_TOP} fill={`url(#${uid}-hatch)`} />
              {layers.map(({ c, a, b }) => (
                <rect
                  key={c.id}
                  x={BAR_X0}
                  y={yOf(b)}
                  width={BAR_W}
                  height={yOf(a) - yOf(b)}
                  fill={`url(#${uid}-g-${c.curveKey})`}
                  style={{ opacity: c.id === curveId ? 1 : 0, transition: 'opacity 0.5s ease' }}
                />
              ))}
              {/* soft cylinder shading */}
              <rect x={BAR_X0} y={BAR_TOP} width={BAR_W * 0.22} height={BAR_BOTTOM - BAR_TOP} fill="#fff" opacity="0.14" />
              <rect x={BAR_X1 - BAR_W * 0.18} y={BAR_TOP} width={BAR_W * 0.18} height={BAR_BOTTOM - BAR_TOP} fill="#000" opacity="0.1" />
            </g>
            <rect x={BAR_X0} y={BAR_TOP} width={BAR_W} height={BAR_BOTTOM - BAR_TOP} rx="5" fill="none" stroke="var(--ink)" strokeOpacity="0.55" strokeWidth="1.2" />
            <text x={BAR_CX} y={(BAR_TOP + yOf(CHART_TOP_IN)) / 2} textAnchor="middle" fontSize="10.5" fill="var(--muted)">
              {t.hero.notDrawn}
            </text>

            {/* 50% martensite position on the bar and chart (moves over 0.5 s) */}
            {half.value != null && (
              <g style={{ transform: `translateY(${yOf(half.value)}px)`, transition: 'transform 0.5s ease' }}>
                <line x1={CX0} x2={BAR_X1} y1="0" y2="0" stroke="var(--indigo)" strokeWidth="1.6" strokeDasharray="5 4" />
              </g>
            )}

            {/* ---------- water jet below the quenched end ---------- */}
            <g>
              <rect x={BAR_CX - JET_W / 2} y={BAR_BOTTOM} width={JET_W} height={NOZZLE_TOP - BAR_BOTTOM} fill="var(--action)" opacity="0.28" />
              {[-0.3, 0, 0.3].map((f) => (
                <line
                  key={f}
                  x1={BAR_CX + f * JET_W}
                  x2={BAR_CX + f * JET_W}
                  y1={NOZZLE_TOP}
                  y2={BAR_BOTTOM + 1}
                  stroke="var(--action)"
                  strokeWidth="2"
                  strokeDasharray="7 5"
                  strokeLinecap="round"
                  className="jet-flow"
                />
              ))}
              {/* splash spreading along the quenched face */}
              <path
                d={`M${BAR_CX - JET_W / 2} ${BAR_BOTTOM + 2} Q ${BAR_X0 - 6} ${BAR_BOTTOM + 2} ${BAR_X0 - 18} ${BAR_BOTTOM + 22} M${BAR_CX + JET_W / 2} ${BAR_BOTTOM + 2} Q ${BAR_X1 + 6} ${BAR_BOTTOM + 2} ${BAR_X1 + 14} ${BAR_BOTTOM + 22}`}
                fill="none"
                stroke="var(--action)"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.7"
              />
              <rect x={BAR_CX - JET_W / 2 - 5} y={NOZZLE_TOP} width={JET_W + 10} height={VB_H - NOZZLE_TOP - 4} rx="3" fill="var(--surface)" stroke="var(--ink)" strokeOpacity="0.55" strokeWidth="1.2" />
              <rect x={BAR_CX - JET_W / 2} y={NOZZLE_TOP + 4} width={JET_W} height={VB_H - NOZZLE_TOP - 12} fill="var(--action)" opacity="0.35" />
              <text x={BAR_X0 - 40} y={NOZZLE_TOP + 22} textAnchor="middle" fontSize="11" fill="var(--action)" fontWeight="600">
                {t.hero.water}
              </text>
              <text x={BAR_X0 - 56} y={BAR_BOTTOM + 20} textAnchor="middle" fontSize="10.5" fill="var(--muted)">
                {t.hero.quenchedEnd}
              </text>
            </g>

            {/* ---------- pointer ---------- */}
            <g style={{ transform: `translateY(${yPos}px)`, transition: dragging ? 'none' : 'transform 0.35s ease' }} pointerEvents="none">
              <line x1={CX0} x2={BAR_X1 + 2} y1="0" y2="0" stroke="var(--ink)" strokeWidth="1.2" />
              {hrc.value != null && (
                <circle cx={xOfHrc(hrc.value)} cy="0" r="5" fill={hardnessColor(hrc.value)} stroke="var(--surface)" strokeWidth="2" style={{ transition: 'cx 0.35s ease' }} />
              )}
              <circle cx={BAR_X1 + 12} cy="0" r="9" fill="var(--action)" stroke="var(--surface)" strokeWidth="2" />
              <path d={`M${BAR_X1 + 8} -2.5h8M${BAR_X1 + 8} 2.5h8`} stroke="var(--action-ink)" strokeWidth="1.4" strokeLinecap="round" />
            </g>

            {/* drag area: the bar column only, so the page still scrolls elsewhere */}
            <rect
              x={BAR_X0 - 8}
              y={BAR_TOP - 6}
              width={VB_W - BAR_X0 + 8}
              height={BAR_BOTTOM - BAR_TOP + 12}
              fill="transparent"
              style={{ cursor: 'ns-resize', touchAction: 'none' }}
              aria-hidden="true"
              onPointerDown={(e) => {
                (e.currentTarget as Element).setPointerCapture(e.pointerId);
                setDragging(true);
                setFromEvent(e);
              }}
              onPointerMove={(e) => dragging && setFromEvent(e)}
              onPointerUp={() => setDragging(false)}
              onPointerCancel={() => setDragging(false)}
            >
              <title>{t.hero.dragHint}</title>
            </rect>
          </svg>

          {/* ramp legend (20 -> 65 HRC, same direction as the chart axis) */}
          <div className="mt-2 flex items-center gap-2 text-[11px] text-muted">
            <span>{t.ramp.legend}</span>
            <div dir="ltr" className="flex flex-1 items-center gap-1.5">
              <span className="num">{digits(RAMP_STOPS[2].hrc)}</span>
              <div
                className="h-2 flex-1 rounded-full"
                style={{ background: `linear-gradient(to right, ${Array.from({ length: 10 }, (_, i) => hardnessColor(20 + (i * 45) / 9)).join(', ')})` }}
              />
              <span className="num">{digits(RAMP_STOPS[0].hrc)}</span>
              <span className="num">{isolate('HRC')}</span>
            </div>
          </div>
        </div>

        {/* ---------- readout ---------- */}
        <div className="rounded-xl border border-hairline bg-paper/60 px-4 py-1.5">
          <label htmlFor={`${uid}-slider`} className="block pt-2.5 text-xs text-muted">
            {t.hero.slider}
          </label>
          <input
            id={`${uid}-slider`}
            type="range"
            min={0}
            max={inchesToSixteenths(MAX_IN)}
            step={0.5}
            value={J}
            onChange={(e) => setPosIn(sixteenthsToInches(Number(e.target.value)))}
            aria-valuetext={`${formatJominy(posIn, 1)} ${formatInchMm(posIn)}`}
            className="mt-1 w-full accent-[var(--action)]"
          />
          <Row label={t.hero.position} prov={positionProv}>
            <span className="num">{formatJominy(posIn, 1)}</span>{' '}
            <span className="num text-sm font-normal text-muted">{formatInchMm(posIn, 3, 1)}</span>
          </Row>
          <Row label={`${t.hero.hardness} (${isolate(curve.steel)})`} prov={hrc.provenance} note={hrc.value == null ? t.hero.outOfCurve : null}>
            <span className="inline-flex items-center gap-2">
              {hrc.value != null && <span className="inline-block size-3 rounded-full" style={{ background: hardnessColor(hrc.value) }} aria-hidden="true" />}
              <Bounded r={hrc} digitsN={1} />
            </span>
          </Row>
          <Row
            label={t.hero.coolingRate}
            prov={rate.provenance}
            note={rate.value == null ? t.hero.outOfScale : rate.lowConfidence ? t.hero.lowConfidence : null}
          >
            <Bounded r={rate} digitsN={rateDigits} />
          </Row>
          <Row label={t.hero.halfMartensite} prov={half.hardness.provenance}>
            <span className="num" style={{ color: 'var(--indigo)' }}>
              {formatQuantity(h50, 'HRC', { digits: 1 })}
            </span>
          </Row>
          <Row label={t.hero.halfMartensiteAt} prov={half.provenance}>
            {half.value != null ? (
              <span>
                <span className="num">{formatJominy(half.value, 1)}</span>{' '}
                <span className="num text-sm font-normal text-muted">{formatInchMm(half.value, 3, 1)}</span>
              </span>
            ) : half.bound?.lower !== undefined ? (
              <span className="text-base">
                {t.hero.farther} <span className="num">{formatJominy(half.bound.lower, 1)}</span>
              </span>
            ) : half.bound?.upper !== undefined ? (
              <span className="text-base">
                {t.hero.closer} <span className="num">{formatJominy(half.bound.upper, 1)}</span>
              </span>
            ) : null}
          </Row>
        </div>
      </div>
    </section>
  );
}

