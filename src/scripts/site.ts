// On every page: the header's "Start lesson 1 / Continue" button, the course drawer on small screens, the reading
// progress bar and the search palette.
import './home';
import './palette';

// The sidebar drawer: a lesson's course, or the dashboard's menu (below 1024px wide it slides in from the left).
const side = document.querySelector<HTMLElement>('[data-side]');
const scrim = document.querySelector<HTMLElement>('[data-side-scrim]');
const menu = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
if (side && scrim && menu) {
  const setOpen = (open: boolean, restoreFocus = true) => {
    side.classList.toggle('is-open', open);
    // While the drawer is open, the page behind it can't be tabbed to or scrolled.
    document.querySelectorAll<HTMLElement>('.app-main, .foot, .top').forEach((el) => (el.inert = open));
    document.body.style.overflow = open ? 'hidden' : '';
    scrim.hidden = !open;
    menu.setAttribute('aria-expanded', String(open));
    // Focus the current link (the lesson being read, or the dashboard's section in view), not the first one, without
    // undoing the scroll set below.
    if (open)
      (side.querySelector<HTMLElement>('a[aria-current]') ?? side.querySelector('a'))?.focus({
        preventScroll: true,
      });
    else if (restoreFocus && side.contains(document.activeElement)) menu.focus();
  };
  menu.addEventListener('click', () => setOpen(!side.classList.contains('is-open')));
  // Widening past the drawer size shows the sidebar in place: close the drawer so nothing stays inert. Focus stays
  // where it is (the sidebar is still on screen; the menu button is hidden at this width).
  matchMedia('(min-width: 1024px)').addEventListener('change', (e) => {
    if (e.matches && side.classList.contains('is-open')) setOpen(false, false);
  });
  scrim.addEventListener('click', () => setOpen(false));
  // Links in the drawer that stay on this page (the dashboard's menu). Caught before the link's own listeners run.
  side.addEventListener(
    'click',
    (e) => {
      const link = e.target instanceof Element ? e.target.closest('a') : null;
      if (!link) return;
      // A new tab or window: this page stays as it is.
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const open = side.classList.contains('is-open');
      // A section of this page: close the drawer if it is open, let the browser scroll there, and move focus to that
      // section (at every width, so screen readers announce where the reader landed).
      if (link.hash && link.pathname === location.pathname) {
        const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
        if (open) setOpen(false, false);
        target?.focus({ preventScroll: true });
        return;
      }
      if (!open) return;
      // The search palette: close the drawer first, so focus is on the menu button when the palette opens and goes
      // back there when it closes.
      if (link.matches('[data-palette-open]')) return setOpen(false);
      // Another page: close the drawer, so the page does not come back with it open from the back/forward cache.
      setOpen(false, false);
    },
    { capture: true },
  );
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && side.classList.contains('is-open')) {
      setOpen(false);
    }
  });
  // Keep the current lesson in view inside the sidebar (without scrolling the page itself).
  const current = side.querySelector<HTMLElement>('a[aria-current]');
  if (current) side.scrollTop = Math.max(0, current.offsetTop - side.clientHeight / 2);
}

// Reading progress bar, on pages that have an article.
const article = document.querySelector<HTMLElement>('[data-article]');
const bar = document.querySelector<HTMLElement>('[data-read-progress]');
if (article && bar) {
  let queued = false;
  const update = () => {
    queued = false;
    const rect = article.getBoundingClientRect();
    const total = rect.height - innerHeight;
    const done = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 1;
    bar.style.transform = `scaleX(${done})`;
  };
  const onScroll = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(update);
    }
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll, { passive: true });
  update();
}
