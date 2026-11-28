# Asmau for Android

The Android app for the stores: Amazon Appstore (Fire tablets) first, then Google Play and Huawei AppGallery.
It is one small screen that opens **https://asmau.org/index.html?app=android** full-screen. Everything else
is the website, so the games, stories and fixes reach the app the moment they reach the site. The app itself only
needs a new version when this folder or the icons change.

## Getting the app file

GitHub builds it. You never need to build anything on a computer.

1. On GitHub: **Actions → Android app**. It runs by itself when this folder or `brand/kit/android` changes;
   to run it by hand press **Run workflow**.
2. Open the finished run and download **asmau-android-N** under *Artifacts*. It holds:
   - `asmau-<version>-N.apk`: for the **Amazon Appstore** and Huawei (and for installing on a tablet by hand)
   - `asmau-<version>-N.aab`: for **Google Play**
3. **The version is the site release** it was built with (`version.json`, for example 2026.11.103), so the app has
   the same number in every store, and the site's footer shows it in the app ("Version 2026.11.103 · App 2026.11.103").
   The build number N (Android's versionCode) goes up with every run, as the stores require. The iPhone app
   (`../ios/`) takes its version the same way.

## What the app does

- Opens the site in app mode: no donation links or wording (shared/gate.js).
- Links that leave Asmau have already passed the grown-up check on the site; the app then opens them in the
  device's browser, never inside the app.
- Asks for the microphone only when a parent records a story in their own voice.
- The Back button goes back a page. Screen stays on while a story plays.
- Games already opened work without internet (the site's service worker).

## Why a WebView, not a Trusted Web Activity (owner, 28 November 2026)

A Trusted Web Activity needs Chrome. Fire tablets have no Chrome, and Amazon Kids profiles have no browser at
all. A WebView (on Fire tablets Amazon's own Chromium WebView) works everywhere, so one app serves every store.
The app keeps its own storage, like the iPhone app: see scripts/KEEPING.md.

## Never change

- **The package name `org.asmau.app`.** A new name is a new app: families would lose everything on the device.
- **The address in `MainActivity.java`** (`https://asmau.org`). A new address is a new, empty storage.
- **The release key.** Every update must be signed with the same key, or the stores refuse it.
  - On GitHub: the repository secrets `ANDROID_KEYSTORE_BASE64` and `ANDROID_KEYSTORE_PASSWORD`
    (Settings → Secrets and variables → Actions). They can be replaced, never read back.
  - The original: `asmau-release.jks` and `asmau-release-password.txt` on the owner's computer
    (~/scripts/website-to-android-app/keys/). **Keep a second copy somewhere safe** (a USB stick, a password
    manager). Never commit it: `.gitignore` refuses `*.jks`.

## The files

- `app/src/main/java/org/asmau/app/MainActivity.java`: the app.
- `app/src/main/AndroidManifest.xml`: name, icon, permissions.
- `app/build.gradle.kts`: version numbers, signing; it takes the icons from `brand/kit/android` (never copy them
  here by hand; remake the brand kit instead).
- `../.github/workflows/android.yml`: the build on GitHub.
- The store texts: `brand/store/listing.md`; the forms, field by field: `brand/store/amazon.md`, `brand/store/google-play.md`.

## Building on a computer (only if ever needed)

Java 21, Gradle 8.14 and the Android SDK, then in this folder:

```
ASMAU_KEYSTORE=~/scripts/website-to-android-app/keys/asmau-release.jks \
ASMAU_KEYSTORE_PASSWORD=$(cat ~/scripts/website-to-android-app/keys/asmau-release-password.txt) \
gradle assembleRelease
```
