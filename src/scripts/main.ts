// Interactions that work with or without motion. The animation code (GSAP,
// ScrollTrigger, Lenis) is a separate chunk, loaded only when motion is allowed.

declare global {
  interface Window { __motionReady?: boolean }
}

const root = document.documentElement;
const all = <T extends Element>(selector: string, scope: ParentNode = document) => [...scope.querySelectorAll<T>(selector)];
const one = <T extends Element>(selector: string, scope: ParentNode = document) => scope.querySelector<T>(selector);

/* ---------- Theme ---------- */
const themeButton = one<HTMLButtonElement>('[data-theme-toggle]');
const labelTheme = () => themeButton?.setAttribute('aria-label', root.dataset.theme === 'light' ? 'Use dark theme' : 'Use light theme');
labelTheme();
themeButton?.addEventListener('click', () => {
  const next = root.dataset.theme === 'light' ? 'dark' : 'light';
  root.dataset.theme = next;
  one<HTMLMetaElement>('meta[name="theme-color"]')!.content = next === 'light' ? '#fafafa' : '#0a0a0a';
  try { localStorage.setItem('theme', next); } catch { /* private mode */ }
  labelTheme();
});

/* ---------- Mobile menu ---------- */
const menuButton = one<HTMLButtonElement>('[data-menu-toggle]');
const menu = one<HTMLElement>('#menu');
const setMenu = (open: boolean) => {
  if (!menu || !menuButton) return;
  menu.hidden = !open;
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.textContent = open ? 'Close' : 'Menu';
};
menuButton?.addEventListener('click', () => setMenu(menu?.hidden ?? false));
menu?.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu && !menu.hidden) { setMenu(false); menuButton?.focus(); }
});

/* ---------- Framework filter: constellation and case studies share one state ---------- */
const sky = one<HTMLElement>('[data-constellation]');
const cases = all<HTMLElement>('[data-case]');
const status = one<HTMLElement>('[data-filter-status]');

const setFilter = (id: string) => {
  const active = id !== 'all';
  sky?.classList.toggle('has-active', active);
  all('[data-link]').forEach((l) => l.classList.toggle('is-on', l.getAttribute('data-link') === id));
  all<HTMLElement>('[data-ref]').forEach((r) => { r.hidden = r.dataset.ref !== id; });
  all<HTMLElement>('[data-detail]').forEach((d) => { d.hidden = d.dataset.detail !== id; });
  all<HTMLElement>('[data-framework]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.framework === id)));
  all<HTMLElement>('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === id)));

  let shown = 0;
  cases.forEach((card) => {
    const match = !active || (card.dataset.frameworks ?? '').split(' ').includes(id);
    card.hidden = !match;
    if (match) shown += 1;
  });
  if (status) status.textContent = `${shown} case ${shown === 1 ? 'study' : 'studies'} shown.`;
  document.dispatchEvent(new CustomEvent('filterchange'));
};

all<HTMLElement>('[data-filter]').forEach((b) => b.addEventListener('click', () => setFilter(b.dataset.filter!)));
all<HTMLElement>('[data-framework]').forEach((b) =>
  b.addEventListener('click', () => setFilter(b.getAttribute('aria-pressed') === 'true' ? 'all' : b.dataset.framework!)));

/* ---------- Motion ---------- */
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
if (root.classList.contains('motion')) {
  import('./motion')
    .then(({ start }) => {
      // The safety timer in <head> may already have given up and shown everything.
      if (!root.classList.contains('motion')) return;
      window.__motionReady = true;
      const stop = start();
      if (reduced.matches) return stop();
      reduced.addEventListener('change', (e) => { if (e.matches) stop(); }, { once: true });
    })
    .catch(() => root.classList.remove('motion'));
}

export {};
