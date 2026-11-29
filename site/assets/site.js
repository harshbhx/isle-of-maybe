// Two small enhancements, each optional (SHIP-9.2): game clips play only while on screen, and the contents list
// on the policy pages marks the section you are reading. Without this script both pages still work.

// Plays the game clips only while they're on screen, and never under reduced motion.
// Without this script, each clip keeps its poster and its own play button.
(() => {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clips = document.querySelectorAll('video[data-play]');
  if (still || !('IntersectionObserver' in window)) return;
  const seen = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const v = e.target;
        if (e.isIntersecting) {
          v.preload = 'auto';
          v.play().catch(() => undefined);
        } else v.pause();
      }
    },
    { threshold: 0.35 }
  );
  for (const v of clips) {
    v.removeAttribute('controls');
    seen.observe(v);
  }
})();

// Marks the section you are reading in the contents list on the Privacy and Terms pages.
(() => {
  const links = [...document.querySelectorAll('.toc a[href^="#"]')];
  if (links.length === 0 || !('IntersectionObserver' in window)) return;
  const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const show = (id) => {
    for (const a of links) a.removeAttribute('aria-current');
    byId.get(id)?.setAttribute('aria-current', 'true');
  };
  const seen = new IntersectionObserver(
    (entries) => {
      for (const e of entries) if (e.isIntersecting) show(e.target.id);
    },
    { rootMargin: '-15% 0px -75% 0px' }
  );
  for (const id of byId.keys()) {
    const section = document.getElementById(id);
    if (section) seen.observe(section);
  }
})();
