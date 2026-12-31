/** Move only the guide list. Scrolling the page would break links to article headings. */
export function revealCurrentGuide(list: HTMLElement, saved?: string | null) {
  if (!list.clientHeight || list.scrollHeight <= list.clientHeight) return;
  const current = list.querySelector('a[aria-current="page"]');
  if (!current) return;
  const link = current.getBoundingClientRect();
  if (!link.height) return;
  const start = list.scrollTop + link.top - list.getBoundingClientRect().top;
  const end = start + link.height;
  const position = Number(saved ?? list.scrollTop);
  const preferred =
    Number.isFinite(position) && position >= 0 ? position : list.scrollTop;
  // Keep useful history. Otherwise show the current guide with its neighbors.
  const top =
    start >= preferred && end <= preferred + list.clientHeight
      ? preferred
      : Math.max(0, (start + end - list.clientHeight) / 2);
  if (Math.abs(top - list.scrollTop) >= 1) {
    list.scrollTo({ top, behavior: 'instant' });
  }
}
