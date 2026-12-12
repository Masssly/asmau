# Google Play: the setup, step by step

Where each answer comes from, so Google Play says what `listing.md` says. Google's forms as of November 2026: check
the form itself, and its help text, when filling it in. Console: https://play.google.com/console

## 0. Before anything: the closed test (new personal accounts only)

A personal developer account made after November 2023 must run a **closed test with at least 12 testers who stay
opted in for 14 days in a row** before it may publish to everyone. Start this first: the 14 days are the slowest
part. (An organisation account, which needs a D-U-N-S number, does not have this rule.)

- **Testers:** 12 or more people with a Google account on an Android phone or tablet (not Fire tablets): family,
  friends, colleagues, the native speakers who read the translations. Ask 15 or more, since some forget.
- In the console: **Test and release → Testing → Closed testing → Create track**, add the testers' Gmail addresses
  (or a Google Group), upload the `.aab`, send them the opt-in link. They install from Play and keep it installed.
- Google then asks a few questions about the test (what testers said, what changed) before **Apply for production**.

## 1. Create the app
- **App name:** Asmau: Islamic Kids Games (listing.md, Name)
- **Default language:** English (United Kingdom or United States)
- **App or game:** App. **Free or paid:** Free (cannot be changed later to paid; we never will: CLAUDE.md, Free for ever)

## 2. Store listing
- **Short description (80):** listing.md, Short description
- **Full description (4000):** listing.md, Full description
- **App icon 512×512:** brand/kit/android/play-512.png
- **Feature graphic 1024×500:** brand/kit/android/feature-1024x500.png
- **Phone screenshots:** brand/kit/screens/play-phone/ (1920×1080, all seven)
- **Tablet screenshots (7" and 10"):** brand/kit/screens/play-tablet/ (2560×1440)
- **Category:** Education. **Tags:** education, kids, stories, religion
- **Contact:** the Asmau email address; **website:** https://asmau.org
- **Privacy policy:** https://asmau.org/privacy.html

## 3. App content (Policy → App content)
- **Target audience and content:** ages **5 and under** and **6–8** (listing.md). This puts the app in the
  **Families programme**: it must follow the Families policy. We do: no ads, no SDKs, no analytics, no accounts,
  outside links behind a grown-up check, no data collected from children.
- **Ads:** No, the app contains no ads.
- **App access:** everything works without signing in.
- **Content rating (IARC questionnaire):** category Reference/Education. No violence beyond the stories' own
  events told gently (check the questionnaire's wording on the prophets' stories: Pharaoh's army in the sea,
  Yusuf in the well), no fear, no gambling, no user contact, no shared location, no purchases.
- **Data safety:**
  - Data collected: **none**, if the form's help text agrees on two points (check both before answering):
    1. The optional voice sync: a parent's recordings, **end-to-end encrypted** on the device under a random family
       code. Google's help text says whether end-to-end encrypted data counts as "collected".
    2. The sync Worker's anonymous count (game, voice, country of each download; no IP stored): whether counting a
       country from a request counts as "approximate location".
  - Data encrypted in transit: **yes** (https only). Users can ask for data deletion: **yes** (reset.html, or the
    family code's deletion in the recorder: confirm which before answering).
- **Government app / financial features / health / news:** No.

## 4. Release
- Upload `asmau-<version>-N.aab` from the latest **Actions → Android app** run (android/README.md).
- **Play App Signing:** accept. Google keeps the key that signs the app for phones; our key
  (android/README.md) becomes the *upload key*; if it is ever lost, Google support can reset an upload key.
- Countries: all.
