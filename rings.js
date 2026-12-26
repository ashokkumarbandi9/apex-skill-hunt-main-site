// Follow page travel, including reverse scroll. Never run a continuous idle loop.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let angle = 0, target = 0, frame = 0, last = 0;
  function paint() {
    const now = performance.now();
    const delta = Math.min(50, now - last);
    last = now;
    angle += (target - angle) * (1 - Math.exp(-delta / 94));
    if (Math.abs(target - angle) < .08) angle = target;
    document.querySelectorAll('.apex-seal').forEach(seal => {
      if (!(seal instanceof HTMLElement)) return;
      seal.style.setProperty('--ring-turn', angle.toFixed(2) + 'deg');
    });
    frame = angle === target ? 0 : requestAnimationFrame(paint);
  }
  function sync() {
    const y = Math.max(0, window.scrollY);
    target = reduced.matches ? 0 : y * .3;
    if (reduced.matches) angle = 0;
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(paint);
    }
  }
  reduced.addEventListener('change', sync);
  window.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('pageshow', sync);
  sync();
})();
