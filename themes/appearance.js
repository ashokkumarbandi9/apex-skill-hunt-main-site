// Each occasion owns its greeting and a scoped stylesheet. Unknown IDs use the normal site.
(() => {
  const themes = new Map([
    ['new-year-2027', 'Merry Christmas & Happy New Year 2027']
  ]);
  const root = document.documentElement;
  const target = document.querySelector('.intro, .page-hero .container, .downloads');
  const greeting = document.createElement('div');
  greeting.className = 'occasion-greeting';
  let pending = false;
  let stop = null;

  function apply(id) {
    if (!target) return;
    const active = themes.has(id) ? id : undefined;
    if (root.dataset.occasion === active) return;
    stop?.();
    stop = null;
    if (active) {
      greeting.textContent = themes.get(active);
      target.prepend(greeting);
      root.dataset.occasion = active;
      if (active === 'new-year-2027') {
        import('./celebrate.js').then(({celebrate}) => {
          if (root.dataset.occasion === active && !stop) stop = celebrate(document.body);
        }).catch(() => {});
      }
    } else {
      greeting.remove();
      delete root.dataset.occasion;
    }
    // Recalculate the stacked cards after the mobile introduction changes height.
    window.ScrollTrigger?.refresh();
  }

  async function refresh() {
    if (pending || document.hidden) return;
    pending = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch('https://vsehjngxnyfkchkmqula.supabase.co/rest/v1/website_theme?select=theme_id&singleton=eq.true', {
        headers: { apikey: 'sb_publishable_waHbAsv9IU3T8BSggh4CtA_D-8cNMiA' },
        cache: 'no-store', signal: controller.signal
      });
      if (res.ok) apply((await res.json())[0]?.theme_id);
    } catch {
      // The site stays usable even when the appearance service is offline.
    } finally {
      clearTimeout(timeout);
      pending = false;
    }
  }
  refresh();
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', e => { if (e.persisted) refresh(); });
  setInterval(refresh, 30000);
})();
