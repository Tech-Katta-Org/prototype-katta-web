// On every page: colour theme toggle, the account button, sign-in error messages, reading progress bar.
import { currentUser, showNotice, signIn, type User } from './client';

// Theme: system by default; the toggle flips to the opposite of what is showing and remembers it.
const root = document.documentElement;
document.querySelector<HTMLButtonElement>('[data-theme-toggle]')?.addEventListener('click', () => {
  const showingDark =
    root.dataset.theme === 'dark' || (!root.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
  const next = showingDark ? 'light' : 'dark';
  root.dataset.theme = next;
  try {
    localStorage.setItem('tk-theme', next);
  } catch {
    // ignore
  }
});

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

// Account button: "Sign in", or the reader's initial linking to /account.
function renderAccount(user: User | null) {
  const slot = document.querySelector<HTMLElement>('[data-account]');
  if (!slot || !user) return;
  const name = user.name ?? user.email ?? 'Your account';
  const a = document.createElement('a');
  a.href = '/account';
  a.className = 'avatar';
  a.title = name;
  a.setAttribute('aria-label', `Account: ${name}`);
  if (user.avatarUrl && /^https:\/\//.test(user.avatarUrl)) {
    const img = document.createElement('img');
    img.src = user.avatarUrl;
    img.alt = '';
    img.width = 32;
    img.height = 32;
    img.referrerPolicy = 'no-referrer';
    a.append(img);
  } else {
    const initial = document.createElement('span');
    initial.className = 'avatar-initial';
    initial.textContent = name.trim().charAt(0).toUpperCase() || '·';
    a.append(initial);
  }
  slot.replaceChildren(a);
}

document.querySelectorAll<HTMLElement>('[data-sign-in]').forEach((el) =>
  el.addEventListener('click', (e) => {
    e.preventDefault();
    signIn();
  }),
);
void currentUser().then(renderAccount);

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
