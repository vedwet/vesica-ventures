// Preloader + entrance animations.
//  - .preloader: the Vesica mark assembles cell by cell while the page loads (ring, counter, bar), then lifts away.
//  - html.is-loaded: plays the hero intro (see "HERO INTRO" in styles.css).
//  - [data-reveal="up|fade|pop|grow|rise|words|line"]: animates in when scrolled into view.
//  - [data-reveal-stagger]: its direct [data-reveal] children animate one after another.
//  - [data-count]: numbers count up from zero when they come into view.
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('motion');

  // ---- split text into words for [data-reveal="words"] (keeps inline elements such as the photo pills) ----
  document.querySelectorAll('[data-reveal="words"]').forEach(el => {
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(child => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) return frag.append(part);
            const w = document.createElement('span');
            w.className = 'w';
            w.textContent = part;
            w.style.setProperty('--i', i++);
            frag.append(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && child.classList.contains('pill')) {
          child.classList.add('w');
          child.style.setProperty('--i', i++);
        } else if (child.nodeType === 1) {
          walk(child);
        }
      });
    };
    walk(el);
  });

  // ---- stagger delays ----
  document.querySelectorAll('[data-reveal-stagger]').forEach(group => {
    [...group.children].filter(c => c.hasAttribute('data-reveal'))
      .forEach((c, i) => c.style.setProperty('--d', `${(i * 0.09).toFixed(2)}s`));
  });

  // ---- count-up numbers ----
  const countUp = el => {
    const target = Number(el.dataset.count);
    if (reduce) return;
    const t0 = performance.now(), dur = 1600;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur);
      el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    el.textContent = '0';
    requestAnimationFrame(step);
  };

  // ---- scroll reveals ----
  const startReveals = () => {
    const targets = document.querySelectorAll('[data-reveal], [data-count]');
    if (reduce || !('IntersectionObserver' in window)) {
      targets.forEach(el => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      io.unobserve(el);
      if (el.hasAttribute('data-count')) return countUp(el);
      el.classList.add('is-in');
      // once played, drop the reveal hooks so hover effects and other transforms behave normally again
      const delay = parseFloat(getComputedStyle(el).getPropertyValue('--d')) || 0;
      const words = el.querySelectorAll('.w').length * 0.03;
      setTimeout(() => {
        el.removeAttribute('data-reveal');
        el.classList.remove('is-in');
      }, (delay + words + 1.6) * 1000);
    }), { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(el => io.observe(el));
  };

  // ---- preloader ----
  const pre = document.querySelector('.preloader');
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    root.classList.add('is-loaded');
    startReveals();
    if (!pre) return;
    pre.classList.add('is-done');
    setTimeout(() => pre.remove(), 1400);
  };
  if (!pre || reduce) {
    pre && pre.remove();
    return finish();
  }

  const ring = pre.querySelector('.preloader__progress');
  const count = pre.querySelector('.preloader__count');
  const bar = pre.querySelector('.preloader__bar span');
  const cells = [...pre.querySelectorAll('.preloader__cell')];
  const C = 2 * Math.PI * 64;
  ring.style.strokeDasharray = C;
  const MIN = 1900; // long enough to read the brand, short enough not to annoy
  const t0 = performance.now();
  let loaded = document.readyState === 'complete';
  addEventListener('load', () => (loaded = true));
  setTimeout(() => (loaded = true), 6000); // never hang on a slow asset
  setTimeout(finish, 7500); // hard cap, even if animation frames are throttled (background tab)
  // progress is computed from elapsed time, so it catches up even when frames arrive rarely
  const tick = now => {
    const t = Math.min(1, (now - t0) / MIN);
    const eased = 1 - Math.pow(1 - t, 2.4);
    const p = loaded ? 100 * eased : Math.min(88, 100 * eased);
    ring.style.strokeDashoffset = C * (1 - p / 100);
    bar.style.transform = `scaleX(${p / 100})`;
    count.textContent = String(Math.round(p)).padStart(3, '0');
    cells.forEach((cell, i) => cell.classList.toggle('is-on', p >= ((i + 1) / cells.length) * 100 - 1));
    if (p >= 100) return setTimeout(finish, 250);
    if (!finished) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
