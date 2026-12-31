/** Headings appear in document order. Only measure the ones needed to locate the reading position. */
export function currentHeading(
  headings: HTMLElement[],
  offset: number,
  atEnd: boolean
) {
  if (atEnd) return headings.at(-1)?.id;
  let low = 0;
  let high = headings.length;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (headings[mid].getBoundingClientRect().top <= offset) low = mid + 1;
    else high = mid;
  }
  return headings[Math.max(0, low - 1)]?.id;
}

/** One update per frame, including jumps over multiple headings and late layout changes. */
export function trackOutline(ids: string[], select: (id: string) => void) {
  const headings = ids
    .map((id) => document.getElementById(id))
    .filter((h): h is HTMLElement => !!h);
  if (!headings.length) return;
  let frame: number | undefined;

  function update() {
    frame = undefined;
    const root = document.scrollingElement || document.documentElement;
    const atEnd = root.scrollTop + root.clientHeight >= root.scrollHeight - 1;
    // Several headings may share the final scroll position. Honour a visible fragment there.
    if (atEnd && window.location.hash) {
      const fragment = window.location.hash.slice(1);
      const target = headings.find(
        (h) => h.id === fragment || encodeURIComponent(h.id) === fragment
      );
      if (target) {
        const top = target.getBoundingClientRect().top;
        if (top >= 0 && top < root.clientHeight) {
          select(target.id);
          return;
        }
      }
    }
    const margin =
      parseFloat(getComputedStyle(headings[0]).scrollMarginTop) || 0;
    const current = currentHeading(
      headings,
      margin + 8,
      atEnd && root.scrollTop > 0
    );
    if (current) select(current);
  }

  function schedule() {
    frame ??= requestAnimationFrame(update);
  }

  const article = headings[0].closest('article');
  const observer =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(schedule)
      : undefined;
  if (article) observer?.observe(article);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('hashchange', schedule);
  update();
  return () => {
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
    window.removeEventListener('hashchange', schedule);
    observer?.disconnect();
    if (frame !== undefined) cancelAnimationFrame(frame);
  };
}
