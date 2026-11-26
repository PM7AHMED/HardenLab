/**
 * Arabic text rules (CLAUDE.md):
 *  - no 'و' directly before a Latin token or a number
 *  - no full stop right after a Latin token or a number
 *  - Western digits only
 *  - numbers and Latin tokens wrapped in LTR isolates (U+2066 LRI ... U+2069 PDI)
 *  - comparison and equation operators (<, >, <=, >=, ≤, ≥, =) only inside an isolate, so an expression
 *    such as '35.1 HRC < 45 HRC' is one left-to-right unit
 */
export const LRI = '⁦';
export const PDI = '⁩';

const LTR_START = /[A-Za-z0-9∞]/;
/** comparison and equation operators: allowed only inside an LTR isolate ('<=' and '>=' are caught by their first character) */
const COMPARISON = /[<>≤≥=]/;
// a run starts with a Latin letter, digit or ∞ and continues through Latin symbols;
// a space or operator is kept only when another Latin token (or a unit such as °C) follows it;
// a closing parenthesis stays in the run before a space, Latin text, an Arabic comma or semicolon
const LTR_RUN =
  /[A-Za-z0-9∞](?:[A-Za-z0-9∞.%°/×_'″′]|[ ]?(?:<=|>=|[=×+\-–<>≤≥≈±/])[ ]?(?=[A-Za-z0-9∞(])|[ ](?=[A-Za-z0-9∞(]|°[A-Za-z])|\((?=[A-Za-z0-9∞])|\)(?=[ A-Za-z0-9∞،؛]|$))*/g;

/** The text without its LTR isolate marks (for a title attribute or a width estimate). */
export const stripIsolates = (text: string): string => text.split(LRI).join('').split(PDI).join('');

/** Wrap every Latin/number run of a plain string in LTR isolates. */
export function ar(text: string): string {
  if (text.includes(LRI)) throw new Error('ar(): text is already isolated');
  return text.replace(LTR_RUN, (m) => {
    let run = m;
    // trailing punctuation that belongs to the Arabic sentence stays outside
    let tail = '';
    while (/[.\-–/ (]$/.test(run)) {
      tail = run.slice(-1) + tail;
      run = run.slice(0, -1);
    }
    const open = (run.match(/\(/g) ?? []).length;
    const close = (run.match(/\)/g) ?? []).length;
    if (close > open && run.endsWith(')')) {
      tail = ')' + tail;
      run = run.slice(0, -1);
    }
    return `${LRI}${run}${PDI}${tail}`;
  });
}

export interface ArabicTextIssue {
  rule: 'arabic-indic-digit' | 'unisolated-ltr' | 'waw-before-ltr' | 'full-stop-after-ltr' | 'unbalanced-isolate' | 'comparison-outside-isolate';
  index: number;
  excerpt: string;
}

/** Return every violation of the Arabic text rules in a string (empty array = clean). */
export function checkArabicText(text: string): ArabicTextIssue[] {
  const issues: ArabicTextIssue[] = [];
  const excerpt = (i: number) => text.slice(Math.max(0, i - 12), i + 12);
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (ch === LRI) depth++;
    else if (ch === PDI) {
      depth--;
      if (depth < 0) issues.push({ rule: 'unbalanced-isolate', index: i, excerpt: excerpt(i) });
    } else if (/[٠-٩۰-۹]/.test(ch)) {
      issues.push({ rule: 'arabic-indic-digit', index: i, excerpt: excerpt(i) });
    } else if (COMPARISON.test(ch) && depth === 0) {
      issues.push({ rule: 'comparison-outside-isolate', index: i, excerpt: excerpt(i) });
    } else if (LTR_START.test(ch) && depth === 0) {
      issues.push({ rule: 'unisolated-ltr', index: i, excerpt: excerpt(i) });
    }
  }
  if (depth !== 0) issues.push({ rule: 'unbalanced-isolate', index: text.length, excerpt: excerpt(text.length) });
  for (const m of text.matchAll(/(?:^|[\s،(⁩])و\s*⁦?[A-Za-z0-9∞]/g)) {
    issues.push({ rule: 'waw-before-ltr', index: m.index ?? 0, excerpt: excerpt(m.index ?? 0) });
  }
  for (const m of text.matchAll(/[A-Za-z0-9∞%°'″′)]⁩?\.(?=\s|$)/g)) {
    issues.push({ rule: 'full-stop-after-ltr', index: m.index ?? 0, excerpt: excerpt(m.index ?? 0) });
  }
  return issues;
}
