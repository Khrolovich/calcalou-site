import { createI18n, loadCities, cityCombo, el } from './ui.js';
import { watchUser, signIn, signOutUser, loadOwnProfile, saveOwnProfile, setOwnHidden } from './firebase.js';

const C = window.CalcalouSpecialists;
const $ = (sel) => document.querySelector(sel);
const form = $('[data-form]');
const F = (name) => form.elements.namedItem(name);
const ERROR_FIELDS = ['name', 'category', 'mode', 'city', 'workplace', 'languages', 'specialties', 'bio', 'contact', 'priceFrom', 'qualification', 'terms'];
const params = new URLSearchParams(location.search);
const MARKET = C.marketOf(params.get('market'));
// The US front door is for personal trainers only (nutritionists come later).
const AUDIENCE = MARKET === 'us' ? 'trainer' : C.CATEGORIES.includes(params.get('as')) ? params.get('as') : null;
// Outside Poland there are no app codes and no client quota: the page is free and stays listed.
const QUOTA = MARKET === 'pl';
const LIST_PAGE = MARKET === 'us' ? '/trainers/' : AUDIENCE === 'trainer' ? '/specialists/trainers/'
  : AUDIENCE === 'dietitian' ? '/specialists/nutritionists/' : '/specialists/';

let user = null;
let profile = null;
let loadFailed = false;
let city = null;
let combo = null;
let lastErrors = {};
const i18n = createI18n(() => renderAll(), AUDIENCE, MARKET);
const t = i18n.t;

function languageName(code) {
  try { return new Intl.DisplayNames([i18n.locale], { type: 'language' }).of(code); } catch { return code; }
}

function renderOptions() {
  const box = (name, values, label) => values.map((v) => el('label', { class: 'check' },
    el('input', { type: 'checkbox', name, value: v, 'aria-describedby': 'e-' + name }), el('span', { text: label(v) })));
  const keep = (name) => [...form.querySelectorAll(`[name="${name}"]:checked`)].map((i) => i.value);
  const langs = keep('languages');
  const specs = keep('specialties');
  $('[data-languages]').replaceChildren(...box('languages', C.LANGUAGES, languageName));
  $('[data-specialties]').replaceChildren(...box('specialties', C.SPECIALTIES, (v) => t('sp_' + v)));
  form.querySelectorAll('[name="languages"]').forEach((i) => { i.checked = langs.includes(i.value); });
  form.querySelectorAll('[name="specialties"]').forEach((i) => { i.checked = specs.includes(i.value); });
}

function values() {
  const fd = new FormData(form);
  return {
    name: fd.get('name'), category: fd.get('category'), mode: fd.get('mode'), workplace: fd.get('workplace'),
    languages: fd.getAll('languages'), specialties: fd.getAll('specialties'), bio: fd.get('bio'),
    contactType: fd.get('contactType'), contactValue: fd.get('contactValue'), priceFrom: fd.get('priceFrom'),
    qualification: fd.get('qualification')
  };
}

function showErrors(errors, focus) {
  lastErrors = errors;
  ERROR_FIELDS.forEach((f) => {
    const p = $('#e-' + f);
    p.hidden = !errors[f];
    p.textContent = errors[f] ? t('err_' + errors[f]) : '';
  });
  const first = ERROR_FIELDS.find((f) => errors[f]);
  if (focus && first) form.querySelector(`input[aria-describedby~="e-${first}"], textarea[aria-describedby~="e-${first}"], select[aria-describedby~="e-${first}"]`)?.focus();
}

function resetForm() {
  form.reset();
  delete form.dataset.editing;
  city = null;
  $('[data-save-status]').textContent = '';
  showErrors({}, false);
}

function fillForm(p) {
  resetForm();
  F('name').value = p.name || '';
  form.querySelectorAll('[name="category"]').forEach((i) => { i.checked = i.value === p.category; });
  form.querySelectorAll('[name="mode"]').forEach((i) => { i.checked = i.value === p.mode; });
  city = p.cityId ? { id: p.cityId, name: p.cityName, lat: p.lat, lng: p.lng } : null;
  $('#f-city').value = p.cityName || '';
  if (city) combo?.markPicked();
  F('workplace').value = p.workplace || '';
  form.querySelectorAll('[name="languages"]').forEach((i) => { i.checked = (p.languages || []).includes(i.value); });
  form.querySelectorAll('[name="specialties"]').forEach((i) => { i.checked = (p.specialties || []).includes(i.value); });
  F('bio').value = p.bio || '';
  F('contactType').value = p.contact?.type || 'website';
  F('contactValue').value = p.contact?.value || '';
  F('priceFrom').value = p.priceFrom ?? '';
  F('qualification').value = p.qualification || '';
  F('terms').checked = p.termsVersion === C.TERMS_VERSION;
}

function renderPlace() {
  $('[data-place]').hidden = form.querySelector('[name="mode"]:checked')?.value === 'online';
}

function renderBioCount() {
  $('[data-bio-count]').textContent = `${F('bio').value.trim().length} / ${C.LIMITS.bio[1]}`;
}

function renderDashboard() {
  const status = profile.status || 'pending';
  $('[data-status]').textContent = profile.hidden ? t('status_hidden') : t('status_' + status);
  const showStats = status !== 'pending' && status !== 'rejected';
  $('[data-clients]').hidden = !showStats;
  if (showStats) {
    const missing = C.clientsToList(profile);
    $('[data-clients]').textContent = t('clientsCount', profile.clients || 0) + (QUOTA && missing > 0 ? ' ' + t('needMore', missing) : '');
  }
  $('[data-code-box]').hidden = !QUOTA || !profile.code;
  $('[data-code-later]').hidden = !QUOTA || !!profile.code;
  $('[data-badge]').hidden = QUOTA || profile.hidden || !C.PUBLIC_STATUSES.includes(status);
  $('[data-badge]').href = '/trainers/badge/?id=' + encodeURIComponent(profile.id);
  $('[data-code]').textContent = profile.code || '';
  $('[data-view-profile]').hidden = profile.hidden || !C.PUBLIC_STATUSES.includes(status);
  $('[data-view-profile]').href = LIST_PAGE + '#s-' + encodeURIComponent(profile.id);
  $('[data-toggle-hidden]').textContent = t(profile.hidden ? 'showProfile' : 'hideProfile');
}

function currentView() {
  if (!user) return 'signedOut';
  if (loadFailed) return 'loadError';
  return profile && !form.dataset.editing ? 'dashboard' : 'form';
}

function renderAll() {
  renderOptions();
  if (Object.keys(lastErrors).length) showErrors(lastErrors, false);
  const view = currentView();
  $('[data-signed-out]').hidden = view !== 'signedOut';
  $('[data-load-error]').hidden = view !== 'loadError';
  $('[data-dashboard]').hidden = view !== 'dashboard';
  form.hidden = view !== 'form';
  $('[data-sign-out]').hidden = !user;
  if (view === 'dashboard') renderDashboard();
  renderPlace();
  renderBioCount();
}

async function loadProfileFor(u) {
  loadFailed = false;
  try {
    const loaded = await loadOwnProfile(u.uid);
    if (user !== u) return;
    profile = loaded;
    if (!profile) {
      if (u.displayName) F('name').value = u.displayName;
      if (AUDIENCE) form.querySelectorAll('[name="category"]').forEach((i) => { i.checked = i.value === AUDIENCE; });
    }
  } catch (err) {
    if (user !== u) return;
    console.error(err);
    loadFailed = true;
  }
  renderAll();
}

async function onSubmit(e) {
  e.preventDefault();
  const draft = C.profileFromForm(values(), city, F('terms').checked, MARKET);
  const errors = C.validateProfile(draft);
  showErrors(errors, true);
  if (Object.keys(errors).length) return;
  const u = user;
  const button = $('[data-save]');
  const status = $('[data-save-status]');
  button.disabled = true;
  status.textContent = t('saving');
  try {
    await saveOwnProfile(u.uid, draft, profile);
    const saved = await loadOwnProfile(u.uid);
    if (user !== u) return;
    profile = saved;
    delete form.dataset.editing;
    status.textContent = t('saved');
    renderAll();
  } catch (err) {
    console.error(err);
    if (user === u) status.textContent = t('saveError');
  } finally {
    button.disabled = false;
  }
}

function attachCities() {
  $('[data-city-error]').hidden = true;
  loadCities(MARKET)
    .then((cities) => { combo = cityCombo($('#f-city'), $('#f-city-list'), cities, (c) => { city = c; }); })
    .catch((err) => { console.error(err); $('[data-city-error]').hidden = false; });
}

function bind() {
  document.querySelectorAll('[data-sign-in]').forEach((b) => b.addEventListener('click', async () => {
    $('[data-sign-in-error]').hidden = true;
    try { await signIn(b.dataset.signIn); } catch (err) {
      if (err?.code !== 'auth/popup-closed-by-user') { console.error(err); $('[data-sign-in-error]').hidden = false; }
    }
  }));
  $('[data-sign-out]').addEventListener('click', () => signOutUser());
  $('[data-edit]').addEventListener('click', () => { fillForm(profile); form.dataset.editing = '1'; renderAll(); F('name').focus(); });
  $('[data-toggle-hidden]').addEventListener('click', async (e) => {
    const u = user;
    e.currentTarget.disabled = true;
    try {
      await setOwnHidden(u.uid, !profile.hidden);
      const fresh = await loadOwnProfile(u.uid);
      if (user === u) { profile = fresh; renderAll(); }
    } catch (err) { console.error(err); } finally { e.currentTarget.disabled = false; }
  });
  $('[data-retry-profile]').addEventListener('click', () => { if (user) loadProfileFor(user); });
  $('[data-retry-cities]').addEventListener('click', attachCities);
  form.addEventListener('change', (e) => { if (e.target.name === 'mode') renderPlace(); });
  F('bio').addEventListener('input', renderBioCount);
  form.addEventListener('submit', onSubmit);
  attachCities();
  watchUser((u) => {
    user = u && !u.isAnonymous ? u : null;
    profile = null;
    resetForm();
    renderAll();
    if (user) loadProfileFor(user);
  });
}

if (AUDIENCE || MARKET !== 'pl') $('.brand').href = LIST_PAGE;
if (MARKET === 'us') form.querySelector('[name="category"][value="dietitian"]').closest('label').hidden = true;
bind();
renderAll();
