import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { currentHeading, trackOutline } from './outline';

afterEach(() => {
  vi.unstubAllGlobals();
});

function heading(id: string, top: number) {
  return {
    id,
    getBoundingClientRect: () => ({ top }),
    closest: () => null,
  } as unknown as HTMLElement;
}

describe('guide headings', () => {
  it('handles the introduction, exact boundaries and the final short section', () => {
    const headings = [
      heading('intro', 210),
      heading('details', 375),
      heading('end', 510),
    ];
    expect(currentHeading([], 180, true)).toBeUndefined();
    expect(currentHeading(headings, 180, false)).toBe('intro');
    expect(currentHeading(headings, 374, false)).toBe('intro');
    expect(currentHeading(headings, 375, false)).toBe('details');
    expect(currentHeading(headings, 375, true)).toBe('end');
  });

  it('locates jumps through a long guide without measuring every heading', () => {
    let reads = 0;
    const headings = Array.from(
      { length: 1024 },
      (_, i) =>
        ({
          id: String(i),
          getBoundingClientRect: () => {
            reads++;
            return { top: (i - 673) * 50 };
          },
        }) as unknown as HTMLElement
    );
    expect(currentHeading(headings, 184, false)).toBe('676');
    expect(reads).toBeLessThanOrEqual(11);
  });

  it('coalesces scrolls, skips missing IDs and stops listening after navigation', () => {
    const view = Object.assign(new EventTarget(), { location: { hash: '' } });
    const remove = vi.spyOn(view, 'removeEventListener');
    const root = { scrollTop: 0, clientHeight: 800, scrollHeight: 1200 };
    const next = vi.fn((_callback: FrameRequestCallback) => 0);
    const cancel = vi.fn();
    vi.stubGlobal('window', view);
    vi.stubGlobal('document', {
      scrollingElement: root,
      getElementById: (id: string) =>
        id === 'missing' ? null : heading(id, id === 'one' ? 120 : 450),
    });
    vi.stubGlobal('getComputedStyle', () => ({ scrollMarginTop: '176px' }));
    vi.stubGlobal('requestAnimationFrame', next);
    vi.stubGlobal('cancelAnimationFrame', cancel);
    const select = vi.fn();
    const stop = trackOutline(['missing', 'one', 'two'], select);
    expect(select).toHaveBeenLastCalledWith('one');
    for (let i = 0; i < 20; i++) view.dispatchEvent(new Event('scroll'));
    expect(next).toHaveBeenCalledTimes(1);
    root.scrollTop = 400;
    next.mock.calls[0][0](16);
    expect(select).toHaveBeenLastCalledWith('two');
    view.location.hash = '#one';
    view.dispatchEvent(new Event('hashchange'));
    next.mock.calls[1][0](32);
    expect(select).toHaveBeenLastCalledWith('one');
    view.dispatchEvent(new Event('resize'));
    stop?.();
    expect(cancel).toHaveBeenCalledWith(0);
    view.dispatchEvent(new Event('scroll'));
    expect(next).toHaveBeenCalledTimes(3);
    expect(remove.mock.calls.map(([name]) => name).sort()).toEqual([
      'hashchange',
      'resize',
      'scroll',
    ]);
  });
});
