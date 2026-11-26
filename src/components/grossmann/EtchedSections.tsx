/**
 * Schematic of the etched cross-sections of Grossmann's experiment (book Figure 6.5 and its text, p.111):
 * bars of 1/2, 3/4, 1 and 1 1/2 in quenched alike. The diameters are the book's; the drawn depth of the
 * hardened layer is illustrative only (badge 'illustrative'), so nothing is read from this drawing.
 * The 1/2 and 3/4 in bars harden throughout, the 1 in bar has 50% martensite at its centre (the critical
 * diameter of the example), the 1 1/2 in bar keeps an unhardened core.
 */
import { bookFacts } from '../../data/book/bookFacts';
import { t } from '../../i18n/ar';
import { formatInchMm } from '../../i18n/format';
import { hardnessColor, HALF_MARTENSITE_COLOR } from '../../theme/ramp';
import { ProvenanceList } from '../ProvenanceBadge';

const experiment = bookFacts.find((f) => f.id === 'grossmann-bars-experiment')!;
const DIAMETERS = experiment.values.filter((v) => v.what === 'bar diameter, Figure 6.5').map((v) => v.value);
const PX_PER_IN = 66;
/** illustrative core radius as a fraction of R, per bar (0: hardened throughout) */
const CORE: Record<number, number> = { 0.5: 0, 0.75: 0, 1: 0, 1.5: 0.42 };

export function EtchedSections() {
  const gap = 22;
  const widths = DIAMETERS.map((d) => d * PX_PER_IN);
  const W = widths.reduce((a, b) => a + b, 0) + gap * (DIAMETERS.length + 1);
  const Hh = 1.5 * PX_PER_IN + 20;
  let x = gap;
  const hard = hardnessColor(62);
  const soft = hardnessColor(30);
  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${Hh}`} direction="ltr" className="block w-full max-w-md" role="img" aria-label={t.grossmann.schematic}>
        <defs>
          <radialGradient id="etched-core" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor={soft} />
            <stop offset="0.7" stopColor={soft} />
            <stop offset="1" stopColor={hard} />
          </radialGradient>
        </defs>
        {DIAMETERS.map((d, i) => {
          const r = widths[i]! / 2;
          const cx = x + r;
          x += widths[i]! + gap;
          const cy = Hh / 2;
          const core = CORE[d] ?? 0;
          return (
            <g key={d} data-diameter-in={d}>
              <circle cx={cx} cy={cy} r={r} fill={hard} stroke="var(--ink)" strokeOpacity="0.4" />
              {core > 0 && (
                <>
                  <circle cx={cx} cy={cy} r={core * r * 1.25} fill="url(#etched-core)" />
                  <circle cx={cx} cy={cy} r={core * r} fill="none" stroke={HALF_MARTENSITE_COLOR} strokeWidth="1.6" strokeDasharray="4 3" />
                </>
              )}
              {d === 1 && <circle cx={cx} cy={cy} r={2.6} fill="var(--surface)" stroke={HALF_MARTENSITE_COLOR} strokeWidth="1.4" />}
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 space-y-1.5 text-xs leading-5 text-muted">
        <ul className="flex flex-wrap gap-x-3 gap-y-1" dir="rtl">
          {DIAMETERS.map((d) => (
            <li key={d} className="num text-ink">
              {formatInchMm(d, 2, 1)}
            </li>
          ))}
          <li>
            <ProvenanceList items={[{ badge: experiment.provenance, source: experiment.source }]} />
          </li>
        </ul>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>{t.grossmann.schematicNote}</span>
          <ProvenanceList items={[{ badge: 'illustrative' }]} />
        </p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="flex items-center gap-1.5">
            <span className="inline-block size-3 rounded-full" style={{ background: hard }} aria-hidden="true" />
            {t.grossmann.hardened}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block size-3 rounded-full" style={{ background: soft }} aria-hidden="true" />
            {t.grossmann.core}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block size-3 rounded-full border-2 border-indigo bg-surface" aria-hidden="true" />
            {t.grossmann.halfAtCentre}
          </span>
        </p>
      </figcaption>
    </figure>
  );
}
