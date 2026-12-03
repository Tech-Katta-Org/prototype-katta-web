// The search palette: Ctrl/Cmd K (or "/") opens it anywhere; arrows move, Enter opens a lesson.
import { countText, resultItem, searchLessons } from './results';

const dialog = document.querySelector<HTMLDialogElement>('[data-palette]');
const input = document.querySelector<HTMLInputElement>('[data-palette-input]');
const list = document.querySelector<HTMLOListElement>('[data-palette-results]');
const status = document.querySelector<HTMLElement>('[data-palette-status]');

if (dialog && input && list && status && typeof dialog.showModal === 'function') {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let inflight: AbortController | undefined;
  let active = -1;

  const links = () => [...list.querySelectorAll<HTMLAnchorElement>('a')];
  const select = (i: number) => {
    const all = links();
    if (all.length === 0) return;
    active = (i + all.length) % all.length;
    all.forEach((a, n) => a.setAttribute('aria-selected', String(n === active)));
    input.setAttribute('aria-activedescendant', all[active].id);
    all[active].scrollIntoView({ block: 'nearest' });
  };

  const clear = () => {
    active = -1;
    input.removeAttribute('aria-activedescendant');
    input.setAttribute('aria-expanded', 'false');
  };

  const run = async (q: string) => {
    inflight?.abort();
    clear();
    if (q.length < 2) {
      list.replaceChildren();
      status.textContent = '';
      return;
    }
    const controller = new AbortController();
    inflight = controller;
    status.textContent = 'Searching…';
    const results = await searchLessons(q, controller.signal).catch(() => null);
    if (controller !== inflight || controller.signal.aborted) return; // a newer query took over
    if (!results) {
      status.textContent = 'Search is not working right now';
      list.replaceChildren();
      return;
    }
    status.textContent = countText(q, results.length);
    list.replaceChildren(
      ...results.map((r, i) => {
        const li = resultItem(r);
        li.setAttribute('role', 'none');
        const a = li.querySelector('a');
        if (a) {
          a.id = `palette-r${i}`;
          a.setAttribute('role', 'option');
          a.tabIndex = -1;
        }
        return li;
      }),
    );
    input.setAttribute('aria-expanded', String(results.length > 0));
    if (results.length) select(0);
  };

  const open = () => {
    if (dialog.open) return;
    dialog.showModal();
    input.select();
  };

  document.querySelectorAll<HTMLAnchorElement>('[data-palette-open]').forEach((a) =>
    a.addEventListener('click', (e) => {
      e.preventDefault();
      open();
    }),
  );
  document.addEventListener('keydown', (e) => {
    const typing = e.target instanceof HTMLElement && e.target.closest('input, textarea, [contenteditable]');
    if ((e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
      e.preventDefault();
      open();
    }
  });
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => void run(input.value.trim()), 180);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      select(active + (e.key === 'ArrowDown' ? 1 : -1));
    } else if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      const target = links()[active];
      if (target) location.assign(target.href);
      else if (input.value.trim().length >= 2) location.assign(`/search?q=${encodeURIComponent(input.value.trim())}`);
    }
  });
  // A click on the backdrop (outside the box) closes it.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
}
