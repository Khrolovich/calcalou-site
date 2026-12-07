import { el } from './ui.js';
import { watchUser, signIn, loadReviews, loadOwnReview, saveReview, deleteOwnReview } from './firebase.js';

const MAX_TEXT = 500;
let user = null;
let userKnown = null;
const userReady = new Promise((resolve) => { userKnown = resolve; });
watchUser((u) => { user = u && !u.isAnonymous ? u : null; userKnown(); });

/** Maps the callable's refusals (functions/src/specialists/reviews.ts) to what the person can do about them. */
function errorKey(err) {
  const code = String(err?.code || '').replace(/^functions\//, '');
  if (code === 'failed-precondition') return 'rateNotAppUser';
  if (code === 'permission-denied' && err?.message === 'moderated') return 'rateModerated';
  if (code === 'permission-denied' && err?.message === 'own-listing') return 'rateOwn';
  return 'rateError';
}

function dateText(ms, locale) {
  return ms ? new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(ms) : '';
}

function reviewItem(r, t, locale) {
  return el('li', { class: 'review' },
    el('p', { class: 'meta' },
      el('span', { class: 'stars', role: 'img', 'aria-label': t('rateStars', r.rating), text: '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating) }),
      ' · ' + t('reviewer') + (r.createdAt ? ' · ' + dateText(r.createdAt, locale) : '')),
    r.text ? el('p', { text: r.text }) : null);
}

function starPicker(t, value, onPick) {
  const group = el('fieldset', { class: 'star-picker' }, el('legend', { text: t('rateTitle') }));
  const labels = [];
  const paint = (v) => labels.forEach((l, i) => l.classList.toggle('on', i < v));
  for (let n = 1; n <= 5; n++) {
    const input = el('input', { type: 'radio', name: 'rating', value: String(n), class: 'visually-hidden', id: 'rate-' + n });
    if (n === value) input.checked = true;
    input.addEventListener('change', () => { paint(n); onPick(n); });
    const label = el('label', { for: 'rate-' + n, title: t('rateStars', n) },
      el('span', { 'aria-hidden': 'true', text: '★' }), el('span', { class: 'visually-hidden', text: t('rateStars', n) }));
    labels.push(label);
    group.append(input, label);
  }
  paint(value);
  return group;
}

async function rateForm(s, t, status) {
  await userReady;
  const box = el('div', { class: 'rate' });
  if (!user) {
    const buttons = ['google', 'apple'].map((p) => {
      const b = el('button', { type: 'button', class: p === 'google' ? 'btn' : 'btn light', text: t(p === 'google' ? 'signInGoogle' : 'signInApple') });
      b.addEventListener('click', async () => {
        try {
          const result = await signIn(p);
          user = result.user;
          box.replaceWith(await rateForm(s, t, status));
        } catch (err) {
          if (err?.code !== 'auth/popup-closed-by-user') { console.error(err); status.textContent = t('signInError'); }
        }
      });
      return b;
    });
    box.append(el('h3', { text: t('rateTitle') }), el('p', { class: 'meta', text: t('rateNote') }), el('div', { class: 'row' }, ...buttons));
    return box;
  }
  if (user.uid === s.id) {
    box.append(el('p', { class: 'meta', text: t('rateOwn') }));
    return box;
  }
  let existing = null;
  try { existing = await loadOwnReview(s.id, user.uid); } catch (err) { console.error(err); }
  let rating = existing?.rating || 0;
  const text = el('textarea', { id: 'rate-text', maxlength: String(MAX_TEXT) });
  text.value = existing?.text || '';
  const save = el('button', { type: 'submit', class: 'btn', text: t('rateSave') });
  const remove = el('button', { type: 'button', class: 'btn light', text: t('rateDelete') });
  remove.hidden = !existing;
  const form = el('form', {}, starPicker(t, rating, (n) => { rating = n; }),
    el('label', { for: 'rate-text', text: t('rateText') }), text,
    el('div', { class: 'row' }, save, remove));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (rating < 1) { status.textContent = t('rateNeedStars'); return; }
    save.disabled = true;
    try {
      await saveReview(s.id, { rating, text: text.value.trim().slice(0, MAX_TEXT) });
      existing = { rating };
      remove.hidden = false;
      status.textContent = t('rateSaved');
    } catch (err) {
      console.error(err);
      status.textContent = t(errorKey(err));
    } finally { save.disabled = false; }
  });
  remove.addEventListener('click', async () => {
    remove.disabled = true;
    try {
      await deleteOwnReview(s.id);
      status.textContent = t('rateDeleted');
      remove.hidden = true;
      existing = null;
    } catch (err) {
      console.error(err);
      status.textContent = t(errorKey(err));
    } finally { remove.disabled = false; }
  });
  box.append(form);
  return box;
}

/** A native dialog with the listing's visible reviews and the signed-in user's own rating. */
export async function openReviews(s, t, locale, opener) {
  const status = el('p', { class: 'meta', role: 'status' });
  const list = el('ul', { class: 'reviews' });
  const close = el('button', { type: 'button', class: 'btn light', text: t('close') });
  const dialog = el('dialog', { class: 'panel reviews-dialog', 'aria-labelledby': 'reviews-title' },
    el('h2', { id: 'reviews-title', text: t('reviewsTitle', s.name) }), list, status, close);
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { dialog.remove(); opener?.focus(); });
  document.body.append(dialog);
  dialog.showModal();
  try {
    const rows = await loadReviews(s.id);
    list.replaceChildren(...(rows.length ? rows.map((r) => reviewItem(r, t, locale)) : [el('li', { class: 'meta', text: t('reviewsEmpty') })]));
  } catch (err) {
    console.error(err);
    list.replaceChildren(el('li', { class: 'meta', text: t('loadError') }));
  }
  status.before(await rateForm(s, t, status));
}
