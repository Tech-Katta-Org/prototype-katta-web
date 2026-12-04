// On every page: the header's "Start lesson 1 / Continue" button, the account link, sign-in error messages,
// the reading progress bar, the course drawer on small screens, and the search palette.
import { currentUser, showNotice, signIn, type User } from './client';
import './home';
import './palette';

// After a failed sign-in the API sends the reader back with ?auth_error=<reason>.
const AUTH_ERRORS: Record<string, string> = {
  expired: 'That sign-in took too long. Try again.',
  denied: 'Sign-in was cancelled.',
  failed: 'Sign-in did not work. Please try again.',
};
const url = new URL(location.href);
const authError = url.searchParams.get('auth_error');
if (authError) {
  showNotice(AUTH_ERRORS[authError] ?? AUTH_ERRORS.failed);
  url.searchParams.delete('auth_error');
  history.replaceState(history.state, '', url.pathname + url.search + url.hash);
}

// When signed in, a small "Account" link appears in the header. Nothing about signing in is shown there:
// reading is free, and sign-in is offered inside lessons as a way to save progress.
function renderAccount(user: User | null) {
  const link = document.querySelector<HTMLElement>('[data-account]');
  if (link && user) link.hidden = false;
}

document.querySelectorAll<HTMLElement>('[data-sign-in]').forEach((el) =>
  el.addEventListener('click', (e) => {
    e.preventDefault();
    signIn();
  }),
);
void currentUser().then(renderAccount);

// Course contents drawer (below 1024px wide the sidebar slides in from the left).
const side = document.querySelector<HTMLElement>('[data-side]');
const scrim = document.querySelector<HTMLElement>('[data-side-scrim]');
const menu = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
if (side && scrim && menu) {
  const setOpen = (open: boolean) => {
    side.classList.toggle('is-open', open);
    // While the drawer is open, the page behind it can't be tabbed to or scrolled.
    document.querySelectorAll<HTMLElement>('.app-main, .foot, .top').forEach((el) => (el.inert = open));
    document.body.style.overflow = open ? 'hidden' : '';
    scrim.hidden = !open;
    menu.setAttribute('aria-expanded', String(open));
    // Focus the page being read (not the first link), without undoing the scroll set below.
    if (open)
      (side.querySelector<HTMLElement>('a[aria-current="page"]') ?? side.querySelector('a'))?.focus({
        preventScroll: true,
      });
    else if (side.contains(document.activeElement)) menu.focus();
  };
  menu.addEventListener('click', () => setOpen(!side.classList.contains('is-open')));
  // Widening past the drawer size shows the sidebar in place: close the drawer so nothing stays inert.
  matchMedia('(min-width: 1024px)').addEventListener('change', (e) => {
    if (e.matches && side.classList.contains('is-open')) setOpen(false);
  });
  scrim.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && side.classList.contains('is-open')) {
      setOpen(false);
    }
  });
  // Keep the current lesson in view inside the sidebar (without scrolling the page itself).
  const current = side.querySelector<HTMLElement>('a[aria-current="page"]');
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
