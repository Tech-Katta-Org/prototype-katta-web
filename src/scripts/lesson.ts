// Lesson page: copy buttons, "on this page" highlighting, progress, feedback.
import { API, currentUser, getProgress, rememberLastLesson, setProgress, type ProgressStatus } from './client';

const article = document.querySelector<HTMLElement>('[data-article]');
const course = article?.dataset.course ?? '';
const lesson = article?.dataset.lesson ?? '';

if (article && course && lesson) {
  rememberLastLesson({ course, lesson, title: article.dataset.title ?? '' });
}

// Copy buttons on code blocks.
document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const code = btn.closest('[data-code]')?.querySelector('pre')?.innerText ?? '';
    try {
      await navigator.clipboard.writeText(code.replace(/\n$/, ''));
      btn.textContent = 'Copied';
    } catch {
      btn.textContent = 'Press Ctrl+C';
    }
    setTimeout(() => (btn.textContent = 'Copy'), 1600);
  });
});

// Highlight the section being read in the "on this page" list (wide screens).
const tocLinks = new Map(
  [...document.querySelectorAll<HTMLAnchorElement>('[data-toc-link]')].map((a) => [a.dataset.tocLink ?? '', a]),
);
if (tocLinks.size > 0 && 'IntersectionObserver' in window) {
  let active: HTMLAnchorElement | undefined;
  const observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const link = tocLinks.get(e.target.id);
        if (link && link !== active) {
          active?.classList.remove('active');
          link.classList.add('active');
          active = link;
        }
      }
    },
    { rootMargin: '0px 0px -70% 0px' },
  );
  tocLinks.forEach((_, id) => {
    const h = document.getElementById(id);
    if (h) observer.observe(h);
  });
}

// Progress: signed-in readers get "started" when they open a lesson and can mark it done.
const doneBtn = document.querySelector<HTMLButtonElement>('[data-mark-done]');
const saveCard = document.querySelector<HTMLElement>('[data-save-card]');
const doneBadge = document.querySelector<HTMLElement>('[data-done-badge]');

function showStatus(status: ProgressStatus | undefined) {
  const done = status === 'completed';
  if (doneBtn) {
    // The label says what a click does, so no aria-pressed (that would contradict a changing label).
    doneBtn.textContent = done ? 'Done ✓ · Undo' : 'Mark as done';
    doneBtn.classList.toggle('btn-primary', !done);
  }
  if (doneBadge) doneBadge.hidden = !done;
}

function markNav(progress: Map<string, ProgressStatus>) {
  document.querySelectorAll<HTMLAnchorElement>('[data-lesson-link]').forEach((a) => {
    a.classList.toggle('is-done', progress.get(a.dataset.lessonLink ?? '') === 'completed');
  });
}

// Both start hidden in the HTML, so nothing flashes. Signed out, the button is there and the "Save your progress" card
// sits right under it (the only sign-in prompt on a lesson page); a click on the button takes the reader to that card.
void (async () => {
  if (!doneBtn || !course || !lesson) return;
  const user = await currentUser();
  if (!user) {
    if (saveCard) saveCard.hidden = false;
    doneBtn.addEventListener('click', () => {
      const signIn = saveCard?.querySelector<HTMLElement>('[data-sign-in]');
      saveCard?.scrollIntoView({ block: 'nearest' });
      signIn?.focus();
    });
    doneBtn.hidden = false;
    return;
  }
  let status: ProgressStatus | undefined;
  try {
    const progress = await getProgress(course);
    status = progress.get(lesson);
    markNav(progress);
  } catch {
    return;
  }
  // "started" is recorded in the background; a click waits for it, so the two writes never race.
  let pending: Promise<unknown> = Promise.resolve();
  if (!status) {
    pending = setProgress(course, lesson, 'started').then((ok) => {
      if (ok && !status) status = 'started';
    });
  }

  doneBtn.addEventListener('click', async () => {
    doneBtn.disabled = true;
    await pending;
    const next: ProgressStatus = status === 'completed' ? 'started' : 'completed';
    if (await setProgress(course, lesson, next)) {
      status = next;
      showStatus(status);
      document
        .querySelector<HTMLAnchorElement>(`[data-lesson-link="${CSS.escape(lesson)}"]`)
        ?.classList.toggle('is-done', next === 'completed');
    }
    doneBtn.disabled = false;
  });
  showStatus(status);
  doneBtn.hidden = false;
})();

// Feedback: "helpful" is sent at once; "unclear" and "mistake" ask for an optional note first.
const form = document.querySelector<HTMLFormElement>('[data-feedback]');
if (form && course && lesson) {
  const more = form.querySelector<HTMLElement>('[data-feedback-more]');
  const status = form.querySelector<HTMLElement>('[data-feedback-status]');
  const buttons = [...form.querySelectorAll<HTMLButtonElement>('[data-kind]')];
  let kind = '';

  const send = async (k: string) => {
    const data = new FormData(form);
    const message = String(data.get('message') ?? '').trim();
    const body: Record<string, string> = { courseSlug: course, lessonSlug: lesson, kind: k };
    if (message) body.message = message.slice(0, 1000);
    const website = String(data.get('website') ?? '');
    if (website) body.website = website;
    if (status) status.textContent = 'Sending…';
    const res = await fetch(`${API}/v1/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).catch(() => null);
    if (!status) return;
    if (res && res.status === 202) {
      status.textContent = k === 'helpful' ? 'Thank you!' : 'Thank you. We will look at it.';
      buttons.forEach((b) => (b.disabled = true));
      if (more) more.hidden = true;
    } else if (res && res.status === 429) {
      status.textContent = 'Too many messages just now. Please try again in a minute.';
    } else {
      status.textContent = 'That did not send. Please try again.';
    }
  };

  buttons.forEach((btn) =>
    btn.addEventListener('click', () => {
      kind = btn.dataset.kind ?? '';
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      if (kind === 'helpful') {
        void send(kind);
      } else if (more) {
        more.hidden = false;
        more.querySelector('textarea')?.focus();
      }
    }),
  );
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (kind) void send(kind);
  });
}
