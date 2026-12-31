/** Keep the home page's parallax and falling petals within the lifetime of its canvas. */
export function startHomeMotion(canvas: HTMLCanvasElement, hero: HTMLElement) {
  const ctx = canvas.getContext('2d');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const originalTransform = hero.style.transform;
  const images: HTMLImageElement[] = [];
  const loaded: HTMLImageElement[] = [];
  let frame: number | undefined;
  let lastTime: number | undefined;
  let disposed = false;

  function makePetal() {
    return {
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      size: 10 + Math.random() * 10,
      speed: 1 + Math.random() * 0.5,
      rotation: Math.random() * 2 * Math.PI,
      sprite: Math.random(),
    };
  }
  const petals: ReturnType<typeof makePetal>[] = [];

  function resize() {
    if (!ctx || motion.matches || document.hidden) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    ctx.imageSmoothingEnabled = false;
    const count = canvas.width < 768 ? 12 : 32;
    while (petals.length < count) petals.push(makePetal());
    petals.length = count;
  }

  function scroll() {
    if (!motion.matches && !document.hidden) {
      hero.style.transform = `translateY(${window.scrollY / 2}px)`;
    }
  }

  function schedule() {
    if (
      disposed ||
      frame !== undefined ||
      !ctx ||
      !loaded.length ||
      motion.matches ||
      document.hidden
    )
      return;
    frame = requestAnimationFrame(draw);
  }

  function draw(time: number) {
    frame = undefined;
    if (!ctx || disposed || motion.matches || document.hidden) return;
    // Keep the original 60 Hz speed on faster displays and avoid jumping after a stall.
    const step =
      lastTime === undefined ? 1 : Math.min(3, (time - lastTime) * 0.06);
    lastTime = time;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const petal of petals) {
      petal.x += petal.speed * step;
      petal.y += petal.speed * step;
      if (petal.x > canvas.width) petal.x = 0;
      if (petal.y > canvas.height) petal.y = 0;
      petal.rotation += 0.01 * step;
      const half = petal.size / 2;
      ctx.save();
      ctx.translate(petal.x + half, petal.y + half);
      ctx.rotate(petal.rotation);
      ctx.drawImage(
        loaded[Math.floor(petal.sprite * loaded.length)],
        -half,
        -half,
        petal.size,
        petal.size
      );
      ctx.restore();
    }
    schedule();
  }

  function stop() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    lastTime = undefined;
  }

  function sync() {
    stop();
    if (motion.matches) {
      hero.style.transform = originalTransform;
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    if (document.hidden) return;
    scroll();
    if (!ctx) return;
    resize();
    if (!images.length) {
      for (let i = 0; i < 12; i++) {
        const image = new Image();
        images.push(image);
        image.onload = () => {
          if (disposed) return;
          loaded.push(image);
          schedule();
        };
        image.src = `/particle/cherry_${i}.png`;
      }
    }
    schedule();
  }

  window.addEventListener('scroll', scroll, { passive: true });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', sync);
  sync();
  return () => {
    disposed = true;
    stop();
    for (const image of images) image.onload = null;
    window.removeEventListener('scroll', scroll);
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', sync);
    motion.removeEventListener('change', sync);
    hero.style.transform = originalTransform;
  };
}
