/**
 * Overflow sweep for the running app (dev server). Finds every element whose content overflows its box:
 *  - 'spills'   content wider than the box, overflow visible (sticks out of its card)
 *  - 'scrolls'  content wider than the box inside an overflow-x auto/scroll area (a horizontal scrollbar)
 *  - 'cut'      content cut by overflow hidden/clip, horizontally or vertically (incl. text ellipsis)
 * Vertical scrolling in an overflow-y auto/scroll area (the readings list) is intended and not reported.
 *
 * Use it in the browser pane (or a browser console) on http://localhost:5173:
 *   const { checkOverflow, checkPages } = await import('/tools/overflow/overflow-check.js');
 *   checkOverflow();                                   // the page on screen
 *   await checkPages(['home', 'jominy', 'bar', 'grossmann']);   // visits each page by its hash
 * Run it at each width under test (resize the window or the pane's viewport); an empty result means no overflow.
 */

const TOLERANCE = 1; // px, sub-pixel rounding

/** short readable path of an element, for the report */
function describe(el) {
  const parts = [];
  for (let n = el; n && n !== document.body && parts.length < 4; n = n.parentElement) {
    const data = [...n.attributes].find((a) => a.name.startsWith('data-') && a.name !== 'data-scrolling');
    const cls = typeof n.className === 'string' ? n.className.split(/\s+/).slice(0, 3).join('.') : '';
    parts.unshift(`${n.tagName.toLowerCase()}${data ? `[${data.name}${data.value ? `=${data.value.slice(0, 20)}` : ''}]` : ''}${cls ? `.${cls}` : ''}`);
  }
  return parts.join(' > ');
}

/** elements that are hidden on purpose: screen-reader-only text, closed details content, invisible boxes */
function skipped(el, cs) {
  if (cs.display === 'none' || cs.display === 'contents' || cs.display === 'inline' || cs.visibility === 'hidden') return true;
  if (el.closest('.sr-only')) return true;
  const details = el.closest('details:not([open])');
  if (details && !el.closest('summary') && el !== details) return true;
  return false;
}

/** Every overflowing element under `root` (default: the whole page). */
export function checkOverflow(root = document.body) {
  const hits = [];
  for (const el of root.querySelectorAll('*')) {
    if (el instanceof SVGElement && !(el instanceof SVGSVGElement)) continue;
    const cs = getComputedStyle(el);
    if (skipped(el, cs)) continue;
    const dx = el.scrollWidth - el.clientWidth;
    const dy = el.scrollHeight - el.clientHeight;
    const clipsX = cs.overflowX === 'hidden' || cs.overflowX === 'clip';
    const clipsY = cs.overflowY === 'hidden' || cs.overflowY === 'clip';
    const scrollsX = cs.overflowX === 'auto' || cs.overflowX === 'scroll';
    // a zero-size wrapper with visible overflow (e.g. Recharts' ResponsiveContainer) only lays its content out
    // for its parent; the parent is checked itself, so its 'spill' is not a real one
    const zeroBox = el.clientWidth <= 1 || el.clientHeight <= 1;
    const kind = clipsX ? 'cut' : scrollsX ? 'scrolls' : 'spills';
    if (dx > TOLERANCE && !(kind === 'spills' && zeroBox)) hits.push({ kind, axis: 'x', by: dx, el: describe(el), text: (el.textContent || '').trim().slice(0, 60) });
    if (dy > TOLERANCE && clipsY) hits.push({ kind: 'cut', axis: 'y', by: dy, el: describe(el), text: (el.textContent || '').trim().slice(0, 60) });
  }
  // the page itself must never scroll sideways
  const page = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  if (page > TOLERANCE) hits.unshift({ kind: 'page', axis: 'x', by: page, el: 'html', text: '' });
  return hits;
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Visit each page (by hash), let it render, and collect its overflow; returns { page: hits[] } plus the width. */
export async function checkPages(pages = ['home', 'jominy', 'bar', 'grossmann'], settleMs = 1200) {
  const start = location.hash;
  const out = { width: window.innerWidth };
  for (const p of pages) {
    location.hash = p === 'home' ? '#/' : `#/${p}`;
    await wait(settleMs);
    out[p] = checkOverflow();
  }
  location.hash = start;
  return out;
}
