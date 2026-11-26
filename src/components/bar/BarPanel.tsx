/**
 * One quenched bar: its cross-section, the verdict line, and the four Figure 6.10 positions with their
 * equivalent Jominy position and HRC (each with its badges). Values come from barHardness() and barSection.ts.
 */
import type { ReactNode } from 'react';
import { t } from '../../i18n/ar';
import { digits, formatInchMm, formatPlusMinus, formatQuantity, isolate, NO_VALUE } from '../../i18n/format';
import type { BarPoint, BarProfile } from '../../lib/bar';
import { barVerdict } from '../../lib/barSection';
import { FORMULAS } from '../../lib/formulas';
import type { EngineWarning, ProvenanceItem, Result } from '../../lib/result';
import { ProvenanceList } from '../ProvenanceBadge';
import { CrossSection } from './CrossSection';

const HIDDEN = new Set(['CHART_CONDITIONS']);

export function BarNotes({ warnings }: { warnings: readonly EngineWarning[] }) {
  const list = warnings.filter((w) => !HIDDEN.has(w.code));
  if (!list.length) return null;
  return (
    <details className="text-xs leading-5">
      <summary className="cursor-pointer text-muted transition-colors duration-300 hover:text-ink">
        {t.bar.notes} ({isolate(String(list.length))})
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
          <span className="num">{formatQuantity(centre.hardness, 'HRC', { digits: 1 })}</span> {v.through ? '≥' : '<'}{' '}
          <span className="num">{formatQuantity(h50, 'HRC', { digits: 1 })}</span>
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
      <span className="num">
        {isolate(`J = ${digits(p.J, { digits: 1 })}`)} <span className="text-[11px] text-muted">{formatPlusMinus(p.JUncertainty, '', { digits: 1 })}</span>
      </span>
    );
  if (p.JBound?.upper !== undefined)
    return (
      <span className="text-xs">
        {t.bar.jBelow} <span className="num">{isolate(`J = ${digits(p.JBound.upper, { digits: 1 })}`)}</span>
      </span>
    );
  if (p.JBound?.lower !== undefined)
    return (
      <span className="text-xs">
        {t.bar.jAbove} <span className="num">{isolate(`J = ${digits(p.JBound.lower, { digits: 1 })}`)}</span>
      </span>
    );
  return <span className="text-muted">{NO_VALUE}</span>;
}

export function PositionsTable({ profile, figProv }: { profile: BarProfile; figProv: ProvenanceItem }) {
  const s = t.bar;
  const eq: ProvenanceItem = { badge: 'computed', formula: FORMULAS.barEquivalent() };
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[22rem] text-sm">
        <caption className="mb-1 text-start text-xs font-semibold text-muted">{s.positions}</caption>
        <thead>
          <tr className="border-b border-hairline text-xs text-muted">
            <th className="py-1.5 pe-2 text-start font-medium">{s.position}</th>
            <th className="py-1.5 pe-2 text-start font-medium">{s.radius}</th>
            <th className="py-1.5 pe-2 text-start font-medium">{s.equivalentJ}</th>
            <th className="py-1.5 text-start font-medium">{s.hardness}</th>
          </tr>
        </thead>
        <tbody>
          {profile.points.map((p) => (
            <tr key={p.position} data-position={p.position} className="border-b border-hairline/70 align-top last:border-b-0">
              <td className="py-1.5 pe-2 whitespace-nowrap">{s.posLong[p.position]}</td>
              <td className="num py-1.5 pe-2 text-xs whitespace-nowrap">{formatInchMm(p.rIn, 3, 1)}</td>
              <td className="py-1.5 pe-2 whitespace-nowrap">
                <JCell p={p} />
                {p.lowConfidence && <div className="text-[11px] text-warn">{s.lowConfidence}</div>}
              </td>
              <td className="py-1.5">
                <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                  <span className="num font-semibold" data-hrc={p.hardness ?? ''}>
                    {p.hardness != null ? formatQuantity(p.hardness, 'HRC', { digits: 1 }) : NO_VALUE}
                  </span>
                  {p.hardnessRange && (
                    <span className="num text-[11px] text-muted">
                      {isolate(`${digits(p.hardnessRange[0], { digits: 1 })}–${digits(p.hardnessRange[1], { digits: 1 })}`)}
                    </span>
                  )}
                  <ProvenanceList items={[figProv, eq]} />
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
  const figProv = result.provenance.find((p) => p.badge === 'book-figure')!;
  return (
    <section className="min-w-0 space-y-3 rounded-2xl border border-hairline bg-surface p-4 shadow-card">
      <h2 className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold">{title}</h2>
      {profile ? (
        <>
          <div className="flex justify-center">
            <CrossSection profile={profile} scale={scale} label={`${t.bar.section}: ${t.bar.sectionDesc}`} />
          </div>
          <Verdict profile={profile} />
          <PositionsTable profile={profile} figProv={figProv} />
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
