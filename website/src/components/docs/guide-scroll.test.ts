import { describe, expect, it, vi } from 'vite-plus/test';
import { revealCurrentGuide } from './guide-scroll';

function listWithGuide(top: number, height = 40, scrollTop = 0) {
  const scrollTo = vi.fn();
  const list = {
    clientHeight: 300,
    scrollHeight: 1200,
    scrollTop,
    scrollTo,
    getBoundingClientRect: () => ({ top: 160 }),
    querySelector: () => ({
      getBoundingClientRect: () => ({ top: 160 + top - scrollTop, height }),
    }),
  } as unknown as HTMLElement;
  return { list, scrollTo };
}

describe('handbook sidebar position', () => {
  it('reveals a deep-linked guide, including the last line of a wrapped label', () => {
    const { list, scrollTo } = listWithGuide(640, 72);
    revealCurrentGuide(list);
    expect(scrollTo).toHaveBeenCalledWith({ top: 526, behavior: 'instant' });
  });

  it('restores a useful saved position but never scrolls past the active guide', () => {
    const { list, scrollTo } = listWithGuide(180, 40, 300);
    revealCurrentGuide(list, '120');
    expect(scrollTo).toHaveBeenLastCalledWith({
      top: 120,
      behavior: 'instant',
    });
    revealCurrentGuide(list, '900');
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 50, behavior: 'instant' });
  });

  it('leaves an already visible guide alone on resize or with invalid storage', () => {
    const { list, scrollTo } = listWithGuide(500, 40, 350);
    revealCurrentGuide(list);
    revealCurrentGuide(list, 'NaN');
    revealCurrentGuide(list, '-50');
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('respects an intentionally collapsed guide section', () => {
    const { list, scrollTo } = listWithGuide(0, 0, 400);
    revealCurrentGuide(list);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('does not scroll hidden or fully expanded mobile lists', () => {
    const { list, scrollTo } = listWithGuide(640);
    for (const clientHeight of [0, 1200]) {
      Object.assign(list, { clientHeight });
      revealCurrentGuide(list, '200');
    }
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
