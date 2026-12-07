import { createI18n } from '../specialists/ui.js';

const $ = (sel) => document.querySelector(sel);
const { t } = createI18n(() => {}, 'trainer', 'us');
const BASE = 'https://calcalou.com';
// Profile ids are Firebase uids: letters and digits only. Anything else falls back to the trainer map.
const raw = new URLSearchParams(location.search).get('id') || '';
const id = /^[A-Za-z0-9]{10,40}$/.test(raw) ? raw : null;

export function badgeHtml(profileId) {
  const href = BASE + '/trainers/' + (profileId ? '#s-' + profileId : '');
  return `<a href="${href}"><img src="${BASE}/assets/trainers/badge.svg" alt="Find me on Calcalou" width="200" height="56"></a>`;
}

$('[data-badge-code]').value = badgeHtml(id);
$('[data-badge-preview]').href = id ? '/trainers/#s-' + id : '/trainers/';
$('[data-badge-no-id]').hidden = !!id;
$('[data-badge-copy]').addEventListener('click', async () => {
  const box = $('[data-badge-code]');
  try {
    await navigator.clipboard.writeText(box.value);
  } catch {
    box.select();
    document.execCommand('copy');
  }
  $('[data-badge-copied]').textContent = t('badgeCopied');
});
