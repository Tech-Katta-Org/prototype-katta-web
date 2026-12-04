// The home page's "how a lesson works" band: four tabs, a traffic slider that redraws the queue model, and a
// decision whose answer is revealed on a click. Without JavaScript the first tab shows and the rest stay hidden.
import { BAR_LOADS, barHeight, CAPACITY, formatStats, HOT } from '../lib/queue';

const STEPS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

const root = document.querySelector<HTMLElement>('[data-how]');
if (root) {
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[data-how-tab]')];
  const select = (next: HTMLButtonElement, focus: boolean) => {
    for (const tab of tabs) {
      const on = tab === next;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(tab.getAttribute('aria-controls') ?? '');
      if (panel) panel.hidden = !on;
    }
    if (focus) next.focus();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab, false));
    tab.addEventListener('keydown', (e) => {
      const step = STEPS[e.key];
      if (step) {
        e.preventDefault();
        select(tabs[(i + step + tabs.length) % tabs.length], true);
      } else if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        select(tabs[e.key === 'Home' ? 0 : tabs.length - 1], true);
      }
    });
  });

  const input = root.querySelector<HTMLInputElement>('[data-model-input]');
  const bars = [...root.querySelectorAll<HTMLElement>('[data-bar]')];
  const field = (name: string) => root.querySelector<HTMLElement>(`[data-model-${name}]`);
  const [lam, util, queue, wait] = ['lam', 'util', 'queue', 'wait'].map(field);
  const draw = () => {
    if (!input) return;
    const load = Number(input.value);
    const stats = formatStats(load);
    if (lam) lam.textContent = `${load} req/s`;
    if (util) util.textContent = stats.util;
    if (queue) queue.textContent = stats.queue;
    if (wait) wait.textContent = stats.wait;
    bars.forEach((bar, i) => {
      const at = BAR_LOADS[i];
      bar.style.height = `${barHeight(at)}%`;
      bar.classList.toggle('on', at <= load && at / CAPACITY < HOT);
      bar.classList.toggle('hot', at <= load && at / CAPACITY >= HOT);
    });
  };
  input?.addEventListener('input', draw);
  // A browser can restore the slider's value on reload: draw what it shows now, not the built-in start.
  draw();

  const why = root.querySelector<HTMLElement>('[data-choice-why]');
  root.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach((choice) =>
    choice.addEventListener('click', () => {
      const right = choice.dataset.choice === 'right';
      choice.classList.add(right ? 'is-right' : 'is-wrong');
      if (right && why) why.hidden = false;
    }),
  );
}
