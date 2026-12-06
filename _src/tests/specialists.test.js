'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../../assets/specialists/core.js');
const S = require('../../assets/specialists/strings.js');

const SITE = path.join(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(SITE, p), 'utf8');
const WARSAW = { lat: 52.2298, lng: 21.0118 };
const KRAKOW = { lat: 50.0614, lng: 19.9366 };
const NOW = Date.parse('2026-12-06T12:00:00Z');

const valid = () => ({
  name: 'Anna Nowak', category: 'trainer', mode: 'in_person', cityId: '756135', cityName: 'Warszawa',
  lat: WARSAW.lat, lng: WARSAW.lng, workplace: null, languages: ['pl'], specialties: ['weight_loss'],
  bio: 'Trener personalny z ośmioletnim doświadczeniem w redukcji.', contact: { type: 'website', value: 'https://example.com' },
  priceFrom: null, qualification: 'Kurs trenera personalnego', termsVersion: C.TERMS_VERSION
});

const spec = (id, extra) => Object.assign({ id, status: 'listed', category: 'trainer', mode: 'in_person', ...WARSAW,
  languages: ['pl'], specialties: ['weight_loss'], bio: 'x', clients: 0, reviewCount: 0, joinedAt: 0 }, extra);

test('a complete profile passes validation', () => {
  assert.deepEqual(C.validateProfile(valid()), {});
});

test('validation names each broken field', () => {
  const p = Object.assign(valid(), { name: 'A', specialties: ['weight_loss', 'seniors', 'beginners', 'endurance'],
    bio: 'short', contact: { type: 'website', value: 'http://insecure.example' }, priceFrom: -1, termsVersion: null });
  assert.deepEqual(Object.keys(C.validateProfile(p)).sort(), ['bio', 'contact', 'name', 'priceFrom', 'specialties', 'terms']);
});

test('in-person profiles need a city; online ones do not', () => {
  assert.equal(C.validateProfile(Object.assign(valid(), { cityId: null, lat: null, lng: null })).city, 'required');
  assert.deepEqual(C.validateProfile(Object.assign(valid(), { mode: 'online', cityId: null, cityName: null, lat: null, lng: null })), {});
});

test('duplicate or unknown list values fail', () => {
  assert.equal(C.validateProfile(Object.assign(valid(), { languages: ['pl', 'pl'] })).languages, 'required');
  assert.equal(C.validateProfile(Object.assign(valid(), { specialties: ['detox'] })).specialties, 'oneToThree');
});

test('contact formats', () => {
  const ok = (type, value) => !C.validateProfile(Object.assign(valid(), { contact: { type, value } })).contact;
  assert.ok(ok('instagram', '@anna.trener'));
  assert.ok(ok('phone', '+48 600 100 200'));
  assert.ok(ok('email', 'anna@example.pl'));
  assert.ok(!ok('instagram', 'https://instagram.com/anna'));
  assert.ok(!ok('email', 'anna@'));
  assert.ok(!ok('telegram', 'anna'));
});

test('profileFromForm trims, drops the place for online work and parses the price', () => {
  const city = { id: 756135, name: 'Warszawa', ...WARSAW };
  const p = C.profileFromForm({ name: '  Anna ', mode: 'online', workplace: 'Gym', priceFrom: '120', contactType: 'email', contactValue: ' a@b.pl ' }, city, true);
  assert.equal(p.name, 'Anna');
  assert.equal(p.cityId, null);
  assert.equal(p.workplace, null);
  assert.equal(p.priceFrom, 120);
  assert.deepEqual(p.contact, { type: 'email', value: 'a@b.pl' });
  assert.equal(p.termsVersion, C.TERMS_VERSION);
  const inPerson = C.profileFromForm({ mode: 'both', priceFrom: '' }, city, false);
  assert.equal(inPerson.cityId, '756135');
  assert.equal(inPerson.priceFrom, null);
  assert.equal(inPerson.termsVersion, null);
});

test('Preferred ranks a specialist who brought clients above an equal one who did not', () => {
  const list = [spec('a', { clients: 0 }), spec('b', { clients: 9 })];
  assert.deepEqual(C.sortSpecialists(list, 'preferred', { place: WARSAW }, NOW).map((s) => s.id), ['b', 'a']);
});

test('clients never matter outside Preferred', () => {
  const near = spec('near', { clients: 0, joinedAt: 2, reviewAvg: 5, reviewCount: 20 });
  const far = spec('far', { clients: 25, ...KRAKOW, joinedAt: 1, reviewAvg: 3, reviewCount: 20 });
  const q = { place: WARSAW };
  assert.deepEqual(C.sortSpecialists([far, near], 'nearest', q, NOW).map((s) => s.id), ['near', 'far']);
  assert.deepEqual(C.sortSpecialists([far, near], 'rating', q, NOW).map((s) => s.id), ['near', 'far']);
  assert.deepEqual(C.sortSpecialists([far, near], 'newest', q, NOW).map((s) => s.id), ['near', 'far']);
});

test('in Preferred a specialist 20 km away needs many more clients to pass a local one', () => {
  const twentyKm = { lat: WARSAW.lat + 0.18, lng: WARSAW.lng };
  const order = (clients) => C.sortSpecialists([spec('local'), spec('away', { ...twentyKm, clients })], 'preferred', { place: WARSAW }, NOW)[0].id;
  assert.equal(order(4), 'local');
  assert.equal(order(12), 'away');
});

test('the clients term is capped and grows with the square root', () => {
  assert.equal(C.clientsTerm({ clients: 0 }), 0);
  assert.equal(C.clientsTerm({ clients: 25 }), 1);
  assert.equal(C.clientsTerm({ clients: 400 }), 1);
  assert.ok(Math.abs(C.clientsTerm({ clients: 4 }) - 0.4) < 1e-9);
});

test('one 5-star review does not beat thirty 4.8-star reviews', () => {
  assert.ok(C.reviewScore({ reviewAvg: 4.8, reviewCount: 30 }) > C.reviewScore({ reviewAvg: 5, reviewCount: 1 }));
});

test('nearest puts online-only specialists last', () => {
  const list = [spec('online', { mode: 'online', lat: undefined, lng: undefined }), spec('far', KRAKOW)];
  assert.deepEqual(C.sortSpecialists(list, 'nearest', { place: WARSAW }, NOW).map((s) => s.id), ['far', 'online']);
});

test('ties rotate by day but stay stable within a day', () => {
  const list = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => spec(id));
  const order = (now) => C.sortSpecialists(list, 'preferred', {}, now).map((s) => s.id).join('');
  assert.equal(order(NOW), order(NOW + 3600e3));
  const days = new Set(Array.from({ length: 10 }, (_, i) => order(NOW + i * 864e5)));
  assert.ok(days.size > 1);
});

test('filters hide non-public statuses, far places and wrong matches, but keep online specialists', () => {
  const list = [
    spec('pending', { status: 'pending' }), spec('paused', { status: 'paused' }),
    spec('local'), spec('krakow', KRAKOW), spec('online', { mode: 'online' }), spec('diet', { category: 'dietitian' })
  ];
  const ids = (f) => C.filterSpecialists(list, f).map((s) => s.id).sort();
  assert.deepEqual(ids({ place: WARSAW }), ['diet', 'local', 'online']);
  assert.deepEqual(ids({ place: WARSAW, category: 'dietitian' }), ['diet']);
  assert.deepEqual(ids({ onlineOnly: true }), ['online']);
  assert.deepEqual(ids({}), ['diet', 'krakow', 'local', 'online']);
});

test('city search ignores case and Polish diacritics', () => {
  const cities = [{ name: 'Łódź' }, { name: 'Kraków' }, { name: 'Wrocław' }, { name: 'Nowy Sącz' }];
  assert.deepEqual(C.searchCities(cities, 'lodz').map((c) => c.name), ['Łódź']);
  assert.deepEqual(C.searchCities(cities, 'KRAK').map((c) => c.name), ['Kraków']);
  assert.deepEqual(C.searchCities(cities, 'sacz').map((c) => c.name), ['Nowy Sącz']);
  assert.deepEqual(C.searchCities(cities, ' '), []);
});

test('strings: every locale has the same keys and Polish plurals are right', () => {
  const en = Object.keys(S.STRINGS.en).sort();
  for (const [code, strings] of Object.entries(S.STRINGS)) assert.deepEqual(Object.keys(strings).sort(), en, code);
  const pl = S.STRINGS.pl;
  assert.deepEqual([1, 2, 5, 12, 22, 25].map(pl.results), ['1 specjalista', '2 specjaliści', '5 specjalistów', '12 specjalistów', '22 specjaliści', '25 specjalistów']);
  assert.deepEqual([1, 3, 11, 24].map(pl.reviews), ['1 opinia', '3 opinie', '11 opinii', '24 opinie']);
  for (const v of C.SPECIALTIES) assert.ok(S.STRINGS.en['sp_' + v], v);
  for (const v of C.SORTS) assert.ok(S.STRINGS.en['sort_' + v], v);
});

test('locale: ?lang wins, then the browser language, then English', () => {
  assert.equal(S.pickLocale('?lang=pl', ['en-US']), 'pl');
  assert.equal(S.pickLocale('', ['pl-PL', 'en']), 'pl');
  assert.equal(S.pickLocale('?lang=xx', ['de-DE']), 'en');
});

test('the disclosure says clients count only in Preferred, in every locale', () => {
  assert.match(S.STRINGS.en.howOrderText, /Other sorts ignore this/);
  assert.match(S.STRINGS.pl.howOrderText, /Inne sortowania tego nie uwzględniają/);
});

test('pages are noindex until launch and every local asset they load exists', () => {
  for (const page of ['specialists/index.html', 'specialists/trainers/index.html', 'specialists/nutritionists/index.html', 'specialists/join/index.html', 'specialists/privacy/index.html']) {
    const html = read(page);
    assert.match(html, /<meta name="robots" content="noindex">/, page);
    for (const m of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) assert.ok(fs.existsSync(path.join(SITE, m[1])), m[1]);
    for (const m of html.matchAll(/data-t(?:-placeholder)?="([^"]+)"/g)) assert.ok(m[1] in S.STRINGS.en, m[1]);
  }
});

test('the city list is a clean Polish list', () => {
  const { cities } = JSON.parse(read('assets/specialists/cities-pl.json'));
  const names = cities.map((c) => c.name);
  assert.ok(names.includes('Warszawa') && names.includes('Kraków') && names.includes('Sopot'));
  for (const district of ['Mokotów', 'Wola', 'Fordon', 'Gierłoż']) assert.ok(!names.includes(district), district);
  assert.equal(new Set(cities.map((c) => c.id)).size, cities.length);
  for (const c of cities) assert.ok(c.lat > 49 && c.lat < 55 && c.lng > 14 && c.lng < 24.2, c.name);
});

test('trainer and nutritionist front doors are the shared list page with only the audience and title changed', () => {
  const strip = (html) => html.replace(/ data-audience="[a-z]+"/, '').replace(/<title>[^<]*<\/title>/, '');
  const shared = strip(read('specialists/index.html'));
  assert.match(read('specialists/trainers/index.html'), /data-audience="trainer"/);
  assert.match(read('specialists/nutritionists/index.html'), /data-audience="dietitian"/);
  assert.equal(strip(read('specialists/trainers/index.html')), shared);
  assert.equal(strip(read('specialists/nutritionists/index.html')), shared);
  for (const a of C.CATEGORIES) for (const k of ['brand', 'listTitle', 'listLead', 'joinCta']) assert.ok(S.STRINGS.pl[k + '_' + a], k + '_' + a);
});

test('validation matches the Firestore rules on the review cases', () => {
  const online = Object.assign(valid(), { mode: 'online', cityId: null, cityName: null, lat: null, lng: null });
  assert.equal(C.validateProfile(Object.assign({}, online, { cityId: '1' })).city, 'invalid');
  assert.equal(C.validateProfile(Object.assign({}, online, { workplace: 'Gym' })).workplace, 'invalid');
  assert.equal(C.validateProfile(Object.assign(valid(), { lat: NaN })).city, 'required');
  assert.equal(C.validateProfile(Object.assign(valid(), { name: '      ' })).name, 'length');
  assert.equal(C.validateProfile(Object.assign(valid(), { contact: { type: 'email', value: 'a@b.pl', extra: 1 } })).contact, 'invalid');
  assert.equal(C.validateProfile(Object.assign(valid(), { contact: { type: 'email', value: 'a@b.pl?cc=x@y.pl' } })).contact, 'invalid');
  assert.equal(C.validateProfile(Object.assign(valid(), { contact: { type: 'website', value: 'javascript:alert(1)' } })).contact, 'invalid');
});

test('the private half (qualification, terms) never goes on the public card', () => {
  const { card, priv } = C.splitProfile(valid());
  assert.deepEqual(Object.keys(priv).sort(), ['qualification', 'termsVersion']);
  assert.ok(!('qualification' in card) && !('termsVersion' in card) && card.name === 'Anna Nowak');
});

test('editing what the badge vouched for drops it; other edits keep it', () => {
  const before = Object.assign(valid(), { checked: true });
  assert.ok(C.dropsBadge(before, Object.assign(valid(), { name: 'Inna Osoba' })));
  assert.ok(C.dropsBadge(before, Object.assign(valid(), { qualification: 'Nowy dyplom' })));
  assert.ok(!C.dropsBadge(before, Object.assign(valid(), { bio: valid().bio + ' Więcej.' })));
  assert.ok(!C.dropsBadge(Object.assign(valid(), { checked: false }), Object.assign(valid(), { name: 'Inna Osoba' })));
});

test('Nearest without a city falls back to Preferred instead of a random order', () => {
  const list = [spec('a', { clients: 0 }), spec('b', { clients: 9 })];
  assert.deepEqual(C.sortSpecialists(list, 'nearest', {}, NOW).map((s) => s.id), ['b', 'a']);
});

test('the sign-up page and the lists link the Specialists privacy notice', () => {
  for (const page of ['specialists/index.html', 'specialists/join/index.html']) assert.match(read(page), /href="\/specialists\/privacy\/"/, page);
});
