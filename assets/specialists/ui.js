const C = window.CalcalouSpecialists;
const S = window.CalcalouSpecialistsStrings;

export function createI18n(onChange, audience = null) {
  let locale = S.pickLocale(location.search, navigator.languages || [navigator.language]);
  const t = (key, ...args) => {
    const v = S.STRINGS[locale][key] ?? S.STRINGS.en[key] ?? key;
    return typeof v === 'function' ? v(...args) : v;
  };
  const pageKey = (key) => (audience && S.STRINGS.en[key + '_' + audience] ? key + '_' + audience : key);
  const apply = () => {
    document.documentElement.lang = locale;
    document.title = t(pageKey(document.body.dataset.titleKey || 'brand')) + ' · ' + t(pageKey('brand'));
    document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(pageKey(el.dataset.t)); });
    document.querySelectorAll('[data-t-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.tPlaceholder); });
    document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === locale)));
  };
  document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => {
    locale = b.dataset.lang;
    const url = new URL(location.href);
    url.searchParams.set('lang', locale);
    history.replaceState(null, '', url);
    apply();
    onChange();
  }));
  apply();
  return { t, get locale() { return locale; } };
}

export async function loadCities() {
  const res = await fetch('/assets/specialists/cities-pl.json');
  if (!res.ok) throw new Error('cities ' + res.status);
  return (await res.json()).cities;
}

export function cityCombo(input, listbox, cities, onPick) {
  let options = [];
  let active = -1;
  let picked = false;
  const close = () => { listbox.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; };
  const pick = (c) => { input.value = c.name; picked = true; close(); onPick(c); };
  const highlight = (i) => {
    active = i;
    [...listbox.children].forEach((li, j) => li.setAttribute('aria-selected', String(j === i)));
    if (i >= 0) input.setAttribute('aria-activedescendant', listbox.children[i].id);
  };
  input.addEventListener('input', () => {
    options = C.searchCities(cities, input.value, 8);
    listbox.replaceChildren(...options.map((c, i) => {
      const li = document.createElement('li');
      li.id = listbox.id + '-' + i;
      li.setAttribute('role', 'option');
      li.textContent = c.name;
      li.addEventListener('mousedown', (e) => { e.preventDefault(); pick(c); });
      return li;
    }));
    listbox.hidden = options.length === 0;
    input.setAttribute('aria-expanded', String(options.length > 0));
    active = -1;
    if (picked) { picked = false; onPick(null); }
  });
  input.addEventListener('keydown', (e) => {
    if (listbox.hidden) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); highlight(Math.min(active + 1, options.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); highlight(Math.max(active - 1, 0)); }
    else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); pick(options[active]); }
    else if (e.key === 'Escape') close();
  });
  input.addEventListener('blur', close);
  return { markPicked: () => { picked = true; } };
}

export function contactHref(contact) {
  const v = String(contact?.value || '').trim();
  switch (contact?.type) {
    case 'website': return /^https:\/\//.test(v) ? v : null;
    case 'instagram': return 'https://www.instagram.com/' + encodeURIComponent(v.replace(/^@/, '')) + '/';
    case 'phone': return 'tel:' + v.replace(/[^0-9+]/g, '');
    case 'email': return C.EMAIL.test(v) ? 'mailto:' + v.replace(/%/g, '%25') : null;
    default: return null;
  }
}

export function initials(name) {
  return String(name || '').trim().split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();
}

export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...children.filter((c) => c != null));
  return node;
}
