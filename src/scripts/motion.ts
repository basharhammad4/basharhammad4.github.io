import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
const all = <T extends Element>(selector: string, scope: ParentNode = document) => [...scope.querySelectorAll<T>(selector)];
const one = <T extends Element>(selector: string, scope: ParentNode = document) => scope.querySelector<T>(selector);

const observers: IntersectionObserver[] = [];
/** Runs `enter` once, the first time an element rises past `line` (a share of the viewport height). */
const onFirstView = (elements: HTMLElement[], line: number, enter: (batch: HTMLElement[]) => void) => {
  const observer = new IntersectionObserver((entries) => {
    const batch = entries.filter((e) => e.isIntersecting).map((e) => e.target as HTMLElement);
    batch.forEach((el) => observer.unobserve(el));
    if (batch.length) enter(batch);
  }, { rootMargin: `0px 0px ${-Math.round((1 - line) * 100)}% 0px` });
  elements.forEach((el) => observer.observe(el));
  observers.push(observer);
};

const whenIdle = (run: () => void) =>
  ('requestIdleCallback' in window ? requestIdleCallback(run, { timeout: 600 }) : setTimeout(run, 100));

/** Starts every animation. Returns a function that stops them and leaves the final state. */
export function start(): () => void {
  let stopped = false;
  let lenis: Lenis | undefined;
  const raf = (time: number) => lenis?.raf(time * 1000);
  const refresh = () => ScrollTrigger.refresh();

  // Separate steps, so no single task holds up the main thread.
  const finishHero = hero();
  const steps = [
    headings,
    reveals,
    () => {
      lenis = new Lenis({ lerp: 0.12, anchors: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
    },
    () => {
      heatmap();
      document.addEventListener('filterchange', refresh);
    },
  ];
  const next = () => {
    if (stopped) return;
    steps.shift()?.();
    if (steps.length) whenIdle(next);
  };
  whenIdle(next);

  return () => {
    stopped = true;
    finishHero();
    observers.forEach((o) => o.disconnect());
    document.removeEventListener('filterchange', refresh);
    ScrollTrigger.getAll().forEach((t) => t.kill());
    gsap.ticker.remove(raf);
    lenis?.destroy();
    root.classList.remove('motion');
    const above = one<HTMLElement>('[data-above]');
    if (above) above.textContent = '0';
  };
}

/* ---------- Hero: terminal, then its own output becomes the dashboard ---------- */
function hero(): () => void {
  const frame = one<HTMLElement>('[data-hero-frame]');
  const button = one<HTMLButtonElement>('[data-hero-skip]');
  if (!frame || !button) return () => {};

  const lines = all<HTMLElement>('[data-line]', frame);
  const commands = lines.map((l) => one<HTMLElement>('[data-command]', l)!);
  const text = commands.map((c) => c.textContent ?? '');
  const counters = all<HTMLElement>('[data-count]', frame);
  const fades = all<HTMLElement>('[data-fade]', frame);
  const targets = all<HTMLElement>('[data-target]', frame);
  let timeline: gsap.core.Timeline | null = null;

  const finish = () => {
    timeline?.kill();
    timeline = null;
    frame.classList.add('is-card', 'is-done');
    gsap.set([...targets, ...fades], { clearProps: 'all' });
    counters.forEach((c) => { c.textContent = c.dataset.count!; });
    commands.forEach((c, i) => { c.textContent = text[i]; });
    button.textContent = 'Replay';
    button.setAttribute('aria-label', 'Replay animation');
  };

  const morph = () => {
    const used: Record<string, number> = {};
    const tokens = all<HTMLElement>('[data-token]', frame);
    // Measure both layouts before anything moves.
    const pairs = targets.map((target) => {
      const kind = target.dataset.target!;
      const index = (used[kind] = (used[kind] ?? -1) + 1);
      const token = tokens.filter((t) => t.dataset.token === kind)[index];
      return { target, kind, from: token?.getBoundingClientRect(), to: target.getBoundingClientRect() };
    });

    frame.classList.add('is-card');
    const tl = gsap.timeline({ onComplete: finish });
    tl.to(lines, { opacity: 0, duration: 0.25, ease: 'power1.out' }, 0);
    pairs.forEach(({ target, kind, from, to }) => {
      if (!from) {
        tl.fromTo(target, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power2.out' }, 0.45);
        return;
      }
      const scale = Math.min(1, from.height / to.height);
      tl.fromTo(target,
        { x: from.left - to.left, y: from.top - to.top, scale, opacity: 0.4 },
        { x: 0, y: 0, scale: 1, opacity: 1, duration: 0.7, ease: 'power3.out' },
        kind === 'name' ? 0 : kind === 'metric' ? 0.06 : 0.12);
    });
    tl.fromTo(fades, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: 'power2.out' }, 0.4);
    counters.forEach((counter) => {
      const state = { n: 0 };
      tl.to(state, {
        n: Number(counter.dataset.count), duration: 0.7, ease: 'power2.out',
        onUpdate: () => { counter.textContent = String(Math.round(state.n)); },
      }, 0.1);
    });
    return tl;
  };

  const play = () => {
    frame.classList.remove('is-card', 'is-done');
    button.textContent = 'Skip';
    button.setAttribute('aria-label', 'Skip animation');
    gsap.set(lines, { clearProps: 'all' });
    lines.forEach((l) => l.classList.remove('is-on', 'is-typing'));
    all('[data-output]', frame).forEach((o) => o.classList.remove('is-on'));

    const tl = gsap.timeline({ delay: 0.25 });
    lines.forEach((line, i) => {
      const command = commands[i];
      const output = one<HTMLElement>('[data-output]', line);
      const state = { n: 0 };
      command.textContent = '';
      tl.call(() => {
        lines.forEach((l) => l.classList.toggle('is-typing', l === line));
        line.classList.add('is-on');
      });
      tl.to(state, {
        n: text[i].length, duration: text[i].length * 0.022, ease: 'none',
        onUpdate: () => { command.textContent = text[i].slice(0, Math.round(state.n)); },
      }, '+=0.12');
      if (output) tl.call(() => output.classList.add('is-on'), undefined, '+=0.12');
      tl.to({}, { duration: output ? 0.22 : 0.4 });
    });
    tl.call(() => { timeline = morph(); });
    timeline = tl;
  };

  button.addEventListener('click', () => (frame.classList.contains('is-done') ? play() : finish()));

  // Arriving on a deep link: no one is watching the hero, so show the result.
  if (window.scrollY > window.innerHeight * 0.6 || location.hash.length > 1) finish();
  else play();
  return finish;
}

/* ---------- Headings: one scramble, first view only ---------- */
function headings() {
  const glyphs = 'abcdefghijklmnopqrstuvwxyz0123456789/_-';
  onFirstView(all<HTMLElement>('[data-scramble]'), 0.92, (batch) => batch.forEach((heading) => {
    const holder = one<HTMLElement>('[data-scramble-text]', heading)!;
    const original = holder.textContent ?? '';
    // Give each word a fixed width so the changing letters never reflow the line.
    const words = original.split(' ');
    holder.innerHTML = words.map(() => '<span class="scramble-word"></span>').join(' ');
    const spans = all<HTMLElement>('.scramble-word', holder);
    spans.forEach((s, i) => { s.textContent = words[i]; });
    const widths = spans.map((s) => s.getBoundingClientRect().width);
    spans.forEach((s, i) => { s.style.width = `${widths[i]}px`; });

    const total = original.length;
    const state = { n: 0 };
    gsap.to(state, {
      n: total, duration: 0.65, ease: 'power1.out',
      onUpdate: () => {
        let offset = 0;
        spans.forEach((s, i) => {
          const word = words[i];
          const settled = Math.max(0, Math.min(word.length, Math.round(state.n) - offset));
          s.textContent = word.slice(0, settled) + word.slice(settled).replace(/[\w]/g, () => glyphs[Math.floor(Math.random() * glyphs.length)]);
          offset += word.length + 1;
        });
      },
      onComplete: () => { holder.textContent = original; },
    });
  }));
}

/* ---------- Enter reveals, drawings and status chips ---------- */
function reveals() {
  onFirstView(all<HTMLElement>('[data-reveal]'), 0.92, (batch) => batch.forEach((el, i) => {
    el.style.setProperty('--d', `${Math.min(i, 4) * 60}ms`);
    el.classList.add('is-in');
  }));
  const addClass = (name: string) => (batch: HTMLElement[]) => batch.forEach((el) => el.classList.add(name));
  onFirstView(all<HTMLElement>('[data-timeline], [data-constellation]'), 0.75, addClass('is-drawn'));
  onFirstView(all<HTMLElement>('[data-chip]'), 0.72, addClass('is-flipped'));

  // Cards brought back by a filter are never left hidden or unflipped.
  document.addEventListener('filterchange', () => {
    all<HTMLElement>('[data-case]:not([hidden])').forEach((card) => {
      card.classList.add('is-in');
      one('[data-chip]', card)?.classList.add('is-flipped');
    });
  });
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
