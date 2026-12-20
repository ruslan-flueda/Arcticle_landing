(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const problems = document.querySelector('.problems');
  if (!problems || !('IntersectionObserver' in window)) return;

  // Quotes travel from the heading to their CSS positions as the section comes into view.
  const cards = [...problems.querySelectorAll('.quote')];
  let mouse = null;
  let frame = 0;
  let visible = false;

  function paint() {
    frame = 0;
    if (reduced.matches || !visible) return;
    const rect = problems.getBoundingClientRect();
    const revealDistance = Math.min(innerHeight * 0.58, rect.height * 0.8);
    // Cards must reach their final positions before the heading passes the viewport centre.
    const progress =
      (innerHeight - rect.top - Math.min(115, rect.height * 0.14)) / revealDistance;
    const x = mouse ? mouse.x - rect.left : 0;
    const y = mouse ? mouse.y - rect.top : 0;

    // Read layout once before writing transforms, which never change offsetLeft/Top.
    const positions = cards.map((card) => [card.offsetLeft, card.offsetTop]);
    cards.forEach((card, i) => {
      const progressForCard = Math.max(0, Math.min(1, (progress - i * 0.018) / 0.91));
      const remaining = (1 - progressForCard) ** 2.4;
      const [centerX, centerY] = positions[i];
      const dx = centerX - x;
      const dy = centerY - y;
      const distance = Math.hypot(dx, dy);
      const force = mouse ? Math.max(0, 1 - distance / 285) ** 2 * progressForCard : 0;
      const drift = (force * 36) / Math.max(35, distance);
      card.style.setProperty(
        '--shift-x',
        (rect.width / 2 - centerX) * remaining + dx * drift + 'px',
      );
      card.style.setProperty(
        '--shift-y',
        (rect.height / 2 - centerY) * remaining + dy * drift + 'px',
      );
      card.style.setProperty('--turn', (i % 2 ? 1 : -1) * (remaining * 15 + force * 5) + 'deg');
      card.style.setProperty('--scale', 1 - remaining * 0.28);
      card.style.opacity = Math.min(1, progressForCard * 3);
    });
  }

  function schedule() {
    if (!frame && visible && !reduced.matches) frame = requestAnimationFrame(paint);
  }
  const visibility = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    },
    { rootMargin: '120px' },
  );
  visibility.observe(problems);
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  reduced.addEventListener('change', schedule);

  for (const panel of document.querySelectorAll('.hero, .problems')) {
    panel.addEventListener('pointermove', (event) => {
      if (!pointer.matches || reduced.matches) return;
      const bounds = panel.getBoundingClientRect();
      panel.style.setProperty(
        '--x',
        40 + ((event.clientX - bounds.left) / bounds.width) * 20 + '%',
      );
      panel.style.setProperty(
        '--y',
        40 + ((event.clientY - bounds.top) / bounds.height) * 20 + '%',
      );
      if (panel === problems) {
        mouse = { x: event.clientX, y: event.clientY };
        schedule();
      }
    });
    panel.addEventListener('pointerleave', () => {
      panel.style.removeProperty('--x');
      panel.style.removeProperty('--y');
      mouse = null;
      schedule();
    });
  }

  // IntersectionObserver reveals each feature only once.
  const reveal = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        reveal.unobserve(entry.target);
      }
    },
    { threshold: 0.12 },
  );
  for (const feature of document.querySelectorAll('.features figure')) {
    feature.classList.add('will-reveal');
    reveal.observe(feature);
  }
})();
