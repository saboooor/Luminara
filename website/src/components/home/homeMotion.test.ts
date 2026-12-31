import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { startHomeMotion } from './homeMotion';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function mount(reduced = false, withContext = true) {
  const motion = Object.assign(new EventTarget(), { matches: reduced });
  const view = Object.assign(new EventTarget(), {
    innerWidth: 1000,
    innerHeight: 800,
    scrollY: 40,
    matchMedia: () => motion,
  });
  const doc = Object.assign(new EventTarget(), { hidden: false });
  const context = {
    clearRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    drawImage: vi.fn(),
    rotate: vi.fn(),
    translate: vi.fn(),
  };
  const canvas = { getContext: () => (withContext ? context : null) };
  const hero = { style: { transform: '' } };
  const images: Sprite[] = [];
  class Sprite {
    onload: (() => void) | null = null;
    src = '';
    constructor() {
      images.push(this);
    }
  }
  let nextId = 0;
  const frames = new Map<number, FrameRequestCallback>();
  vi.stubGlobal('window', view);
  vi.stubGlobal('document', doc);
  vi.stubGlobal('Image', Sprite);
  vi.stubGlobal('requestAnimationFrame', (draw: FrameRequestCallback) => {
    frames.set(nextId, draw);
    return nextId++;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
  const dispose = startHomeMotion(
    canvas as unknown as HTMLCanvasElement,
    hero as HTMLElement
  );
  function step(time: number) {
    const callbacks = [...frames.values()];
    frames.clear();
    for (const draw of callbacks) draw(time);
  }
  return { motion, view, doc, context, hero, images, frames, step, dispose };
}

describe('home page motion', () => {
  it('waits for a usable sprite and keeps one frame scheduled as images arrive', () => {
    const { context, images, frames, step, view, dispose } = mount();
    expect(images.map((image) => image.src)).toEqual(
      Array.from({ length: 12 }, (_, i) => `/particle/cherry_${i}.png`)
    );
    expect(frames.size).toBe(0);
    images[11].onload?.();
    step(0);
    expect(context.drawImage).toHaveBeenCalledTimes(32);
    expect(
      context.drawImage.mock.calls.every(([image]) => image === images[11])
    ).toBe(true);
    for (const image of images.slice(0, 11)) image.onload?.();
    expect(frames.size).toBe(1);
    view.innerWidth = 430;
    view.dispatchEvent(new Event('resize'));
    context.drawImage.mockClear();
    step(16);
    expect(context.drawImage).toHaveBeenCalledTimes(12);
    dispose();
    expect(frames.size).toBe(0);
  });

  it('avoids downloads under reduced motion and stops scrolling and drawing when it changes', () => {
    const { motion, view, hero, images, frames, dispose } = mount(true);
    expect(images).toHaveLength(0);
    expect(hero.style.transform).toBe('');
    motion.matches = false;
    motion.dispatchEvent(new Event('change'));
    expect(hero.style.transform).toBe('translateY(20px)');
    images[0].onload?.();
    expect(frames.size).toBe(1);
    motion.matches = true;
    motion.dispatchEvent(new Event('change'));
    view.dispatchEvent(new Event('scroll'));
    expect(hero.style.transform).toBe('');
    expect(frames.size).toBe(0);
    dispose();
  });

  it('pauses hidden pages and ignores pending images and events after navigation', () => {
    const { view, doc, motion, images, hero, frames, dispose } = mount();
    images[0].onload?.();
    doc.hidden = true;
    doc.dispatchEvent(new Event('visibilitychange'));
    expect(frames.size).toBe(0);
    doc.hidden = false;
    doc.dispatchEvent(new Event('visibilitychange'));
    expect(frames.size).toBe(1);
    const late = images[1].onload;
    dispose();
    expect(images.every((image) => !image.onload)).toBe(true);
    late?.();
    view.dispatchEvent(new Event('scroll'));
    view.dispatchEvent(new Event('resize'));
    doc.dispatchEvent(new Event('visibilitychange'));
    motion.dispatchEvent(new Event('change'));
    expect(frames.size).toBe(0);
    expect(hero.style.transform).toBe('');
  });

  it('still handles parallax when the canvas is unavailable', () => {
    const { images, frames, hero, dispose } = mount(false, false);
    expect(images).toHaveLength(0);
    expect(frames.size).toBe(0);
    expect(hero.style.transform).toBe('translateY(20px)');
    dispose();
    expect(hero.style.transform).toBe('');
  });
});
