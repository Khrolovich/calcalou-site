---
title: Privacy Policy for Calcalou Calorie Tracker
permalink: /privacy/
---

# Privacy Policy for Calcalou Calorie Tracker

**Last updated:** 2026-12-21

**Applies to:** Calcalou Calorie Tracker for iOS and Android, version 1.1 and later

## 1. Who we are

Calcalou Calorie Tracker ("Calcalou", "the app", "we", "us") is developed and operated by
Vladimir Khrolovich, an independent developer.

For anything about this policy or your data, write to **support@calcalou.com**. Privacy
requests are answered from the same address.

If you are in the European Economic Area or the United Kingdom, we act as the **data
controller** for the processing described here.

## 2. What this policy covers

This policy describes what the app actually does in versions 1.1 to 1.10: what data it
collects, who it is sent to, why, how long it is kept, and what you can do about it. Where
a later version differs, we say so. Where a feature is optional, we say so. It also
covers our website, calcalou.com (see 3.18).

Calcalou is a calorie-tracking tool, not a medical device. It does not diagnose, treat, or
prevent any condition, and its calorie figures — especially AI photo estimates — are
approximations.

## 3. Data we collect

### 3.1 Account data

When you create an account we process:

- **Email address** — required to sign in. If you use Sign in with Apple and choose "Hide
  My Email", we only ever see Apple's private relay address.
- **Display name** — optional; the name the app calls you by. From version 1.7 it is stored
  with your account and synced, so it comes back when you sign in on another device. If you
  keep the app's default name, it is not stored with your account. If you sign in with Apple
  or Google, the name that account shares may also be kept with your sign-in record in
  Firebase Authentication.
- **Account identifier (user ID)** — assigned by Firebase Authentication.
- **Sign-in method** — email/password, Apple, or Google.
- **Year of birth** — from version 1.5 (see 3.12).

You need an account to use the app. When you first sign in on a device that already holds
a log from version 1.1, that log is added to your account.

We send you a few emails about your account: a welcome, help getting started and a notice
before a free trial ends. Tips and news come only if you turn them on. Every email except
trial notices has an unsubscribe link.

### 3.2 What you log in the app

Your food and activity log: each entry's calories, from version 1.7 its protein, fat and
carbohydrate grams if you or a scan fill them in, an optional free-text note (for
example a food name you typed or that the AI scan recognised), whether it is food eaten
or calories burned (including the automatic daily base-burn entry, if you turn base burn
on), and its date and time; your daily calorie goal and base-burn settings with their
history; from version 1.7 your protein goal (see 3.11), the rings you chose for the main
screen and the water you log; and gamification data (XP and level, longest streak,
achievements, challenge progress).

This data is stored **on your device**. It is also stored in your private area of our
cloud database (Google Cloud Firestore, `users/{your user ID}`).
Security rules restrict that area so that only your own signed-in account can read or
write it.

### 3.3 Food photos and AI recognition (optional; Premium, or a free scan where offered, see 3.15)

If you use the AI photo scan, the photo you take or pick is sent over an encrypted
connection to our server function (Firebase Cloud Functions, region `us-central1`), which
forwards it to third-party AI service providers for analysis. Those providers act as our
processors for this request. The service returns a list of recognised foods with estimated
portions and calories; from version 1.7 it also estimates protein, fat and carbohydrate
grams where it can. You can change these values and you decide what to save.

What happens to the image:

- It is held in memory only for the duration of the request.
- We do **not** store the photo — not in our database, not in file storage, not in logs.
  (A photo you attach to a support request is different: it is stored with that request,
  see 3.6.)
- We do not use your photos to train any model of ours.
- The AI service providers process the request (the photo, or the text described below) as
  our processors. They may process it in any country where they operate, and may keep it for
  up to 90 days for abuse prevention, security and legal compliance; after that it is deleted.

Alongside each scan we store two small records:

- **Usage counter** (`ai_quota`): your user ID, the date and the number of scans that day,
  used to enforce the daily limit of 50 scans. Deleted automatically after 7 days.
- **Technical log** (`ai_recognition_logs`): model name, response time, success or error
  code, and a timestamp. It contains **no user ID and no image**. It is deleted
  automatically by a retention (TTL) policy.
- **Server logs** (Google Cloud Logging): when a scan is refused or fails, the log line may
  hold your user ID and the reason (for example no active subscription, with the entitlement
  names and expiry date) — never the photo or text read from it. They are kept for 30 days
  and are not removed when you delete your account.

From version 1.2 the app asks for your consent before the first photo is sent.

From version 1.5, when you photograph a menu or a nutrition label, the app reads the text
on your device. On iPhone and iPad with Apple Intelligence the estimate is made on the
device too and nothing is sent, unless the device cannot handle that text and you choose to
send it. Otherwise only that text, not the photo, goes to the third-party AI service providers through our server,
as with meal photos.

In version 1.1, if analytics is switched on (see 3.4), the name of the first recognised food
is also sent to Firebase Analytics as an event parameter. From version 1.2 it is not: the
analytics event says whether the scan succeeded and, where relevant, how many free scans are
left and why it failed, but not what was recognised.

From version 1.9 you can also describe a meal in words on the Add Entry screen and ask for
an AI estimate. The same field also searches the food databases as you type (see 3.19), so
a description you type is sent there too, before you ask for an estimate. Only when you tap
the AI estimate does the text, with the app language, go to the third-party AI service
providers through our server, after the same consent as for photos. Our server does not keep
that text after the request, and it is not written to our logs. If you save the result, the
description is saved as the entry's note in your diary, like any note. The usage counter, technical log and server
logs above apply to these requests too. Adults signed in with an account who have no Premium
get a few free text estimates in any rolling 24 hours (currently 3), where Premium is offered;
the request then also carries your store country, as described in 3.15. For this limit our
server keeps one record per account (`text_estimates`): your account ID and the times of your
recent estimates and attempts, never the text. It expires 24 hours after your last estimate
or attempt (Google then removes expired records, usually within a further 24 hours), and it
is deleted with your account.

### 3.4 Usage analytics (optional, off unless you allow it)

We ask for analytics consent in the app on first use, and you can change the answer at any
time in Profile → Usage analytics. When enabled, Firebase Analytics (Google) receives
events such as screen views, features used, entries added, subscription and onboarding
steps, together with an app instance identifier, device model, OS version, app version and
coarse (country-level) location derived from IP. Your account user ID is attached to these
events while analytics is enabled. When analytics is disabled, no such events are sent.
From version 1.2 the analytics SDK stays switched off from the first launch until you
answer the consent question.

From version 1.7 analytics does not collect an advertising identifier: on iOS the analytics
library is built without IDFA support, and on Android it does not read the Advertising ID.
Google's advertising consent signals for analytics (ad storage, ad user data and ad
personalisation) are set to denied.

### 3.5 Crash and stability reports

Crash and error reports are collected by Firebase Crashlytics (Google) in released
versions of the app so that we can fix crashes. A report contains the error and stack
trace, device model, OS and app version, and a Crashlytics installation identifier. It
does not contain your food log or your photos.

From version 1.9 crashes are reported only after you allow usage analytics (3.4), and
reporting stops when you switch it off; if you decline, reports stored on the device are
deleted unsent. A crash from an earlier version may still be sent the first time 1.9 starts.

Please note: in versions 1.1 to 1.3 crash reporting is **not** governed by the analytics switch —
it is active in the released app. If you would rather it were not, write to
support@calcalou.com and we will remove the reports associated with your installation.

### 3.6 Support requests and reports about AI results (version 1.2)

You can write to us from the app (Profile → Contact support). On Android, every AI photo
result also has "Report a problem with this result"; the iOS app does not have this button
yet. When you send either, we receive your message, your
account user ID, the email address you give us (or your account's), the app version and
build, your device's operating system and version, the app language, whether you have
Premium, the last error code the app recorded, and — only if you tick the box — the photo.
A report about an AI result also carries that result: the recognised foods, the total
calories and the model's confidence.

The request — the photo included, if you attached one — is stored in our cloud database
(`support_requests`), where we read it; the request itself is not forwarded by email. When
a support request arrives, a short alert (time, platform, app version, whether you have
Premium; no message, name or account ID) is emailed to our support inbox through Resend.
We use the request only to answer you (by email, from support@calcalou.com) and fix the
problem. It is deleted when you delete your account; you can ask us at any time to delete
it sooner.

If the app cannot save the request to our database, it opens your own mail app instead,
with the message and the same technical details prefilled and no photo. That mail goes
through your own email provider, and nothing is stored in our database.

### 3.7 Notifications

Daily reminders are scheduled on your device and need the notification permission. Each
time the app starts it also registers with Firebase Cloud Messaging (Google), which issues
a **device push token** whether or not you allow notifications — the permission only
controls whether the device displays notices. The token identifies a device installation,
not you by name; it stays with Google and the app, is not sent to our own servers, and the
app currently sends no push messages.

### 3.8 Advertising

**From version 1.7.** The app shows ads only to people who do not have Premium, are 18 or
older by the year of birth from the age check (3.12), and have used the app for a while:
currently at least 7 days since installing it and 7 days with an entry you added to the
diary. The app decides this on your device; until then it does not initialise Google's ad
software, request ads or show Google's consent form. The ads are small banners supplied by **Google AdMob**, shown only on the
Profile screen. Subscribers see no ads and no ad requests are made for them.

The app does not ask for permission to track you (App Tracking Transparency, ATT) and does not
track you across other companies' apps and websites. Every ad request asks Google for
**non-personalised** ads, so the ads are not chosen from your past activity or a profile
of you.

Non-personalised ads still use some data. To deliver ads, limit how often you see the same
ad, count and report views and taps, and detect fraud and abuse, Google's ad software
processes identifiers for your device or app installation (on Android this includes the
device's Advertising ID), your IP address and the approximate location derived from it,
device and app information, and data about ad views and taps. Google is an independent
controller for this processing; see Google's own notice at
[https://business.safety.google/privacy/](https://business.safety.google/privacy/).

Your food entries, photos, weight, Health data, goals and account details are **never**
shared with advertisers.

**Consent (EEA, UK and regulated US states).** Where it is required, the app shows Google's
consent form (UMP) before the first ad request. Ads stay non-personalised whatever you
choose; if your choice does not allow ads to be requested, the app requests none. Where the
form applies, you can reopen it at any time from Profile → Ad Privacy Options.

**If you allowed tracking in an earlier version (iOS).** iOS keeps that choice after the
update. Calcalou no longer asks for it and its ad requests stay non-personalised, but
Google's ad software may still read your device's advertising identifier (IDFA) for the
purposes above. You can switch it off in iOS Settings → Privacy & Security → Tracking.

**Versions up to 1.6.** After the first few days the app shows banner ads unless you have
Premium (in versions 1.4 to 1.6 currently on the Progress and Profile screens). AdMob
receives your device's advertising identifier (IDFA on iOS, Advertising ID on Android), IP
address, device and app information, and data about ad views and taps. Where required, the app shows Google's
consent form, and your choice decides whether ads are personalised. On iOS the app shows
the "Allow app to track" prompt: if you **allow**, the IDFA may be used for personalised
advertising and ad attribution; if you **decline**, no IDFA is available and ads are
non-personalised. You can change this later in iOS Settings → Privacy & Security →
Tracking. Subscribers see no ads.

### 3.9 Subscriptions and purchases

Subscriptions are sold by **Apple** (App Store) or **Google** (Play Store). They collect
the payment; we never see your card number or billing address.

We use **RevenueCat, Inc.** to check whether a subscription is active. RevenueCat receives
your account user ID, the product purchased, the purchase and renewal or expiry dates, the
store receipt and basic device and country data. While usage analytics is switched on (3.4),
the app also gives RevenueCat its Firebase Analytics app instance identifier and the install
source and campaign (3.18), so subscription events can be matched with analytics. Our server also asks RevenueCat whether
your account has an active subscription before it accepts an AI scan.

Our server also sends your account ID to RevenueCat to give Premium days earned through
invites. On iOS, RevenueCat also collects Apple's Ads attribution token so installs from
Apple Ads campaigns can be counted (no tracking permission is needed for this basic data).

### 3.10 Remote configuration

The app fetches feature settings from Firebase Remote Config. This request carries app
instance and device information handled by Google as described in the Firebase
documentation.

### 3.11 Apple Health and Health Connect (version 1.3 and later)

Versions 1.1 and 1.2 do not use Apple Health or Health Connect. From version 1.3 the app can
connect to Apple Health on iOS and to Health Connect on Android. It is off until you turn it
on in **Profile**, and the app works the same without it. With your permission it:

- **writes** one entry per day to Apple Health ("Dietary Energy") or Health Connect
  ("Nutrition"): the total calories you logged in Calcalou that day, so other health apps can
  see it;
- **reads** the calories you burned: active calories ("Active Energy" / "Active calories
  burned") and, from version 1.8, if you choose to count them, resting calories and related
  energy data such as "Resting Energy", "Total calories burned" and "Basal metabolic rate". It
  uses them to show the calories you burned on the main screen and count them towards your
  day. The daily figures are kept on your device for up to 90 days, so a finished day keeps its value,
  and are cleared when you turn the connection off. From version 1.9, health and fitness data you
  choose to sync is stored in your account to show it on your other devices: if you agree when
  you turn the connection on, the one device where it is on (only one at a time) stores its daily
  totals (active and resting calories per day, the time of the last update and the kind of
  device, for example "iPhone") in your Calcalou account, together with a randomly generated
  installation identifier, the consent time and version, the sync time, and an estimate of the day's resting
  calories. Individual samples, workouts and your weight are not uploaded. The synced totals, the
  installation identifier and the sync time are kept in your account until you turn the
  connection off on any of your devices or delete your account; they are deleted then. The
  consent time and version, and the installation identifier of the last syncing device, stay
  in your account as a record of your choice until you delete your account. Whether a
  day met your goal can depend on them, and the streaks, achievements and challenges built
  from those days sync with your account (3.2);
- **reads** your most recent weight from the last 30 days ("Weight" / "Body Mass"), to
  pre-fill the weight field of the base-burn calculator and, from version 1.7, to calculate
  your protein goal. In the calculator you confirm or change the weight, and only the
  calculated result you save is kept; it syncs with your account (3.2).

**Your protein goal (version 1.7).** When you use a protein goal and a recent weight is
available, the goal is calculated from it in grams per kilogram of body weight, and it is
recalculated from your latest weight each time you open the protein goal page. We do not
upload the raw weight record or its date. We save your protein goal (grams per day, grams
per kilogram and how the goal was set) with your account in our cloud database, so it syncs
across your devices. These values can reveal your approximate weight. If you enter your own
goal instead (protein goal page → Enter my own), it replaces the weight-based one.

No value read from Apple Health or Health Connect, and no goal calculated from your weight,
is sent to any third party for its own use, included in crash reports, AI requests or
advertising, sold, or used to build a profile of you. With usage analytics on (3.4),
analytics records only whether the connection is on, whether you allowed access and
technical errors, never the values.

Calcalou's use of information received from Health Connect adheres to the
[Health Connect Permissions policy](https://support.google.com/googleplay/android-developer/answer/9888170),
including the Limited Use requirements.

You can withdraw access at any time: turn the switch off in Profile, or remove Calcalou's
access in the Health Connect app (App permissions → Calcalou) or in iOS Settings → Health →
Data Access & Devices → Calcalou. Entries Calcalou has already written stay in Apple Health or
Health Connect until you delete them there; deleting your Calcalou account does not remove
them. A protein goal already saved stays with your account until you change it or delete
your account.

### 3.12 Age check and minimum age (version 1.5 and later)

Calcalou is for people aged 13 or older. Where the law sets a higher age for processing
personal data without a parent's consent, that age is the minimum: 14 in Austria,
Bulgaria, Cyprus, Italy, Lithuania and Spain; 15 in Czechia, France, Greece and Slovenia;
16 in Croatia, Germany, Hungary, Ireland, Liechtenstein, Luxembourg, Malta, the
Netherlands, Poland, Romania and Slovakia. We take the country of your App Store or Google
Play account, your device region if that is not available, and 16 if neither is. We may
change this list when the law changes.

The first time you sign in with version 1.5 the app asks for your date of birth. The check
runs on your phone; the full date is not sent to us and is not stored. If you are old
enough, we store your **year of birth** and the result of the check (passed, the minimum
age that applied, the country, and when) in your account. We use the year to check your
age, to pre-fill your age in the base-burn calculator and, from version 1.7, to show ads
only to adults (3.8).

If you are below the minimum age: when you are signing up, the account is deleted straight
away and nothing from the age step is kept (if that deletion fails, the next rule
applies). If you already had an account, we store the result of the check without a year
of birth, tell you why, and let you correct the date once. Your diary stays available for
30 days so you can export or delete it; after that the account and all its data are
deleted automatically. You can delete it sooner in the app or by writing to
support@calcalou.com.

The check relies on what you tell us; we do not verify your identity. Legal basis: our
legitimate interest in complying with children's data rules (Art. 6(1)(f)); for the
calculator, the contract (Art. 6(1)(b)); for showing ads only to adults, our legitimate
interest in not showing ads to minors (Art. 6(1)(f)).

### 3.13 Invites (version 1.5 and later)

Every account has an invite code and link (calcalou.com/i/ followed by the code) under
Profile → Invite friends. When a friend enters your code, our server stores a record that
links the two accounts: the code, both account IDs, the date and whether the reward was
given. To decide the reward it counts the days on which your friend logged food; that
count is never shown to you.

**What the other person sees.** You see that a friend joined, the date, and whether you
both got the reward. You never see their email, food, goals or progress, and you see their
first name only if they choose to show it. Your friend sees your first name only if you
switch on "Show my first name" (off by default). While it is on, everyone who uses your
code sees that name, including someone who finds a link you posted publicly. Names are
short (up to 20 letters). Your friend can likewise choose to show you their first name.
Either of you can turn it off at any time (Profile → Invite friends or Profile → Privacy);
the name disappears from the other screen right away. The reward never depends on showing
a name. Legal basis: your consent (Art. 6(1)(a)); for the invite record and reward, the
contract and our interest in preventing abuse (Art. 6(1)(b), (f)).

**Reading invite links.** On iPhone the app reads the clipboard only when you tap the
system Paste button. On Android it reads the Google Play install referrer once after
install and keeps the invite code and the campaign values in it (3.18).

**Rewards.** When a friend logs food on 3 different days within 14 days, you both get 7
days of Premium through RevenueCat. An inviter can earn at most 3 rewards a day and 10
Premium rewards a year. We may refuse invites that look abusive (your own code, several
accounts).

**If you delete your account**, your code is deleted and invite records no longer carry
your account ID. The other person keeps their row (shown as "Deleted account") and rewards
already given stay. A name you shared is erased.

### 3.14 Barcode scanning and Open Food Facts (version 1.5 and later)

When you scan a barcode or type its number, the app sends the number to Open Food Facts
(world.openfoodfacts.org), a community food database run by a French non-profit, to look
up the product's name and nutrition. Open Food Facts receives the barcode, your IP address
and our app name and version; it does not receive your account ID or your diary. It is an
independent controller; see
[https://world.openfoodfacts.org/privacy](https://world.openfoodfacts.org/privacy).
Product data is from Open Food Facts contributors under the Open Database Licence (ODbL).
The camera image is processed on your device and never uploaded (on Android with Google's
ML Kit libraries, also used to read menu and label text as described in 3.3; they may send
technical diagnostics such as device model, OS and app version to Google). We do not keep
the barcodes you look up; if you log the product, it is saved as a normal diary entry.

### 3.15 Free scans

Where free Photo AI scans are offered (3 per account), our server keeps one record per
account: your account ID, how many free scans you used and when it was created. It is
deleted with your account.

From version 1.7, while free scans are offered to you, an AI scan request also carries the
country of your App Store or Google Play account, because free scans and Premium are not
offered in some countries. Our server uses it only for that check and does not store it.
The app keeps the last known country on your device.

### 3.16 Device checks (App Check)

To make sure our servers answer only the genuine app, version 1.5 asks Apple (App Attest)
or Google (Play Integrity), through Firebase App Check, to confirm that a request comes
from the real app on a real device. The resulting short-lived token is sent with requests
for invites and free scans. It vouches for the app, not for you, and is not used for
advertising. Legal basis: security, legitimate interests (Art. 6(1)(f)).

### 3.17 Children

Calcalou is not for children below the minimum age in 3.12. If you believe a child has
given us data, write to support@calcalou.com and we will delete it.

### 3.18 Our website, calcalou.com

The website has no accounts and sets no cookies of its own.

- **Hosting.** The site is served by GitHub Pages (GitHub, Inc.). Like any web server, it
  receives your IP address and browser details in order to deliver the pages.
- **Visit statistics.** On the home, calculator and food pages, our `/go/` links and a few
  other pages, we count visits with Cloudflare Web Analytics, which Cloudflare describes as
  working without cookies or other storage on your device. It shows us, as totals, which pages
  are viewed, which website a visit came from (the referrer your browser sends), and visitors'
  countries, device types and browsers. What Cloudflare collects and keeps is described in its
  [Web Analytics information](https://www.cloudflare.com/web-analytics/) and
  [privacy policy](https://www.cloudflare.com/privacypolicy/).
- **Links in our profiles.** Links such as `calcalou-go.web.app/go/ig` are answered by Firebase
  Hosting (Google), which receives your IP address and browser details in order to answer and
  sends you on to the matching page on calcalou.com. From these requests we keep only a running
  count of clicks per link; the request records themselves, including IP addresses, are not
  stored. On calcalou.com the page then sends a phone on to its app store. The choice of store
  is made in your browser from its user-agent string; nothing is stored on your device.
- **Store buttons.** The App Store and Google Play links carry a campaign token naming the
  page or channel (for example `web-calc-en`), so Apple and Google can report to us how many
  store visits and installs each page brought, as totals. If you install from Google Play,
  the same values reach the app as the install referrer; the app reads an invite code and these
  campaign values from it (3.13). Firebase Analytics and RevenueCat (3.9) receive the campaign values
  only while usage analytics is switched on (3.4), and from version 1.10 the campaign name of an invite is
  also kept on your device to open the matching in-app event.
- **Videos.** Pages that show one of our short videos load its preview image from Google's
  YouTube image server (`i.ytimg.com`), so Google receives your IP address and browser
  details when the page opens. The player itself loads from `youtube-nocookie.com` only when
  you tap play.

Legal basis: legitimate interests (Art. 6(1)(f)) — delivering the site and knowing which
pages and channels bring visitors.

### 3.19 Food search (version 1.9 and later)

When you type in the food field of the Add Entry screen (a food name or a meal description),
or pick a suggested spelling, the app sends the text, after a short pause and once it has at
least three characters, with the app language to our server function (Firebase Cloud
Functions, region `us-central1`). Our server looks the text up in Open Food Facts
(search.openfoodfacts.org, see 3.14), which receives the search text, the language and our
app name and version, and in its own copy of FoodData Central, a public food database of the
U.S. Department of Agriculture, so USDA receives nothing. When our server makes the search,
Open Food Facts does not receive your account ID, your IP address or your diary. Open Food
Facts is an independent controller of what it receives; see
[https://world.openfoodfacts.org/privacy](https://world.openfoodfacts.org/privacy).

To answer the same search faster, our server keeps the results under a one-way hash of the
language and the search text, without any account ID; they are reused for up to 30 days (one day for a search that found
nothing) and deleted after 90 days. To prevent
abuse it counts searches per account under a one-way hash of your account ID; these counters
expire after one minute. Google removes expired records, usually within a further 24 hours.
The search text is not written to our logs. The app also keeps the results of up to 100
recent searches, with their search text, on your device to show them faster; results older
than 7 days are not shown, and this cache is removed when newer searches replace it or when
you remove the app. If you log a food you found, it is saved as a normal diary entry. Legal
basis: performance of a contract (Art. 6(1)(b)); the search is made only when you type or pick
a suggested spelling.

From version 1.10, if the search on our server fails or times out while your device is online, the
app asks Open Food Facts directly (search.openfoodfacts.org), as it does for barcodes
(3.14), at most 10 times a minute. Open Food Facts then receives the search text, the app
language, your IP address and our app name and version, but not your account ID or your
diary. Also from version 1.10, if usage analytics is switched on (3.4) and the food databases
return nothing for a search, its text is sent to Firebase Analytics with that event, so we can
add the missing foods: in lower case, at most 40 characters, and only if it has up to three
words with no number, link or email address and none of a list of unit and amount words. No
text is sent when our server did not answer or your device was offline; it is sent when our
server answered with nothing, even if Open Food Facts was unavailable to it.

## 4. Why we process this data, and on what legal basis

For users in the EEA and the UK, the GDPR requires us to name a legal basis for each
purpose:

| Purpose | Data | Legal basis (GDPR Art. 6) |
|---|---|---|
| Create and run your account, sync your log across devices | Account data, your log and goals (3.2, 3.11) | Performance of a contract (Art. 6(1)(b)) |
| Recognise food in a photo you submit, or estimate a meal you describe | Photo (or the text read from a menu or label), or the meal description you typed (3.3), locale | Performance of a contract (Art. 6(1)(b)), for the subscription feature and for a free scan or free text estimate you request; the photo or text is only ever sent at your request |
| Enforce the daily scan limit and the free text-estimate limit, prevent abuse, keep the service secure | Usage counter, technical log, text-estimate record (3.3), hashed search counters (3.19) | Legitimate interests (Art. 6(1)(f)) — running the service sustainably |
| Manage your subscription and restore purchases | Purchase data | Performance of a contract (Art. 6(1)(b)) |
| Usage analytics | Analytics events | Consent (Art. 6(1)(a)) — the in-app switch |
| Personalised advertising (versions up to 1.6 only) | Advertising identifier, ad interactions | Consent (Art. 6(1)(a)) — the UMP form and, on iOS, ATT |
| Non-personalised advertising | Limited device and ad data | Legitimate interests (Art. 6(1)(f)) — funding a free app |
| Crash and stability reports | Diagnostic data | Legitimate interests (Art. 6(1)(f)) — keeping the app working; from 1.9 consent (Art. 6(1)(a)) — the in-app switch |
| Answering a support request or a report about an AI result | The request described in 3.6 | Performance of a contract (Art. 6(1)(b)); the optional photo only because you attached it |
| Keeping push delivery possible | Device push token | Legitimate interests (Art. 6(1)(f)); showing notices and reminders needs the OS notification permission |
| Check your age and keep Calcalou for people old enough; from version 1.7, show ads only to adults | Year of birth, age-check result (3.12) | Legitimate interests (Art. 6(1)(f)) — complying with children's data rules and not showing ads to minors; for the base-burn calculator, performance of a contract (Art. 6(1)(b)) |
| Invites and rewards | Invite code, invite records, optional first name (3.13) | Performance of a contract and legitimate interests (Art. 6(1)(b), (f)) — preventing abuse; consent (Art. 6(1)(a)) for showing a first name |
| Look up a barcode | Barcode number, IP address (3.14) | Performance of a contract (Art. 6(1)(b)) — the lookup is only made at your request |
| Search the food databases | Search text, app language (3.19) | Performance of a contract (Art. 6(1)(b)) — the search is only made at your request |
| Confirm that requests come from the genuine app | Device-check token (3.16) | Legitimate interests (Art. 6(1)(f)) — keeping the service secure |
| Deliver the website and count visits | IP address and browser details, visit statistics, campaign tokens (3.18) | Legitimate interests (Art. 6(1)(f)) — running the site and knowing which pages and channels bring visitors |

We do not sell your personal data, and we do not "share" it for cross-context behavioural
advertising in the sense of US state privacy laws other than through the AdMob processing
described in 3.8. From version 1.7 every ad request is non-personalised; in earlier versions
you control personalisation through the consent form and, on iOS, ATT.

## 5. Who your data is sent to

| Recipient | What they receive | Role | Where |
|---|---|---|---|
| Google (Firebase Authentication, Firestore, Cloud Functions, Remote Config, Cloud Messaging) | Account data, your synced log and goals, AI scan requests, food searches | Processor | United States (`us-central1`) |
| Third-party AI service providers | Food photos, text read from a menu or label, or a meal description you typed, submitted for recognition | Processor | United States and other countries where they operate |
| Google (Firebase Analytics, Crashlytics) | Analytics events, crash reports | Processor | United States |
| Google (AdMob) | Device or installation identifiers (on Android including the Advertising ID), IP address and approximate location, device and app information, ad interaction data (3.8) | Independent controller | United States |
| RevenueCat, Inc. | Subscription status and receipts; with usage analytics on, the Firebase Analytics app instance identifier and install source and campaign (3.9) | Processor | United States |
| Cloudflare, Inc. (Email Routing) | Anything you email to support@calcalou.com, passed on to our inbox | Processor | United States |
| Cloudflare, Inc. (Web Analytics) | Visits to calcalou.com: page, referring site or campaign, country, device type and browser | Processor | United States |
| Google (Firebase Hosting) | IP address and browser details when you open one of our `/go/` profile links; we keep only click counts per link | Processor | United States |
| GitHub, Inc. (GitHub Pages) | IP address and browser details when you open calcalou.com | Hosting provider; see GitHub's privacy statement | United States |
| Google (YouTube) | IP address and browser details when a page shows a video preview, and when you play a video | Independent controller | United States |
| Google (Gmail) | Our email replies to you, and anything you email us | Processor | United States |
| Apple / Google Play | Your payment; we receive only the subscription status | Independent controllers | Per their own policies |
| Open Food Facts | Barcode you look up, IP address, app name and version (3.14); from 1.9, food search text, language and app name and version, sent by our server (3.19); from 1.10, the same with your IP address, sent by the app when our server does not answer (3.19) | Independent controller | France |
| Resend | Emails we send you (account and trial notices, tips if you allow them): your email address, language and the email content; support alerts to our own inbox, with no personal content | Processor | United States |
| Apple (App Attest) and Google (Play Integrity), via Firebase App Check | Attestation data about the app and device | Independent controllers | Per their own policies |

Beyond this, we disclose data only where the law requires it.

## 6. International transfers

The services above process data in the United States; third-party AI service providers may
also process it in other countries where they operate. Where data is transferred out of the
EEA or the UK, the transfer relies on the European Commission's Standard Contractual
Clauses (and the UK Addendum) as incorporated in our agreements with those providers. You
can ask us for details at support@calcalou.com.

## 7. How long we keep data

| Data | Retention |
|---|---|
| Account and synced log | Until you delete your account (see section 9) |
| Local data on your device | Until you delete it in the app or remove the app |
| Calories burned read from Apple Health or Health Connect (active and resting calories, total calories burned, basal metabolic rate) | On your device, up to 90 days. From 1.9, if you agreed: the daily totals of the syncing device also in your account, kept until you turn the connection off or delete your account |
| Weight read from Apple Health or Health Connect | Not stored: used on the device to pre-fill the calculator or calculate your protein goal, then discarded |
| Protein goal (grams per day, grams per kilogram, how it was set) | Until you change it or delete your account |
| Food photos, menu or label text and typed meal descriptions sent for AI recognition | Not stored by us — held in memory for the duration of the recognition request only; the AI service providers may keep them for up to 90 days (see 3.3) |
| AI usage counter (`ai_quota`) | 7 days, then deleted automatically |
| AI technical log (`ai_recognition_logs`) | Deleted automatically by a retention policy; contains no user identifier |
| Server logs of refused or failed scans | 30 days (Google Cloud Logging) |
| Analytics events | Per Firebase Analytics retention settings (currently up to 14 months) |
| Crash reports | Per Crashlytics retention (currently up to 90 days) |
| Website visit statistics | Per Cloudflare Web Analytics retention (3.18) |
| Support requests and AI-result reports, an attached photo included | Until you delete your account, or sooner on request |
| Year of birth and age-check result | Until you delete your account |
| Under-age refusal marker (account ID, date) | Until the automatic deletion completes |
| Invite records | Kept without your account ID after you delete your account |
| Free-scan record | Until you delete your account |
| Free text-estimate record (`text_estimates`) | Expires 24 hours after your last estimate or attempt, removed usually within a further 24 hours; deleted with your account |
| Food search results cache on our server (no account ID) | Reused for up to 30 days, deleted after 90 days, removed usually within a further 24 hours |
| Recent food searches on your device (up to 100) | Until replaced by newer searches or you remove the app; not shown after 7 days |
| Food search counters (hashed account ID) | Expire after 1 minute, removed usually within a further 24 hours |
| Server logs that carry an account ID (reward-grant failures, Premium checks, failed automatic deletions of under-age accounts) | 30 days |
| Subscription records | Kept by RevenueCat and the stores for as long as required for billing and tax purposes |

## 8. Security

Everything the app sends travels over TLS. Your synced data sits in Google Cloud
Firestore, encrypted at rest, behind security rules that allow access only to your own
signed-in account. The AI recognition endpoint requires a signed-in account and an active
subscription, or a free scan where offered (3.15). Our API keys are held as server-side secrets and never ship in the app.

No system is perfectly secure, so we cannot guarantee absolute security — but we do not
ask for more data than the app needs.

## 9. Deleting your account and your data

**In the app:** Profile → Delete Account. This deletes your entries, settings and goals, your display name, achievements,
gamification progress and your support requests (photos included) from our database, deletes your account from Firebase
Authentication, and clears the data held on the device, except the recent food searches described in 3.19. Deleting your account also deletes
your year of birth and age check, your free-scan and free text-estimate records and your invite code, and detaches
your invite records as described in 3.13. For security, you may be asked to sign in again
first. The action cannot be undone. If our deletion service cannot be
reached, the app still removes your account and the data above, but your support requests
stay in our database until you ask us to delete them, and a free text-estimate record stays
until it expires (3.3).

Deleting your account does not delete data held by these processors under their own
retention: the purchase record at RevenueCat (3.9 and section 7) and analytics events
already sent to Firebase Analytics (3.4).

**By email:** write to [support@calcalou.com](mailto:support@calcalou.com?subject=Delete%20my%20Calcalou%20account)
from the address on the account. We complete deletions within 30 days.

Deleting the app alone does not delete synced data — use Delete Account.

## 10. Your rights

Wherever you live, you can ask us to give you a copy of your data, correct it, or delete
it, and you can withdraw a consent you gave.

If you are in the EEA or the UK, the GDPR gives you the rights of access (Art. 15),
rectification (Art. 16), erasure (Art. 17), restriction (Art. 18), data portability
(Art. 20) and objection to processing based on legitimate interests (Art. 21), as well as
the right to withdraw consent at any time without affecting processing already carried out.

To exercise any of these, write to **support@calcalou.com**. We reply within one month. You
also have the right to complain to your national data protection authority.

If you are in California, you may request access to, deletion of, or correction of your
personal information, and you will not be treated differently for exercising those rights.
We do not sell personal information.

The fastest ways to act yourself:

- **Analytics:** Profile → Usage analytics
- **Ad consent:** Profile → Ad Privacy Options (where Google's consent form applies)
- **iOS tracking (a permission given to version 1.6 or earlier):** Settings → Privacy & Security → Tracking
- **Notifications:** your device's notification settings
- **Everything:** Profile → Delete Account

## 11. Changes to this policy

We will update this page when the app changes, and the "Last updated" date at the top will
change with it. Material changes will also be announced in the app or by email.

## 12. Contact

**Email:** [support@calcalou.com](mailto:support@calcalou.com)

**Support:** [Calcalou Support](/support/)
