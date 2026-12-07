// The invite link carries the address and its token in the fragment (#e=…&t=…), which browsers never send
// to the web server; we remove it from the address bar right away and post it once to the opt-out function.
const ENDPOINT = 'https://us-central1-calorie-tracker-96de2.cloudfunctions.net/unsubscribeInvite';
const $ = (sel) => document.querySelector(sel);
const params = new URLSearchParams(location.hash.slice(1));
const e = (params.get('e') || '').trim();
const t = (params.get('t') || '').trim();
history.replaceState(null, '', location.pathname);

const valid = /^[^\s@]{1,64}@[^\s@]{1,255}$/.test(e) && t.length >= 20 && t.length <= 100;
document.querySelectorAll('[data-ready]').forEach((n) => { n.hidden = !valid; });
$('[data-bad]').hidden = valid;
$('[data-email]').textContent = e;

$('[data-confirm]').addEventListener('click', async (ev) => {
  const button = ev.currentTarget;
  button.disabled = true;
  $('[data-status]').textContent = 'Saving…';
  try {
    const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ e, t }) });
    if (res.ok) {
      $('[data-status]').textContent = 'Done. You will not get more emails from us.';
      button.remove();
      return;
    }
    $('[data-status]').textContent = res.status === 403
      ? 'This link does not match the address. Reply "unsubscribe" to our email instead.'
      : 'That did not work. Try again, or reply "unsubscribe" to our email.';
  } catch (err) {
    console.error(err);
    $('[data-status]').textContent = 'No connection. Try again, or reply "unsubscribe" to our email.';
  }
  button.disabled = false;
});
