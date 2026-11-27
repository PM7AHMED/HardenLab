/**
 * One quenched bar: its cross-section, the verdict line, and the four Figure 6.10 positions with their
 * equivalent Jominy position and HRC (each with its badges). Values come from barHardness() and barSection.ts.
 */
import type { ReactNode } from 'react';
import { t } from '../../i18n/ar';
import { digits, formatComparison, formatInchMm, formatNumber, formatQuantity, isolate, NO_VALUE } from '../../i18n/format';
import { LRI, PDI } from '../../lib/arabicText';
import type { BarPoint, BarProfile } from '../../lib/bar';
import { barVerdict } from '../../lib/barSection';
import { FORMULAS } from '../../lib/formulas';
import type { EngineWarning, ProvenanceItem, Result } from '../../lib/result';
import { Expr } from '../common/Expr';
import { ProvenanceList } from '../ProvenanceBadge';
import { CrossSection } from './CrossSection';

const HIDDEN = new Set(['CHART_CONDITIONS']);

export function BarNotes({ warnings }: { warnings: readonly EngineWarning[] }) {
  const list = warnings.filter((w) => !HIDDEN.has(w.code));
  if (!list.length) return null;
  return (
    <details className="text-xs leading-5">
      <summary className="cursor-pointer text-muted transition-colors duration-300 hover:text-ink">
        {t.bar.notes} ({formatNumber(list.length, { digits: 0 })})
      </summary>
      <ul className="mt-1.5 space-y-1">
        {list.map((w, i) => (
          <li key={i} className={w.level === 'warning' ? 'text-warn' : 'text-muted'}>
            {w.messageAr}
          </li>
        ))}
      </ul>
    </details>
  );
}

function Verdict({ profile }: { profile: BarProfile }) {
  const v = barVerdict(profile);
  const s = t.bar;
  const h50 = profile.hardness50M.value;
  const centre = profile.points.find((p) => p.position === 'centre')!;
  const tone = v.through === true ? 'border-teal/50 bg-teal/10' : v.through === false ? 'border-sand/70 bg-sand/15' : 'border-hairline bg-paper';
  const title = v.through === true ? s.through : v.through === false ? (profile.ring.status === 'not-hardened' ? s.notHardened : s.notThrough) : s.unknown;
  return (
    <div data-verdict={v.through == null ? 'unknown' : v.through ? 'through' : 'not-through'} className={`rounded-xl border p-3 transition-colors duration-500 ${tone}`}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-xs text-muted">{s.verdict}:</span>
        <strong className="text-base">{title}</strong>
        <ProvenanceList items={v.provenance.slice(0, 1)} />
      </div>
      {v.through != null && h50 != null && centre.hardness != null && (
        <p className="mt-1 text-sm leading-6">
          {v.through ? s.throughBody : s.notThroughBody}:{' '}
          <Expr className="font-semibold" data-comparison>
            {formatComparison(centre.hardness, v.through ? '≥' : '<', h50, 'HRC', { digits: 1 })}
          </Expr>
        </p>
      )}
      {v.depthIn != null && (
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm leading-6">
          <span>{s.depth}:</span>
          <strong className="num" data-depth-in={v.depthIn}>
            {formatInchMm(v.depthIn, 3, 1)}
          </strong>
          {v.through === true && <span className="text-xs text-muted">({s.depthAll})</span>}
          <ProvenanceList items={[{ badge: 'computed', formula: FORMULAS.barVerdict() }]} />
        </p>
      )}
      {v.depthIn != null && v.through === false && !v.surfaceCovered && <p className="mt-1 text-xs leading-5 text-warn">{s.surfaceAssumed}</p>}
    </div>
  );
}

function JCell({ p }: { p: BarPoint }) {
  if (p.J != null)
    return (
      <span className="whitespace-nowrap">
        {/* "J = 3.4 ± 0.1" is one expression: one isolate, the uncertainty muted inside it */}
        <Expr data-j-expr>
          {LRI}
          {`J = ${digits(p.J, { digits: 1 })} `}
          <span className="text-[11px] text-muted">{`± ${digits(p.JUncertainty, { digits: 1 })}`}</span>
          {PDI}
        </Expr>
        {p.lowConfidence && <span className="ms-1.5 text-[11px] text-warn">{t.bar.lowConfidence}</span>}
      </span>
    );
  if (p.JBound?.upper !== undefined)
    return (
      <span className="text-xs whitespace-nowrap">
        {t.bar.jBelow} <Expr>{isolate(`J = ${digits(p.JBound.upper, { digits: 1 })}`)}</Expr>
      </span>
    );
  if (p.JBound?.lower !== undefined)
    return (
      <span className="text-xs whitespace-nowrap">
        {t.bar.jAbove} <Expr>{isolate(`J = ${digits(p.JBound.lower, { digits: 1 })}`)}</Expr>
      </span>
    );
  return <span className="text-muted">{NO_VALUE}</span>;
}

/** The four Fig 6.10 positions of one bar: one line per position, badges as compact dots. */
export function PositionsTable({ profile, figProv, caption }: { profile: BarProfile; figProv: ProvenanceItem; caption: ReactNode }) {
  const s = t.bar;
  const eq: ProvenanceItem = { badge: 'computed', formula: FORMULAS.barEquivalent() };
  const conv: ProvenanceItem = { badge: 'computed', formula: FORMULAS.unitConversion() };
  return (
    // on a phone the four columns are wider than the screen: the table scrolls inside its box, never the page
    <div className="max-w-full overflow-x-auto">
      <table className="w-full text-sm" data-positions-table>
        <caption className="mb-1.5 text-start text-xs font-semibold text-muted">
          <span className="inline-flex flex-wrap items-center gap-x-2">{caption}</span>
        </caption>
        <thead>
          <tr className="border-b border-hairline text-xs text-muted">
            <th scope="col" className="py-1.5 pe-4 text-start font-medium">{s.position}</th>
            <th scope="col" className="py-1.5 pe-4 text-start font-medium">{s.radius}</th>
            <th scope="col" className="py-1.5 pe-4 text-start font-medium">{s.equivalentJ}</th>
            <th scope="col" className="py-1.5 text-start font-medium">{s.hardness}</th>
          </tr>
        </thead>
        <tbody>
          {profile.points.map((p) => (
            <tr key={p.position} data-position={p.position} className="border-b border-hairline/70 last:border-b-0">
              <td className="py-1.5 pe-4 whitespace-nowrap">{s.posLong[p.position]}</td>
              <td className="py-1.5 pe-4 whitespace-nowrap">
                <span className="inline-flex items-center gap-1.5">
                  <Expr className="text-xs">{formatInchMm(p.rIn, 3, 1)}</Expr>
                  <ProvenanceList items={[conv]} compact />
                </span>
              </td>
              <td className="py-1.5 pe-4 whitespace-nowrap">
                <span className="inline-flex items-center gap-1.5">
                  <JCell p={p} />
                  <ProvenanceList items={[figProv]} compact />
                </span>
              </td>
              <td className="py-1.5 whitespace-nowrap">
                <span className="inline-flex items-center gap-1.5">
                  <Expr className="font-semibold" data-hrc={p.hardness ?? ''}>
                    {p.hardness != null ? formatQuantity(p.hardness, 'HRC', { digits: 1 }) : NO_VALUE}
                  </Expr>
                  {p.hardnessRange && (
                    <Expr className="text-[11px] text-muted">{isolate(`${digits(p.hardnessRange[0], { digits: 1 })}–${digits(p.hardnessRange[1], { digits: 1 })}`)}</Expr>
                  )}
                  <ProvenanceList items={[eq]} compact />
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function BarPanel({
  title,
  result,
  scale,
  children,
}: {
  title: ReactNode;
  result: Result<BarProfile>;
  scale: number;
  children?: ReactNode;
}) {
  const profile = result.value;
  return (
    <section className="min-w-0 space-y-3 rounded-2xl border border-hairline bg-surface p-4 shadow-card">
      <h2 className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold">{title}</h2>
      {profile ? (
        <>
          <div className="flex justify-center">
            <CrossSection profile={profile} scale={scale} label={`${t.bar.section}: ${t.bar.sectionDesc}`} />
          </div>
          <Verdict profile={profile} />
          {children}
          <BarNotes warnings={result.warnings} />
        </>
      ) : (
        <ul className="space-y-1 text-sm text-warn">
          {result.warnings
            .filter((w) => w.level === 'warning')
            .map((w, i) => (
              <li key={i}>{w.messageAr}</li>
            ))}
        </ul>
      )}
    </section>
  );
}
