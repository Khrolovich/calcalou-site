import { createI18n, loadCities, cityCombo, contactHref, initials, el } from './ui.js';

const C = window.CalcalouSpecialists;
const $ = (sel) => document.querySelector(sel);
const DEMO = new URLSearchParams(location.search).get('demo') === '1';
const POLAND = { center: [19.4, 52.1], zoom: 5.4 };
const AUDIENCE = C.CATEGORIES.includes(document.body.dataset.audience) ? document.body.dataset.audience : null;

const state = { place: null, category: AUDIENCE || '', specialty: '', language: '', onlineOnly: false, checked: false, sort: 'preferred', view: new URLSearchParams(location.search).get('view') === 'map' ? 'map' : 'list' };
let specialists = [];
let mapReady = null;
let markers = [];
const i18n = createI18n(render, AUDIENCE);
const t = i18n.t;

function fillSelect(select, values, label) {
  const keep = select.value;
  select.replaceChildren(el('option', { value: '', text: t('any') }), ...values.map((v) => el('option', { value: v, text: label(v) })));
  select.value = keep;
}

function languageName(code) {
  try { return new Intl.DisplayNames([i18n.locale], { type: 'language' }).of(code); } catch { return code; }
}

function visible() {
  return C.sortSpecialists(C.filterSpecialists(specialists, state), state.sort, state, Date.now());
}

function card(s) {
  const km = C.distanceTo(s, state);
  const where = [s.mode === 'online' ? t('onlineBadge') : s.cityName, s.workplace, km != null ? t('km', km) : null].filter(Boolean).join(' · ');
  const href = contactHref(s.contact);
  const badges = [
    s.status === 'partner' && el('li', { class: 'badge partner', text: t('partnerBadge') }),
    s.status === 'new' && el('li', { class: 'badge new', text: t('newBadge') }),
    s.checked && el('li', { class: 'badge checked', text: t('checkedBadge') }),
    C.offersOnline(s) && s.mode !== 'online' && el('li', { class: 'badge', text: t('onlineBadge') })
  ].filter(Boolean);
  const reviews = s.reviewCount > 0 ? `★ ${s.reviewAvg.toFixed(1)} · ${t('reviews', s.reviewCount)}` : t('noReviews');
  return el('li', { class: 'card', id: 's-' + s.id },
    el('div', { class: 'head' },
      el('div', { class: 'avatar', 'aria-hidden': 'true', text: initials(s.name) }),
      el('div', {},
        el('h2', { text: s.name }),
        el('p', { class: 'meta', text: t(s.category) + (where ? ' · ' + where : '') }))),
    badges.length ? el('ul', { class: 'badges' }, ...badges) : null,
    el('ul', { class: 'chips' }, ...(s.specialties || []).map((sp) => el('li', { class: 'chip', text: t('sp_' + sp) }))),
    el('p', { class: 'bio', text: s.bio }),
    el('p', { class: 'meta', text: [reviews, s.priceFrom != null ? t('priceFrom', s.priceFrom) : null].filter(Boolean).join(' · ') }),
    el('div', { class: 'foot' },
      el('span', { class: 'meta', text: (s.languages || []).map(languageName).join(', ') }),
      href ? el('a', { class: 'btn', href, target: '_blank', rel: 'nofollow noopener', text: t('contact'),
        'aria-label': `${t('contact')}: ${s.name}` }) : null));
}

function jitter(s) {
  const h = C.dailyTieBreak(s.id, 0);
  return [s.lng + ((h & 0xffff) / 0xffff - 0.5) * 0.03, s.lat + ((h >>> 16) / 0xffff - 0.5) * 0.02];
}

function initMap() {
  mapReady ??= import('/assets/vendor/maplibre-gl-6.21.0/maplibre-gl.mjs').then((lib) => {
    const map = new lib.Map({ container: 'map', style: 'https://tiles.openfreemap.org/styles/liberty', center: POLAND.center, zoom: POLAND.zoom, cooperativeGestures: true });
    map.addControl(new lib.NavigationControl({ showCompass: false }));
    return { lib, map };
  }).catch((e) => { mapReady = null; throw e; });
  return mapReady;
}

function located(rows) {
  return rows.filter((s) => s.mode !== 'online' && typeof s.lat === 'number');
}

async function renderMap() {
  const { lib, map } = await initMap();
  const rows = located(visible());
  markers.forEach((m) => m.remove());
  markers = rows.map((s) => {
    const pin = el('button', { type: 'button', class: 'avatar', 'aria-label': s.name, text: initials(s.name),
      style: 'width:40px;height:40px;border:2px solid #1C1917;cursor:pointer;font:inherit;font-weight:800' });
    const href = contactHref(s.contact);
    const popup = new lib.Popup({ offset: 24 }).setDOMContent(el('div', {},
      el('strong', { text: s.name }), el('br'), el('span', { text: t(s.category) }), el('br'),
      href ? el('a', { href, target: '_blank', rel: 'nofollow noopener', text: t('contact') }) : null));
    return new lib.Marker({ element: pin }).setLngLat(jitter(s)).setPopup(popup).addTo(map);
  });
  if (state.place) map.jumpTo({ center: [state.place.lng, state.place.lat], zoom: 11 });
  map.resize();
}

function render() {
  fillSelect($('#specialty'), C.SPECIALTIES, (v) => t('sp_' + v));
  fillSelect($('#language'), C.LANGUAGES, languageName);
  const nearest = $('#sort option[value="nearest"]');
  nearest.disabled = !state.place;
  if (!state.place && state.sort === 'nearest') { state.sort = 'preferred'; $('#sort').value = 'preferred'; }
  const rows = visible();
  const onMap = located(rows).length;
  $('[data-count]').textContent = state.view === 'map' ? t('mapCount', onMap, rows.length - onMap) : t('results', rows.length);
  $('[data-empty]').hidden = rows.length > 0 || !$('[data-error]').hidden;
  const listView = state.view === 'list';
  $('[data-cards]').hidden = !listView;
  $('[data-map]').hidden = listView;
  document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === state.view)));
  if (listView) $('[data-cards]').replaceChildren(...rows.map(card));
  else renderMap().catch((e) => { console.error(e); $('[data-error]').hidden = false; });
}

async function loadSpecialists() {
  if (DEMO) {
    const res = await fetch('/assets/specialists/demo.json');
    if (!res.ok) throw new Error('demo ' + res.status);
    return (await res.json()).specialists;
  }
  const { loadPublicSpecialists } = await import('./firebase.js');
  return loadPublicSpecialists(AUDIENCE);
}

async function load() {
  $('[data-error]').hidden = true;
  try {
    specialists = await loadSpecialists();
  } catch (e) {
    console.error(e);
    specialists = [];
    $('[data-error]').hidden = false;
  }
  render();
}

function bind() {
  $('[data-demo]').hidden = !DEMO;
  if (AUDIENCE) {
    $('#category').closest('div').hidden = true;
    $('[data-join]').href = '/specialists/join/?as=' + AUDIENCE;
    $('.brand').href = location.pathname;
  }
  const form = $('[data-filters]');
  form.addEventListener('change', (e) => {
    const f = e.target;
    if (f.name in state) state[f.name] = f.type === 'checkbox' ? f.checked : f.value;
    render();
  });
  $('#sort').addEventListener('change', (e) => { state.sort = e.target.value; render(); });
  document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => { state.view = b.dataset.view; render(); }));
  $('[data-retry]').addEventListener('click', load);
  loadCities().then((cities) => cityCombo($('#city'), $('#city-list'), cities, (c) => {
    state.place = c ? { lat: c.lat, lng: c.lng } : null;
    render();
  })).catch((e) => console.error(e));
}

bind();
load();
