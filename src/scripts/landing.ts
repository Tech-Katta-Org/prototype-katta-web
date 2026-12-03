// The landing page script. It decides between the 3D world and the still picture, loads three.js only when it is
// needed (its own chunk, after first paint), mounts the scroll story, and wires the hint, the part cards, the
// keyboard list, the chapter rail, the theme and the quality ladder. Without 3D the page is already complete.
import { COURSE_SLUG, HERO_STEP, infoFor, SCENE, STEPS, STRETCHES } from '../scenes/landing';
import { decodeLevel, encodeLevel, settingsFor, startLevel, STORAGE_KEY } from '../three/quality';
import type { Level } from '../three/quality';

interface Running {
  stop(): void;
}

const zone = document.querySelector<HTMLElement>('[data-zone]');
const storyEl = zone?.querySelector<HTMLElement>('[data-story]');
const canvas = zone?.querySelector<HTMLCanvasElement>('[data-canvas]');
const overlay = zone?.querySelector<HTMLElement>('[data-overlay]');
const slot = zone?.querySelector<HTMLElement>('[data-hero-slot]');
const ui = zone?.querySelector<HTMLElement>('[data-stage-ui]');
const hint = zone?.querySelector<HTMLElement>('[data-hint]');
const railItems = Array.from(zone?.querySelectorAll<HTMLElement>('[data-rail-item]') ?? []);

const phoneQuery = window.matchMedia('(max-width: 760px)');
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

type Nav = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

function saveData(): boolean {
  return (navigator as Nav).connection?.saveData === true;
}

function hasWebGL2(): boolean {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

/** Reduced motion, Save-Data and no WebGL all keep the still picture. */
// The 3D world is off while it is redesigned (owner, 2026-12-04): readers get the still pictures. To turn it on, add
// data-three-d="on" to the [data-zone] element in src/pages/index.astro.
function wants3D(): boolean {
  if (zone?.dataset.threeD !== 'on') return false;
  return !motionQuery.matches && !saveData() && hasWebGL2();
}

function rememberedLevel(): Level | null {
  try {
    return decodeLevel(localStorage.getItem(STORAGE_KEY), Date.now());
  } catch {
    return null;
  }
}

function rememberLevel(level: Level): void {
  try {
    localStorage.setItem(STORAGE_KEY, encodeLevel(level, Date.now()));
  } catch {
    // Storage is blocked (private mode): the level is simply not remembered.
  }
}

function whenIdle(callback: () => void): void {
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(callback, { timeout: 1500 });
  else window.setTimeout(callback, 200);
}

async function start(): Promise<Running | null> {
  if (!zone || !storyEl || !canvas || !overlay || !slot || !ui) return null;
  const [{ createWorld }, { mountStory }, { watchTheme }] = await Promise.all([
    import('../three/world'),
    import('../three/story'),
    import('../three/palette'),
  ]);

  const nav = navigator as Nav;
  const level = startLevel(
    { phone: phoneQuery.matches, cores: nav.hardwareConcurrency, memory: nav.deviceMemory, saveData: saveData() },
    rememberedLevel(),
  );
  const root = document.documentElement;
  root.classList.toggle('lite', settingsFor(level).lite);

  const cleanups: (() => void)[] = [];
  let stopped = false;
  let story: ReturnType<typeof mountStory> | null = null;

  // The canvas needs its size to start, so the stage is shown first; the still picture stays until a frame is drawn.
  zone.classList.add('is-3d');
  const world = createWorld(canvas, overlay, {
    reduced: false,
    label: 'A small system drawn in 3D',
    level,
    plates: STRETCHES.map((s) => ({ name: s.name, ids: s.parts })),
    onLevel(next) {
      root.classList.toggle('lite', settingsFor(next).lite);
      rememberLevel(next);
    },
    onLost() {
      stop();
    },
  });
  if (!world) {
    zone.classList.remove('is-3d');
    return null;
  }

  function stop(): void {
    if (stopped) return;
    stopped = true;
    for (const cleanup of cleanups.splice(0)) cleanup();
    story?.dispose();
    world?.dispose();
    zone?.classList.remove('is-3d', 'is-live');
    hint?.setAttribute('hidden', '');
    for (const item of railItems) item.classList.remove('is-current');
  }

  world.setScene(SCENE);
  cleanups.push(watchTheme(() => world.refreshTheme()));

  // --- The card that opens when a part is tapped -------------------------------------------------------------
  let card: HTMLElement | null = null;
  let opener: HTMLElement | null = null;
  let openedAt = 0;

  function closeCard(restoreFocus = false): void {
    if (!card) return;
    card.remove();
    card = null;
    world?.setSelected(null);
    if (restoreFocus && opener?.isConnected && !opener.hidden) opener.focus();
    opener = null;
  }

  function openCard(id: string, from: HTMLElement | null): void {
    const info = infoFor(SCENE, id);
    if (!info || !ui) return;
    closeCard();
    opener = from;
    openedAt = window.scrollY;
    world?.setSelected(id);

    const el = document.createElement('div');
    el.className = 'part-card glass';
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', info.title);
    el.tabIndex = -1;

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'part-card-close';
    close.setAttribute('aria-label', 'Close');
    close.textContent = '×';
    close.addEventListener('click', () => closeCard(true));
    const title = document.createElement('h3');
    title.textContent = info.title;
    const text = document.createElement('p');
    text.textContent = info.text;
    el.append(close, title, text);

    if (info.lesson) {
      const link = document.createElement('a');
      link.className = 'part-card-link';
      link.href = `/courses/${COURSE_SLUG}/lessons/${info.lesson.slug}`;
      link.textContent = `Read: ${info.lesson.title} →`;
      el.append(link);
    } else {
      const soon = document.createElement('p');
      soon.className = 'label part-card-soon';
      soon.textContent = 'Coming in System Design';
      el.append(soon);
    }
    ui.append(el);
    card = el;

    // Next to the part, on whichever side has room; a sheet at the bottom on a phone.
    const rect = world?.partScreenRect(id);
    if (phoneQuery.matches || !rect) {
      el.classList.add('is-sheet');
    } else {
      const box = ui.getBoundingClientRect();
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      let left = rect.x + rect.width + 14 - box.left;
      if (left + w > box.width - 12) left = rect.x - w - 14 - box.left;
      left = Math.max(12, Math.min(left, box.width - w - 12));
      const top = Math.max(12, Math.min(rect.y - box.top, box.height - h - 12));
      el.style.left = `${Math.round(left)}px`;
      el.style.top = `${Math.round(top)}px`;
    }
    if (from) el.focus();
  }

  // --- The hint: gone after the first tap or a quarter screen of scrolling ------------------------------------
  let hintGone = false;
  function hideHint(): void {
    if (hintGone || !hint) return;
    hintGone = true;
    hint.classList.add('is-gone');
    window.setTimeout(() => hint.setAttribute('hidden', ''), 260);
  }

  const onScroll = () => {
    if (window.scrollY > window.innerHeight * 0.25) hideHint();
    if (card && Math.abs(window.scrollY - openedAt) > 24) closeCard();
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  cleanups.push(() => window.removeEventListener('scroll', onScroll));

  cleanups.push(
    world.onPick((id) => {
      if (id) {
        hideHint();
        openCard(id, null);
      } else {
        closeCard();
      }
    }),
  );

  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && card) closeCard(true);
  };
  const onDocumentClick = (event: MouseEvent) => {
    const target = event.target as Node | null;
    if (card && target && !card.contains(target) && target !== canvas && !(opener?.contains(target) ?? false))
      closeCard();
  };
  document.addEventListener('keydown', onKey);
  document.addEventListener('click', onDocumentClick);
  cleanups.push(() => {
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('click', onDocumentClick);
    closeCard();
  });

  // --- The keyboard way in: one button for each part that is showing ----------------------------------------
  const keys = document.createElement('div');
  keys.className = 'stage-keys';
  keys.setAttribute('role', 'group');
  keys.setAttribute('aria-label', 'Parts of the world');
  const buttons = new Map<string, HTMLButtonElement>();
  for (const [id, part] of Object.entries(SCENE.parts)) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'key-btn';
    button.hidden = true;
    button.textContent = part.name;
    button.addEventListener('click', () => openCard(id, button));
    buttons.set(id, button);
    keys.append(button);
  }
  ui.append(keys);
  cleanups.push(() => keys.remove());

  // --- The story ------------------------------------------------------------------------------------------------
  story = mountStory(storyEl, STEPS, {
    world,
    hero: HERO_STEP,
    slot,
    phone: () => phoneQuery.matches,
    onChapter(index) {
      railItems.forEach((item, i) => item.classList.toggle('is-current', i === index));
    },
    onParts(ids) {
      for (const [id, button] of buttons) button.hidden = !ids.includes(id);
    },
  });

  void world.firstFrame.then(() => {
    if (stopped) return;
    zone.classList.add('is-live');
    if (hint && !hintGone) hint.hidden = false;
  });

  // When the page is hidden for good, or the stage leaves the page, give the GPU back.
  const onPageHide = () => stop();
  window.addEventListener('pagehide', onPageHide);
  cleanups.push(() => window.removeEventListener('pagehide', onPageHide));
  const parent = zone.parentElement;
  if (parent) {
    const gone = new MutationObserver(() => {
      if (!zone.isConnected) stop();
    });
    gone.observe(parent, { childList: true });
    cleanups.push(() => gone.disconnect());
  }

  return { stop };
}

function boot(): void {
  if (!zone || !wants3D()) return;
  let running: Running | null = null;
  let starting = false;

  const begin = () => {
    if (running || starting) return;
    starting = true;
    start()
      .then((r) => {
        running = r;
      })
      .catch(() => {
        // Anything that goes wrong loading or drawing the 3D leaves the still picture and the plain words.
        zone.classList.remove('is-3d', 'is-live');
        storyEl?.classList.add('flat');
      })
      .finally(() => {
        starting = false;
      });
  };

  // Wait until the zone is near the screen and the browser is idle, so the 3D never competes with first paint.
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      observer.disconnect();
      whenIdle(begin);
    },
    { rootMargin: '200px' },
  );
  observer.observe(zone);

  // Coming back from the back/forward cache after the 3D was freed: start again.
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && !running && wants3D()) whenIdle(begin);
  });
  window.addEventListener('pagehide', () => {
    running?.stop();
    running = null;
  });
}

boot();
