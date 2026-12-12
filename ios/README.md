# Asmau for iPhone and iPad

The app for Apple's App Store (Kids category, ages 5 and under). Like the Android app (`../android/`), it is one screen
that opens **https://asmau.org/index.html?app=ios** full-screen, so new games and fixes reach it the moment they
reach the site. The app itself only needs a new version when this folder or the icon changes.

## Getting the app to Apple

GitHub builds it on one of its Macs. Nobody needs a Mac.

1. On GitHub: **Actions → iOS app**. It runs by itself when this folder or `brand/kit/apple` changes on main; to run
   it by hand press **Run workflow**.
2. It builds the app, signs it (Apple's cloud signing, with the App Store Connect key) and sends it to
   **App Store Connect**. About 15 minutes later it shows under **TestFlight**. Its version is the site release it was built with
   (`version.json`), the same number as the Android app in the other stores; the build number goes up with every run.
3. In App Store Connect, pick that build on the app's version page and submit it for review.

Without the key, the run only checks that the app builds (for the simulator) and sends nothing.

### The App Store Connect key (once)

App Store Connect → **Users and Access → Integrations → App Store Connect API → Team Keys**: generate a key with
the **Admin** role (cloud signing needs it). Then, in this repository's **Settings → Secrets and variables →
Actions**, three secrets:

- `APPSTORE_KEY_ID`: the key's ID (10 characters)
- `APPSTORE_ISSUER_ID`: the Issuer ID shown above the list of keys
- `APPSTORE_KEY_P8`: the whole text of the downloaded `AuthKey_<ID>.p8` file

The `.p8` file can be downloaded only once: keep it with the Android release key, never in git. A lost key is not a
disaster (revoke it, make a new one, replace the three secrets): Apple, not the key, holds the app's identity.

## What the app does

- Opens the site in app mode: no donation links or wording (shared/gate.js).
- Links that leave Asmau have already passed the grown-up check on the site; the app opens them in Safari or Mail,
  never inside the app.
- Asks for the microphone only when a parent records a story in their own voice (the words: `Info.plist`).
- Swipe from the left edge goes back a page. The screen stays on; stories play even with the silent switch on.
- Games already opened work without internet: `asmau.org` is an *app-bound domain* (`WKAppBoundDomains`), which is
  what lets the site's service worker run inside an app.
- Storage (the family code, the child's place) is kept across app updates and deleted only with the app
  (scripts/KEEPING.md).

## Never change

- **The bundle id `org.asmau.app`** (Apple team AQMYHP3238). A new id is a new app.
- **The address in `WebViewController.swift`** (`https://asmau.org`). A new address is a new, empty storage.

## The files

- `Asmau/WebViewController.swift`: the app. `Asmau/AppDelegate.swift`: starts it.
- `Asmau/Info.plist`: name, microphone words, app-bound domain, orientations. `Asmau/PrivacyInfo.xcprivacy`: no tracking,
  nothing collected.
- `project.yml`: the Xcode project, made by XcodeGen on GitHub's Mac (the `.xcodeproj` is never committed). The icon
  is copied from `brand/kit/apple/app-store-1024.png` at build time (remake the brand kit, never copy it here).
- `ExportOptions.plist`: how the build is signed and sent.
- `../.github/workflows/ios.yml`: the build on GitHub.
- The store texts: `brand/store/listing.md`.
