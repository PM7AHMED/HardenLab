/**
 * Marks an inner scroll area with [data-scrolling] while it scrolls (and for 0.8 s after), so the thin
 * scrollbar of src/index.css shows its thumb during keyboard, wheel or touch scrolling, not only on hover.
 * One listener for the whole app (scroll events do not bubble, so it listens in the capture phase).
 */
export function bindScrollState(doc: Document = document): () => void {
  const timers = new WeakMap<Element, number>();
  const onScroll = (e: Event) => {
    const el = e.target;
    if (!(el instanceof Element) || el === doc.documentElement) return;
    el.setAttribute('data-scrolling', '');
    const old = timers.get(el);
    if (old) clearTimeout(old);
    timers.set(
      el,
      window.setTimeout(() => {
        el.removeAttribute('data-scrolling');
        timers.delete(el);
      }, 800),
    );
  };
  doc.addEventListener('scroll', onScroll, { capture: true, passive: true });
  return () => doc.removeEventListener('scroll', onScroll, { capture: true });
}
