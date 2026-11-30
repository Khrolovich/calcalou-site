# Site 1.9: claims check

App source: `~/Projects/Calcalou/worktrees/calcaloo-app-1.9`, branch `release/1.9`, HEAD f492b1c. Checked 2026-11-27.
Rule: a 1.9 feature goes on the site only when it ships to users as built and approved. Existing claims (SITE-1.7-CLAIMS.md) were re-read and still hold for 1.9.

## 1.9 candidates

| Feature | State on release/1.9 | On the site? | Revisit when |
|---|---|---|---|
| Apple Watch app | merged 487d4c7; no 1.9 iOS build can be signed until the App Group portal step; watch design not approved (reports/AW6-summary-ru.md) | no | a signed 1.9 build with the watch passes review and the design is approved |
| Balance ring + forecast | logic merged 56958b8 behind a flag; UI wiring (UIW1) in progress; design package 1 not approved | no | UIW1 merged + design approval |
| Share card + invite link in the share text | logic merged a4d1639; cards UI (UIW2) waits on design package 2 | no | UIW2 merged + design approval |
| Barcode default portion (whole package / one serving) | default amount merged f78e916, 7af7637; quick-choice chips wait on design package 2 | no | chips merged; then one line in f1.text / protein.c3.d, all 41 locales |
| Health sync from one source device | merged 1c0d4f4; needs the firestore.rules deploy and the privacy edit (site/1.9-privacy) before rollout | no new claim; `more.health.d` and `more.sync.d` stay true | 1.9 live with the rules deployed |

## Consequences
- No new pages and no new images: sitemap.xml and design-gate unchanged.
- New home-page items need all 41 locales (`more.*` keys); do them once, after the rows above turn «yes».
- Feature list in llms.txt, llms-full.txt and /press/: unchanged for the same reason.
