(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CalcalouSpecialists = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var CATEGORIES = ['trainer', 'dietitian'];
  var MODES = ['in_person', 'online', 'both'];
  var SPECIALTIES = ['weight_loss', 'muscle_gain', 'endurance', 'plant_based', 'pregnancy', 'seniors', 'beginners'];
  var CONTACT_TYPES = ['website', 'instagram', 'phone', 'email'];
  var LANGUAGES = ['pl', 'en', 'uk', 'ru', 'de', 'es', 'fr', 'it'];
  var PUBLIC_STATUSES = ['new', 'listed', 'partner'];
  var SORTS = ['preferred', 'nearest', 'rating', 'newest'];
  var TERMS_VERSION = 'draft-2026-12';
  var NEARBY_KM = 50;
  var CLIENTS_CAP = 25;
  var REVIEW_PRIOR = 4.2;
  var REVIEW_PRIOR_WEIGHT = 5;
  var WEIGHTS = { relevance: 0.40, clients: 0.30, reviews: 0.15, completeness: 0.10, badge: 0.05 };
  var LIMITS = { name: [2, 80], bio: [40, 600], workplace: [1, 120], qualification: [5, 200], contact: [3, 200] };
  var EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
  var PRIVATE_FIELDS = ['qualification', 'termsVersion'];
  var KM_PER_MILE = 1.609344;
  /** Each market is one country's front door over the same profiles: its own cities, language, money and map. */
  var MARKETS = {
    pl: { language: 'pl', citiesUrl: '/assets/specialists/cities-pl.json', center: [19.4, 52.1], zoom: 5.4, gyms: [] },
    us: { language: 'en', citiesUrl: '/assets/specialists/cities-us.json', center: [-97.5, 38.5], zoom: 3.6,
      gyms: ['austin-tx', 'denver-co'] }
  };

  function marketOf(name) {
    return Object.prototype.hasOwnProperty.call(MARKETS, name) ? name : 'pl';
  }

  /** In the market's cities, or online in the market's language. */
  function inMarket(s, cityIds, language) {
    if (s.mode !== 'online' && cityIds && cityIds.has(String(s.cityId))) return true;
    return offersOnline(s) && (s.languages || []).indexOf(language) !== -1;
  }

  /** Has a pin inside the market (an in-person profile elsewhere that also works online stays in the list only). */
  function locatedIn(s, cityIds) {
    return hasPlace(s) && (!cityIds || cityIds.has(String(s.cityId)));
  }

  function isStr(v, min, max) {
    return typeof v === 'string' && v.trim().length >= min && v.length <= max;
  }

  function isSubset(list, allowed, min, max) {
    if (!Array.isArray(list) || list.length < min || list.length > max) return false;
    var seen = {};
    for (var i = 0; i < list.length; i++) {
      if (allowed.indexOf(list[i]) === -1 || seen[list[i]]) return false;
      seen[list[i]] = true;
    }
    return true;
  }

  function validContact(c) {
    if (!c || typeof c !== 'object' || CONTACT_TYPES.indexOf(c.type) === -1) return false;
    if (Object.keys(c).some(function (k) { return k !== 'type' && k !== 'value'; })) return false;
    var v = c.value;
    if (!isStr(v, LIMITS.contact[0], LIMITS.contact[1])) return false;
    if (c.type === 'website') return /^https:\/\/[^\s/]+\.[^\s]+$/.test(v);
    if (c.type === 'email') return EMAIL.test(v);
    if (c.type === 'phone') return /^\+?[0-9 ()-]{7,20}$/.test(v);
    return /^@?[A-Za-z0-9._]{1,30}$/.test(v);
  }

  /** Field → error code for every rule the profile breaks; the same rules live in firestore.rules. */
  function validateProfile(p) {
    var e = {};
    p = p || {};
    if (!isStr(p.name, LIMITS.name[0], LIMITS.name[1])) e.name = 'length';
    if (CATEGORIES.indexOf(p.category) === -1) e.category = 'required';
    if (MODES.indexOf(p.mode) === -1) e.mode = 'required';
    if (p.mode === 'online') {
      if (p.cityId != null || p.cityName != null || p.lat != null || p.lng != null) e.city = 'invalid';
      if (p.workplace != null) e.workplace = 'invalid';
    } else {
      if (!isStr(p.cityId, 1, 20) || !isStr(p.cityName, 1, 80)) e.city = 'required';
      if (!isFinite(p.lat) || !isFinite(p.lng) || typeof p.lat !== 'number' || typeof p.lng !== 'number' ||
        Math.abs(p.lat) > 90 || Math.abs(p.lng) > 180) e.city = 'required';
    }
    if (!isSubset(p.languages, LANGUAGES, 1, LANGUAGES.length)) e.languages = 'required';
    if (!isSubset(p.specialties, SPECIALTIES, 1, 3)) e.specialties = 'oneToThree';
    if (!isStr(p.bio, LIMITS.bio[0], LIMITS.bio[1])) e.bio = 'length';
    if (!validContact(p.contact)) e.contact = 'invalid';
    if (p.priceFrom != null && !(typeof p.priceFrom === 'number' && p.priceFrom >= 0 && p.priceFrom <= 10000)) e.priceFrom = 'range';
    if (p.mode !== 'online' && p.workplace != null && !isStr(p.workplace, LIMITS.workplace[0], LIMITS.workplace[1])) e.workplace = 'length';
    if (!isStr(p.qualification, LIMITS.qualification[0], LIMITS.qualification[1])) e.qualification = 'length';
    if (p.termsVersion !== TERMS_VERSION) e.terms = 'required';
    if (p.market != null && !Object.prototype.hasOwnProperty.call(MARKETS, p.market)) e.market = 'invalid';
    return e;
  }

  function distanceKm(a, b) {
    var rad = Math.PI / 180;
    var dLat = (b.lat - a.lat) * rad;
    var dLng = (b.lng - a.lng) * rad;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }

  function hasPlace(s) {
    return s.mode !== 'online' && typeof s.lat === 'number' && typeof s.lng === 'number';
  }

  function offersOnline(s) {
    return s.mode === 'online' || s.mode === 'both';
  }

  function distanceTo(s, q) {
    return q && q.place && hasPlace(s) ? distanceKm(q.place, s) : null;
  }

  function distanceBand(km) {
    if (km == null) return 0.6;
    if (km <= 5) return 1;
    if (km <= 15) return 0.8;
    if (km <= 30) return 0.5;
    return 0.2;
  }

  /** Specialty, language and category are hard filters, so among the shown specialists only distance varies. */
  function relevance(s, q) {
    return distanceBand(distanceTo(s, q));
  }

  function reviewScore(s) {
    var n = Math.max(0, s.reviewCount || 0);
    var avg = n > 0 ? s.reviewAvg || 0 : 0;
    return (avg * n + REVIEW_PRIOR * REVIEW_PRIOR_WEIGHT) / (n + REVIEW_PRIOR_WEIGHT);
  }

  function clientsTerm(s) {
    return Math.min(1, Math.sqrt(Math.max(0, s.clients || 0)) / Math.sqrt(CLIENTS_CAP));
  }

  function completeness(s) {
    var parts = [s.priceFrom != null, !!s.workplace, (s.bio || '').length >= 200, (s.languages || []).length > 1];
    return parts.filter(Boolean).length / parts.length;
  }

  function preferredScore(s, q) {
    return WEIGHTS.relevance * relevance(s, q) +
      WEIGHTS.clients * clientsTerm(s) +
      WEIGHTS.reviews * (reviewScore(s) / 5) +
      WEIGHTS.completeness * completeness(s) +
      WEIGHTS.badge * (s.checked ? 1 : 0);
  }

  /** Stable within a day, different the next day, so equal scores take turns at the top. */
  function dailyTieBreak(id, now) {
    var key = String(id) + ':' + new Date(now).toISOString().slice(0, 10);
    var h = 2166136261;
    for (var i = 0; i < key.length; i++) {
      h ^= key.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function filterSpecialists(list, f) {
    f = f || {};
    return list.filter(function (s) {
      if (PUBLIC_STATUSES.indexOf(s.status) === -1) return false;
      if (f.market && !inMarket(s, f.market.cityIds, f.market.language)) return false;
      if (f.category && s.category !== f.category) return false;
      if (f.specialty && (s.specialties || []).indexOf(f.specialty) === -1) return false;
      if (f.language && (s.languages || []).indexOf(f.language) === -1) return false;
      if (f.checked && !s.checked) return false;
      if (f.onlineOnly) return offersOnline(s);
      if (!f.place) return true;
      var km = distanceTo(s, f);
      return (km != null && km <= NEARBY_KM) || offersOnline(s);
    });
  }

  function sortSpecialists(list, sort, q, now) {
    var key = SORTS.indexOf(sort) === -1 || (sort === 'nearest' && !(q && q.place)) ? 'preferred' : sort;
    var rows = list.map(function (s) {
      var km = distanceTo(s, q);
      return {
        s: s,
        tie: dailyTieBreak(s.id, now),
        primary: key === 'preferred' ? -preferredScore(s, q)
          : key === 'nearest' ? (km == null ? Infinity : km)
          : key === 'rating' ? -reviewScore(s)
          : -(s.joinedAt || 0),
        secondary: key === 'rating' ? -(s.reviewCount || 0) : 0
      };
    });
    rows.sort(function (a, b) {
      return a.primary - b.primary || a.secondary - b.secondary || a.tie - b.tie;
    });
    return rows.map(function (r) { return r.s; });
  }

  function searchCities(cities, text, limit) {
    var norm = function (v) { return String(v).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l'); };
    var t = norm(text || '').trim();
    if (!t) return [];
    var starts = [], contains = [];
    cities.forEach(function (c) {
      var n = norm(c.name);
      if (n.indexOf(t) === 0) starts.push(c);
      else if (n.indexOf(t) > 0) contains.push(c);
    });
    return starts.concat(contains).slice(0, limit || 8);
  }

  /** market is written only outside Poland, so Polish profiles keep the fields the deployed rules know. */
  function profileFromForm(v, city, termsAccepted, market) {
    var text = function (s) { return String(s || '').trim(); };
    var online = v.mode === 'online';
    var price = text(v.priceFrom);
    var workplace = text(v.workplace);
    var p = {
      name: text(v.name),
      category: v.category || null,
      mode: v.mode || null,
      cityId: online || !city ? null : String(city.id),
      cityName: online || !city ? null : city.name,
      lat: online || !city ? null : city.lat,
      lng: online || !city ? null : city.lng,
      workplace: online || !workplace ? null : workplace,
      languages: (v.languages || []).slice(),
      specialties: (v.specialties || []).slice(),
      bio: text(v.bio),
      contact: { type: v.contactType, value: text(v.contactValue) },
      priceFrom: price === '' ? null : Number(price),
      qualification: text(v.qualification),
      termsVersion: termsAccepted ? TERMS_VERSION : null
    };
    if (market && marketOf(market) !== 'pl') p.market = marketOf(market);
    return p;
  }

  /** The public card (specialists/{uid}) and the owner-only half (specialistPrivate/{uid}). */
  function splitProfile(p) {
    var card = {}, priv = {};
    Object.keys(p).forEach(function (k) { (PRIVATE_FIELDS.indexOf(k) === -1 ? card : priv)[k] = p[k]; });
    return { card: card, priv: priv };
  }

  /** Changing what the badge vouched for drops it until the next check. */
  function dropsBadge(before, after) {
    return !!(before && before.checked) &&
      (before.name !== after.name || before.category !== after.category || before.qualification !== after.qualification);
  }

  var LISTED_MIN = 3;

  function clientsToList(s) {
    return Math.max(0, LISTED_MIN - (s.clients || 0));
  }

  return {
    MARKETS: MARKETS, marketOf: marketOf, inMarket: inMarket, locatedIn: locatedIn, KM_PER_MILE: KM_PER_MILE,
    profileFromForm: profileFromForm, clientsToList: clientsToList, LISTED_MIN: LISTED_MIN, EMAIL: EMAIL,
    splitProfile: splitProfile, dropsBadge: dropsBadge,
    CATEGORIES: CATEGORIES, MODES: MODES, SPECIALTIES: SPECIALTIES, CONTACT_TYPES: CONTACT_TYPES, LANGUAGES: LANGUAGES,
    PUBLIC_STATUSES: PUBLIC_STATUSES, SORTS: SORTS, TERMS_VERSION: TERMS_VERSION, NEARBY_KM: NEARBY_KM, WEIGHTS: WEIGHTS, LIMITS: LIMITS,
    validateProfile: validateProfile, distanceKm: distanceKm, distanceTo: distanceTo, offersOnline: offersOnline,
    relevance: relevance, reviewScore: reviewScore, clientsTerm: clientsTerm, completeness: completeness,
    preferredScore: preferredScore, dailyTieBreak: dailyTieBreak,
    filterSpecialists: filterSpecialists, sortSpecialists: sortSpecialists, searchCities: searchCities
  };
});
