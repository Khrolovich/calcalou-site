import { createI18n, loadCities, loadGyms, cityCombo, contactHref, initials, el } from './ui.js';

const C = window.CalcalouSpecialists;
const $ = (sel) => document.querySelector(sel);
const body = document.body.dataset;
const DEMO = new URLSearchParams(location.search).get('demo') === '1';
const MARKET = C.marketOf(body.market);
const M = C.MARKETS[MARKET];
const AUDIENCE = C.CATEGORIES.includes(body.audience) ? body.audience : null;

const state = { place: null, category: AUDIENCE || '', specialty: '', language: '', onlineOnly: false, checked: false, sort: 'preferred',
  view: new URLSearchParams(location.search).get('view') === 'map' ? 'map' : 'list', market: null };
let specialists = [];
let cities = [];
let cityIds = null;
let placeName = '';
let mapReady = null;
let markers = [];
let combo = null;
let citiesLoading = null;
// Poland shows every profile, as before; other markets filter to their own cities and language.
const FILTERED = MARKET !== 'pl';
const i18n = createI18n(render, AUDIENCE, MARKET);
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
  if (FILTERED && !state.market) return [];
  return C.sortSpecialists(C.filterSpecialists(specialists, state), state.sort, state, Date.now());
}

function card(s, sample = false) {
  const km = C.distanceTo(s, state);
  const where = [s.mode === 'online' ? t('onlineBadge') : s.cityName, s.workplace, km != null ? t('km', km) : null].filter(Boolean).join(' · ');
  const href = sample ? null : contactHref(s.contact);
  const badges = [
    sample && el('li', { class: 'badge sample', text: t('sampleBadge') }),
    s.status === 'partner' && el('li', { class: 'badge partner', text: t('partnerBadge') }),
    s.status === 'new' && el('li', { class: 'badge new', text: t('newBadge') }),
    s.checked && el('li', { class: 'badge checked', text: t('checkedBadge') }),
    C.offersOnline(s) && s.mode !== 'online' && el('li', { class: 'badge', text: t('onlineBadge') })
  ].filter(Boolean);
  const reviews = s.reviewCount > 0 ? `★ ${s.reviewAvg.toFixed(1)} · ${t('reviews', s.reviewCount)}` : t('noReviews');
  // Profiles store a bare number, so a price is only shown where its currency is certain: a pin in this market,
  // or an online profile on the Polish page (every profile so far was entered in zł). A currency field fixes this for good.
  const price = s.priceFrom != null && (sample || C.locatedIn(s, cityIds) || (s.mode === 'online' && MARKET === 'pl'))
    ? t('priceFrom', s.priceFrom) : null;
  return el('li', { class: 'card', id: (sample ? 'sample-' : 's-') + s.id },
    el('div', { class: 'head' },
      el('div', { class: 'avatar', 'aria-hidden': 'true', text: initials(s.name) }),
      el('div', {},
        el(sample ? 'h3' : 'h2', { text: s.name }),
        el('p', { class: 'meta', text: t(s.category) + (where ? ' · ' + where : '') }))),
    badges.length ? el('ul', { class: 'badges' }, ...badges) : null,
    el('ul', { class: 'chips' }, ...(s.specialties || []).map((sp) => el('li', { class: 'chip', text: t('sp_' + sp) }))),
    el('p', { class: 'bio', text: s.bio }),
    el('p', { class: 'meta', text: [reviews, price].filter(Boolean).join(' · ') }),
    !sample && FILTERED ? reviewsButton(s) : null,
    el('div', { class: 'foot' },
      el('span', { class: 'meta', text: (s.languages || []).map(languageName).join(', ') }),
      href ? el('a', { class: 'btn', href, target: '_blank', rel: 'nofollow noopener', text: t('contact'),
        'aria-label': `${t('contact')}: ${s.name}` }) : null));
}

// Ratings are open on the US pages first (one per signed-in Calcalou user; see firestore.rules).
function reviewsButton(s) {
  const b = el('button', { type: 'button', class: 'linkish', text: t('reviewsOpen'), 'aria-label': `${t('reviewsOpen')}: ${s.name}` });
  b.addEventListener('click', () => import('./reviews.js')
    .then((m) => m.openReviews(s, t, i18n.locale, b))
    .catch((e) => console.error(e)));
  return b;
}

function jitter(s) {
  const h = C.dailyTieBreak(s.id, 0);
  return [s.lng + ((h & 0xffff) / 0xffff - 0.5) * 0.03, s.lat + ((h >>> 16) / 0xffff - 0.5) * 0.02];
}

function gymPopup(p) {
  const fix = 'mailto:support@calcalou.com?subject=' + encodeURIComponent('Gym listing: ' + p.name);
  const site = /^https:\/\//.test(p.website);
  return el('div', {},
    el('strong', { text: p.name }), p.address ? el('br') : null, p.address ? el('span', { text: p.address }) : null, el('br'),
    site ? el('a', { href: p.website, target: '_blank', rel: 'nofollow noopener', text: t('gymWebsite') }) : null,
    site ? el('br') : null,
    el('a', { href: fix, text: t('gymFix') }));
}

async function addGyms(lib, map) {
  const data = await loadGyms(MARKET);
  map.addSource('gyms', { type: 'geojson', data, attribution: t('gymsSource') + ' (Apache 2.0)' });
  map.addLayer({ id: 'gyms', type: 'circle', source: 'gyms',
    paint: { 'circle-radius': 5, 'circle-color': '#78716C', 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.5 } });
  map.on('click', 'gyms', (e) => {
    const f = e.features[0];
    new lib.Popup({ offset: 8 }).setLngLat(f.geometry.coordinates).setDOMContent(gymPopup(f.properties)).addTo(map);
  });
  map.on('mouseenter', 'gyms', () => { map.getCanvas().style.cursor = 'pointer'; });
  map.on('mouseleave', 'gyms', () => { map.getCanvas().style.cursor = ''; });
}

function initMap() {
  mapReady ??= import('/assets/vendor/maplibre-gl-6.21.0/maplibre-gl.mjs').then((lib) => {
    const map = new lib.Map({ container: 'map', style: 'https://tiles.openfreemap.org/styles/liberty', center: M.center, zoom: M.zoom, cooperativeGestures: true });
    map.addControl(new lib.NavigationControl({ showCompass: false }));
    if (M.gyms.length) map.once('load', () => addGyms(lib, map).catch((e) => console.error(e)));
    return { lib, map };
  }).catch((e) => { mapReady = null; throw e; });
  return mapReady;
}

function located(rows) {
  return rows.filter((s) => C.locatedIn(s, cityIds));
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

function joinHref() {
  const q = new URLSearchParams();
  if (AUDIENCE) q.set('as', AUDIENCE);
  if (MARKET !== 'pl') q.set('market', MARKET);
  const s = q.toString();
  return '/specialists/join/' + (s ? '?' + s : '');
}

function renderEmpty(rows) {
  const box = $('[data-empty]');
  box.hidden = rows.length > 0 || !$('[data-error]').hidden || (FILTERED && !state.market);
  const filtersOff = !state.onlineOnly && !state.specialty && !state.language && !state.checked;
  const cityEmpty = FILTERED && state.place && filtersOff;
  box.replaceChildren(cityEmpty
    ? el('span', {}, el('strong', { text: t('emptyCity', placeName) }), el('br'),
      el('a', { href: joinHref(), text: t('emptyCityCta') }))
    : t('empty'));
}

function render() {
  fillSelect($('#specialty'), C.SPECIALTIES, (v) => t('sp_' + v));
  fillSelect($('#language'), C.LANGUAGES, languageName);
  const nearest = $('#sort option[value="nearest"]');
  nearest.disabled = !state.place;
  if (!state.place && state.sort === 'nearest') { state.sort = 'preferred'; $('#sort').value = 'preferred'; }
  const rows = visible();
  const onMap = located(rows).length;
  $('[data-count]').textContent = FILTERED && !state.market ? ''
    : state.view === 'map' ? t('mapCount', onMap, rows.length - onMap) : t('results', rows.length);
  renderEmpty(rows);
  const listView = state.view === 'list';
  $('[data-cards]').hidden = !listView;
  $('[data-map]').hidden = listView;
  document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === state.view)));
  if (listView) $('[data-cards]').replaceChildren(...rows.map((s) => card(s)));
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

async function loadSamples() {
  const box = $('[data-samples]');
  if (!box) return;
  const res = await fetch('/assets/trainers/samples.json');
  if (!res.ok) throw new Error('samples ' + res.status);
  box.querySelector('ul').replaceChildren(...(await res.json()).samples.map((s) => card(s, true)));
  box.hidden = false;
}

function presetCity() {
  const city = body.city && cities.find((c) => String(c.id) === body.city);
  if (!city) return;
  $('#city').value = city.name;
  placeName = city.name;
  state.place = { lat: city.lat, lng: city.lng };
  combo.markPicked();
}

function loadCityList() {
  citiesLoading ??= loadCities(MARKET).then(attachCities).catch((e) => { citiesLoading = null; throw e; });
  return citiesLoading;
}

function attachCities(list) {
  cities = list;
  cityIds = FILTERED ? new Set(list.map((c) => String(c.id))) : null;
  if (FILTERED) state.market = { cityIds, language: M.language };
  combo = cityCombo($('#city'), $('#city-list'), list, (c) => {
    state.place = c ? { lat: c.lat, lng: c.lng } : null;
    placeName = c ? c.name : '';
    render();
  });
  presetCity();
}

async function load() {
  $('[data-error]').hidden = true;
  // Outside Poland the list needs the city set to filter; in Poland cities only power the search box.
  if (!FILTERED) loadCityList().then(render).catch((e) => console.error(e));
  try {
    [specialists] = await Promise.all([loadSpecialists(), FILTERED ? loadCityList() : null]);
  } catch (e) {
    console.error(e);
    specialists = [];
    $('[data-error]').hidden = false;
  }
  const deepLink = location.hash.startsWith('#s-');
  if (deepLink) state.view = 'list';
  render();
  if (deepLink) focusCard(location.hash.slice(1));
}

function focusCard(raw) {
  let id;
  try { id = decodeURIComponent(raw); } catch { return; }
  const target = document.getElementById(id);
  if (!target) return;
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: 'center' });
}

function bind() {
  $('[data-demo]').hidden = !DEMO;
  if (AUDIENCE) {
    $('#category').closest('div').hidden = true;
    $('.brand').href = body.home || location.pathname;
  }
  $('[data-join]').href = joinHref();
  const form = $('[data-filters]');
  form.addEventListener('change', (e) => {
    const f = e.target;
    if (f.name in state) state[f.name] = f.type === 'checkbox' ? f.checked : f.value;
    render();
  });
  $('#sort').addEventListener('change', (e) => { state.sort = e.target.value; render(); });
  document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => { state.view = b.dataset.view; render(); }));
  $('[data-retry]').addEventListener('click', load);
  loadSamples().catch((e) => console.error(e));
}

bind();
load();
