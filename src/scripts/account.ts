// Account page: who is signed in, sign out, and delete the account (after typing "delete").
import { API, currentUser, forgetUser, signOut } from './client';

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel);
const signedIn = $('[data-signed-in]');
const signedOut = $('[data-signed-out]');
const loading = $('[data-loading]');

void currentUser().then((user) => {
  if (loading) loading.hidden = true;
  if (!user) {
    if (signedOut) signedOut.hidden = false;
    return;
  }
  if (signedIn) signedIn.hidden = false;
  const name = $('[data-name]');
  const email = $('[data-email]');
  if (name) name.textContent = user.name ?? 'Signed in';
  if (email) email.textContent = user.email ?? '';
});

$('[data-sign-out]')?.addEventListener('click', async () => {
  await signOut();
  location.assign('/');
});

const dialog = $<HTMLDialogElement>('[data-delete-dialog]');
const input = $<HTMLInputElement>('[data-delete-input]');
const confirmBtn = $<HTMLButtonElement>('[data-delete-confirm]');
const error = $('[data-delete-error]');

$('[data-delete-open]')?.addEventListener('click', () => {
  if (input) input.value = '';
  if (confirmBtn) confirmBtn.disabled = true;
  if (error) error.textContent = '';
  dialog?.showModal();
});

input?.addEventListener('input', () => {
  if (confirmBtn) confirmBtn.disabled = input.value.trim().toLowerCase() !== 'delete';
});

confirmBtn?.addEventListener('click', async () => {
  confirmBtn.disabled = true;
  const res = await fetch(`${API}/v1/me`, { method: 'DELETE', credentials: 'include' }).catch(() => null);
  if (res && (res.status === 204 || res.status === 401)) {
    // 401: the account or session was already gone. Either way the reader is signed out now.
    forgetUser();
    location.assign('/');
    return;
  }
  if (error) error.textContent = 'That did not work. Please try again.';
  confirmBtn.disabled = false;
});
