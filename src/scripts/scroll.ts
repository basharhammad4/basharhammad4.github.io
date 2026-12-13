import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

const all = <T extends Element>(selector: string, scope: ParentNode = document) => [...scope.querySelectorAll<T>(selector)];
const one = <T extends Element>(selector: string, scope: ParentNode = document) => scope.querySelector<T>(selector);

/** Smooth scrolling and the scroll-driven heatmap. Returns a function that stops both. */
export function startScroll(): () => void {
  const lenis = new Lenis({ lerp: 0.12, anchors: true });
  const raf = (time: number) => lenis.raf(time * 1000);
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);

  heatmap();
  // Page height changes when cards are filtered.
  const refresh = () => ScrollTrigger.refresh();
  document.addEventListener('filterchange', refresh);

  return () => {
    document.removeEventListener('filterchange', refresh);
    ScrollTrigger.getAll().forEach((t) => t.kill());
    gsap.ticker.remove(raf);
    lenis.destroy();
    const above = one<HTMLElement>('[data-above]');
    if (above) above.textContent = '0';
  };
}

/* ---------- Risk matrix: scroll treats the highest scores first ---------- */
function heatmap() {
  const track = one<HTMLElement>('[data-heat-track]');
  const counter = one<HTMLElement>('[data-above]');
  if (!track || !counter) return;

  const services = all<HTMLElement>('[data-service]', track);
  const cells = all<HTMLElement>('[data-cell]', track)
    .filter((c) => c.dataset.band !== 'low')
    .sort((a, b) => Number(b.dataset.score) - Number(a.dataset.score));

  const render = (progress: number) => {
    const treated = Math.round(gsap.utils.clamp(0, 1, (progress - 0.06) / 0.8) * cells.length);
    cells.forEach((c, i) => c.classList.toggle('is-treated', i < treated));
    counter.textContent = String(cells.length - treated);
    const active = Math.min(services.length - 1, Math.floor(progress * services.length));
    services.forEach((s, i) => s.classList.toggle('is-active', i === active));
  };
  render(0);

  ScrollTrigger.create({
    trigger: track,
    start: () => (track.offsetHeight > window.innerHeight * 2 ? 'top 64px' : 'top 60%'),
    end: () => (track.offsetHeight > window.innerHeight * 2 ? 'bottom bottom' : 'bottom 80%'),
    onUpdate: (self) => render(self.progress),
    onRefresh: (self) => render(self.progress),
  });
}
