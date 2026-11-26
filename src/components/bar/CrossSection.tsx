/**
 * Cross-section of a quenched round bar: a disc coloured radially by the hardness ramp (centre to surface),
 * the 50% martensite ring as a dashed indigo circle with its radius, and the four radii of Figure 6.10
 * marked with their HRC. Radii the figure or the Jominy data do not cover are hatched.
 * Colours, radii and positions change over 0.45 s (CSS transitions; off under prefers-reduced-motion).
 * Pure presentation: values come from barHardness() and src/lib/barSection.ts.
 */
import { useId, type CSSProperties } from 'react';
import { t } from '../../i18n/ar';
import { digits, isolate } from '../../i18n/format';
import type { BarProfile } from '../../lib/bar';
import { radialSamples, sectionRing } from '../../lib/barSection';
import { hardnessColor, HALF_MARTENSITE_COLOR, RAMP_STOPS } from '../../theme/ramp';

const VB = 300;
const C = VB / 2;
const R_MAX = 122;
const EASE = '450ms cubic-bezier(0.3, 0.7, 0.3, 1)';

/** SVG geometry properties (r, transform) set as CSS so they can transition */
const geo = (s: Record<string, string | number>): CSSProperties => s as CSSProperties;

/**
 * A label on a small surface-coloured background, so it stays readable where it crosses the coloured disc
 * or the dashed ring. Centred on x = 0; `y` is the text baseline. Width from the mono font (about 0.62 em per character).
 */
function LabelChip({ text, y, fontSize, fill, weight = 400 }: { text: string; y: number; fontSize: number; fill: string; weight?: number }) {
  const w = text.length * fontSize * 0.62 + 8;
  const h = fontSize + 5;
  return (
    <g data-label-chip>
      <rect x={-w / 2} y={y - fontSize * 0.82 - 2.5} width={w} height={h} rx="3" fill="var(--surface)" fillOpacity="0.9" stroke="var(--hairline)" strokeWidth="0.8" />
      <text y={y} textAnchor="middle" fontSize={fontSize} className="num" fill={fill} fontWeight={weight}>
        {isolate(text)}
      </text>
    </g>
  );
}

export function CrossSection({ profile, scale = 1, label }: { profile: BarProfile; scale?: number; label: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const R = R_MAX * Math.max(0.18, Math.min(1, scale));
  const samples = radialSamples(profile);
  const ring = sectionRing(profile);
  const ringR = ring.rFraction != null ? ring.rFraction * R : 0;
  // a hidden stop keeps the colour of its covered neighbour, so a fade never passes through grey
  const fallback = samples.find((s) => s.hrc != null)?.hrc ?? 45;
  let last = fallback;

  return (
    <svg viewBox={`0 0 ${VB} ${VB}`} direction="ltr" className="block w-full max-w-[19rem]" role="img" aria-label={label}>
      <defs>
        <radialGradient id={`${uid}-hrc`} cx="0.5" cy="0.5" r="0.5">
          {samples.map((s) => {
            if (s.hrc != null) last = s.hrc;
            return (
              <stop
                key={s.rFraction}
                offset={s.rFraction}
                style={{ stopColor: hardnessColor(last), stopOpacity: s.hrc != null ? 1 : 0, transition: `stop-color ${EASE}, stop-opacity ${EASE}` }}
              />
            );
          })}
        </radialGradient>
        <pattern id={`${uid}-hatch`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="7" height="7" fill="var(--paper)" />
          <line x1="0" y1="0" x2="0" y2="7" stroke="var(--muted)" strokeOpacity="0.45" strokeWidth="1.4" />
        </pattern>
      </defs>

      {/* not covered underneath, the coloured disc on top */}
      <circle cx={C} cy={C} style={geo({ r: R, transition: `r ${EASE}` })} fill={`url(#${uid}-hatch)`} />
      <circle cx={C} cy={C} style={geo({ r: R, transition: `r ${EASE}` })} fill={`url(#${uid}-hrc)`} stroke="var(--ink)" strokeOpacity="0.35" strokeWidth="1" />

      {/* radius along which the four positions are read */}
      <g transform={`translate(${C} ${C})`}>
        <line
          x1="0"
          y1="0"
          x2={R_MAX}
          y2="0"
          stroke="var(--surface)"
          strokeOpacity="0.8"
          strokeWidth="1.2"
          vectorEffect="non-scaling-stroke"
          style={geo({ transform: `scaleX(${R / R_MAX})`, transformOrigin: '0 0', transition: `transform ${EASE}` })}
        />
      </g>

      {/* 50% martensite ring: always a dashed indigo line */}
      <circle
        data-ring-r-fraction={ring.rFraction ?? ''}
        cx={C}
        cy={C}
        fill="none"
        stroke={HALF_MARTENSITE_COLOR}
        strokeWidth="2.4"
        strokeDasharray="7 5"
        style={geo({ r: Math.max(ringR, 0.01), opacity: ring.rFraction != null ? 1 : 0, transition: `r ${EASE}, opacity ${EASE}` })}
      />
      <circle
        cx={C}
        cy={C}
        fill="none"
        stroke="var(--surface)"
        strokeWidth="1"
        strokeDasharray="7 5"
        strokeDashoffset="6"
        strokeOpacity="0.7"
        style={geo({ r: Math.max(ringR, 0.01), opacity: ring.rFraction != null ? 1 : 0, transition: `r ${EASE}, opacity ${EASE}` })}
      />
      {ring.rMm != null && (
        <g style={geo({ transform: `translate(${C}px, ${C - ringR - 7}px)`, transition: `transform ${EASE}` })}>
          <LabelChip text={`r50 = ${digits(ring.rMm, { digits: 1 })} mm`} y={0} fontSize={11} fill={HALF_MARTENSITE_COLOR} weight={600} />
        </g>
      )}

      {/* the four radii of Figure 6.10 with their HRC */}
      {profile.points.map((p, i) => {
        const above = i % 2 === 0;
        return (
          <g key={p.position} data-position={p.position} style={geo({ transform: `translate(${C + p.rFraction * R}px, ${C}px)`, transition: `transform ${EASE}` })}>
            <circle r="4.2" fill={p.hardness != null ? hardnessColor(p.hardness) : 'var(--paper)'} stroke="var(--surface)" strokeWidth="1.6" />
            <circle r="4.2" fill="none" stroke="var(--ink)" strokeOpacity="0.5" strokeWidth="0.8" />
            <LabelChip text={p.hardness != null ? digits(p.hardness, { digits: 1 }) : '—'} y={above ? -10 : 19} fontSize={10.5} fill="var(--ink)" />
          </g>
        );
      })}
    </svg>
  );
}

/** Ramp, ring and hatch keys shown under the section. */
export function SectionLegend() {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
      <li className="flex items-center gap-2">
        <svg width="74" height="20" direction="ltr" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-ramp`}>
              {RAMP_STOPS.map((s, i) => (
                <stop key={s.hrc} offset={i / (RAMP_STOPS.length - 1)} stopColor={s.hex} />
              ))}
            </linearGradient>
          </defs>
          <rect x="1" y="2" width="72" height="7" rx="2" fill={`url(#${uid}-ramp)`} />
          <text x="1" y="19" fontSize="8.5" fill="var(--muted)" className="num">
            65
          </text>
          <text x="37" y="19" fontSize="8.5" fill="var(--muted)" className="num" textAnchor="middle">
            45
          </text>
          <text x="73" y="19" fontSize="8.5" fill="var(--muted)" className="num" textAnchor="end">
            20
          </text>
        </svg>
        {t.ramp.legend}
      </li>
      <li className="flex items-center gap-2">
        <svg width="26" height="10" aria-hidden="true">
          <line x1="1" y1="5" x2="25" y2="5" stroke="var(--indigo)" strokeWidth="2" strokeDasharray="6 4" />
        </svg>
        {t.bar.ring}
      </li>
      <li className="flex items-center gap-2">
        <svg width="16" height="12" aria-hidden="true">
          <defs>
            <pattern id={`${uid}-h`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="5" stroke="var(--muted)" strokeWidth="1.3" />
            </pattern>
          </defs>
          <rect x="0.5" y="0.5" width="15" height="11" rx="2" fill={`url(#${uid}-h)`} stroke="var(--hairline)" />
        </svg>
        {t.bar.notCovered}
      </li>
    </ul>
  );
}
