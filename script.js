(() => {
  const one = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const menu = one('.menu');
  const nav = one('#navigation');
  function setMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
    menu.textContent = open ? '×' : '☰';
  }
  menu.addEventListener('click', () => {
    setMenu(!nav.classList.contains('open'));
    if (nav.classList.contains('open')) nav.querySelector('a').focus({preventScroll:true});
  });
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  matchMedia('(max-width:1150px)').addEventListener('change', () => setMenu(false));

  const slides = all('.slide');
  if (slides.length) {
    const pause = one('.pause');
    let paused = motion.matches, timer, index = 0;
    function show(step) {
      index = (index + step + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        slide.classList.toggle('current', i === index);
        slide.setAttribute('aria-hidden', String(i !== index));
      });
    }
    function schedule() {
      clearInterval(timer);
      if (!paused && !document.hidden) timer = setInterval(() => show(1), 6500);
      pause.textContent = paused ? '▶' : 'Ⅱ';
      pause.setAttribute('aria-label', paused ? 'Play slideshow' : 'Pause slideshow');
    }
    pause.addEventListener('click', () => { paused = !paused; schedule(); });
    document.addEventListener('visibilitychange', schedule);
    motion.addEventListener('change', () => { paused = motion.matches; schedule(); });
    all('.slide-tools [data-step]').forEach(button => {
      button.addEventListener('click', () => { show(Number(button.dataset.step)); schedule(); });
    });
    schedule();
  }

  const gallery = one('.classroom-marquee');
  if (gallery) {
    const [prev, next] = all('.gallery-tools button');
    const cards = all('.classroom-shot');
    const sync = () => {
      prev.disabled = gallery.scrollLeft < 2;
      next.disabled = gallery.scrollLeft + gallery.clientWidth >= gallery.scrollWidth - 2;
    };
    [prev, next].forEach(button => button.addEventListener('click', () => {
      const stride = cards[1].offsetLeft - cards[0].offsetLeft;
      gallery.scrollBy({left: Number(button.dataset.step) * stride, behavior: motion.matches ? 'instant' : 'smooth'});
    }));
    gallery.addEventListener('scroll', sync, {passive:true});
    window.addEventListener('resize', sync);
    sync();
  }

  if ('IntersectionObserver' in window && !motion.matches) {
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        const order = [...el.parentElement.children].indexOf(el);
        setTimeout(() => el.classList.remove('waiting'), (order % 3) * 75);
        reveal.unobserve(el);
      }
    }, {rootMargin: '0px 0px 32px'});
    motion.addEventListener('change', () => {
      if (motion.matches) {
        reveal.disconnect();
        all('.waiting').forEach(el => el.classList.remove('waiting'));
      }
    });
    all('.reveal').forEach(el => {
      if (el.getBoundingClientRect().top < innerHeight) return;
      el.classList.add('waiting');
      reveal.observe(el);
    });
  }
  if (matchMedia('(pointer:fine)').matches) {
    all('.service').forEach(card => {
      card.addEventListener('pointermove', e => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--x', (e.clientX - rect.left) + 'px');
        card.style.setProperty('--y', (e.clientY - rect.top) + 'px');
      });
      card.addEventListener('pointerleave', () => card.style.removeProperty('--x'));
    });
  }
  // Keep controls and the gallery independent of animation dependencies.
  const progress = one('.progress');
  const steps = all('.journey-step');
  let pending = false;
  function update() {
    pending = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    let distance = Infinity, active;
    for (const step of steps) {
      const rect = step.getBoundingClientRect();
      const delta = Math.abs(rect.top + rect.height / 2 - innerHeight / 2);
      if (delta < distance) { active = step; distance = delta; }
    }
    steps.forEach(step => step.classList.toggle('highlight', step === active));
    progress.style.transform = 'scaleX(' + (max > 0 ? scrollY / max : 0) + ')';
  }
  function queue() {
    if (!pending) requestAnimationFrame(update);
    pending = true;
  }
  window.addEventListener('scroll', queue, {passive:true});
  window.addEventListener('resize', queue);
  update();

  // Contact form handler remains compatible with the existing Web3Forms setup.
  const form = document.getElementById('contactForm');
  const success = document.getElementById('success');
  if (form) {
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const button = form.querySelector('button[type="submit"]');
      if (button) { button.disabled = true; button.textContent = 'Sending...'; }
      if (success) success.textContent = '';
      try {
        const response = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: new FormData(form) });
        const result = await response.json();
        if (response.ok && result.success) {
          if (success) success.textContent = 'Thank you! Your enquiry has been sent successfully. We will contact you soon.';
          form.reset();
        } else if (success) {
          success.textContent = "Sorry, we couldn't send your enquiry. Please try again or email info@apexskillhunt.in.";
        }
      } catch (error) {
        if (success) success.textContent = 'Connection error. Please try again or email info@apexskillhunt.in.';
      } finally {
        if (button) { button.disabled = false; button.textContent = 'Send Enquiry →'; }
      }
    });
  }
})();
