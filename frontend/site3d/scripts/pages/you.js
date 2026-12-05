// You (/me): the account, what is kept on this device, shortcuts. Always open. Since 2026-12-05 (SITE-REVIEW.md) it has no
// theme picker (the theme button in the sidebar and the top bar cycles Dark, Light and System) and no progress tiles (the
// sidebar and Home show progress); clearing progress stays here, behind a confirm.
import { listArticles } from '../articles.js';
import { accountState, onAccount, signOut, signOutAll, startAccount } from '../account.js';
import { signInCard, wireSignInCard } from '../signin.js';
import { gateNow } from '../gating.js';
import { store } from '../store.js';
import { footer } from './landing.js';

const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const KEYS = [['⌘ K or Ctrl K', 'Search'], ['[', 'Fold the sidebar'], ['Esc', 'Close a sheet or a dialog'], ['← →', 'Step through a replay or a watched request'], ['Space', 'Play or pause a replay']];
/** the keys this page clears (reading progress, solved marks, scores and submissions); designs and answers stay */
const CLEAR = ['tk-r3d-progress', 'tk-progress-v1', 'tk-subs-v1', 'tk-hints-v1'];

export function mount(view) {
  startAccount(); let alive = true, offWire = null; const offs = [];
  const draw = () => {
    if (!alive) return;
    offWire?.(); offWire = null;
    const a = accountState(), u = a.user, open = gateNow('personal') === 'open'; /* signed in, or sign-in not required: the same rule as Home */
    view.innerHTML = `<section class="page narrow you">
      <nav class="crumbs mono" aria-label="Breadcrumb"><a href="/home">Home</a><span>/</span><span>You</span></nav>
      <h1 class="headline"><span class="thin">You</span><span class="heavy accent">Your account</span></h1><p class="lead">${open ? 'Your account, and what this device keeps.' : 'Sign in to see your account and your progress.'}</p>
      ${u ? `      <div class="you-card glass" data-private><i class="avatar" aria-hidden="true">${u.picture ? `<img src="${esc(u.picture)}" alt="" referrerpolicy="no-referrer"/>` : esc((u.name || '?')[0])}</i>
        <div><b>${esc(u.name || 'Signed in')}</b><small class="muted">${esc(u.email || '')} · signed in with Google</small></div>
        <div class="you-acts"><button type="button" class="btn light sm" data-out>Sign out</button><button type="button" class="btn light sm" data-outall>Sign out everywhere</button></div></div>` : a.ready && a.enabled ? signInCard('dashboard') : ''}
      ${open ? `      <div class="you-card glass block"><h2>Your progress</h2><p class="muted">Kept on this device${u ? ', and in your account' : ''}. Home and the sidebar show it.</p>
        <button type="button" class="btn light sm" data-clear>Clear progress on this device</button></div>` : ''}
      ${open ? `<div class="you-card glass block you-keys"><h2>Keyboard shortcuts</h2><dl>${KEYS.map(([k, d]) => `<div><dt class="mono">${esc(k)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl></div>` : ''}
      <p class="muted you-legal"><a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></p></section>${footer()}`;
    if (!u && a.ready && a.enabled) offWire = wireSignInCard(view);
    view.querySelector('[data-out]')?.addEventListener('click', () => signOut());
    view.querySelector('[data-outall]')?.addEventListener('click', () => { if (confirm('Sign out on every device signed in to this account?')) signOutAll(); });
    view.querySelector('[data-clear]')?.addEventListener('click', () => {
      if (!confirm('Clear your reading progress, solved marks, scores and submissions on this device? Your designs and answers stay.')) return;
      store.reset(); for (const k of CLEAR) { try { localStorage.removeItem(k); } catch { /* blocked */ } } dispatchEvent(new Event('tk-progress')); draw();
    });
  };
  document.title = 'You · Tech Katta';
  listArticles().catch(() => {}).then(draw); draw(); offs.push(onAccount(draw));
  const onGate = () => draw(); document.addEventListener('tk-gate', onGate); offs.push(() => document.removeEventListener('tk-gate', onGate));
  return () => { alive = false; offs.forEach((f) => f()); offWire?.(); };
}
