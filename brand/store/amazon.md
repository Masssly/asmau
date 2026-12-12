# Amazon Appstore: the form, field by field

Where each answer comes from, so the Amazon listing says what `listing.md` says. Amazon's fields and limits as of
November 2026: check the form itself when submitting. Console: https://developer.amazon.com/apps-and-games/console

## App information
- **App title:** Asmau: Islamic Kids Games (listing.md, Name)
- **App SKU:** org.asmau.app (only we see it)
- **Category:** Education (Amazon may offer a Kids sub-category: choose it)
- **Customer support email:** the Asmau address (on asmau.org); **website:** https://asmau.org
- **Privacy policy URL:** https://asmau.org/privacy.html

## Availability and pricing
- **Price:** free, every country. **In-app purchases:** none. **Ads:** none.

## Description
- **Short description:** listing.md, Short description
- **Long description:** listing.md, Full description (fits 4000)
- **Product feature bullets:** from HOW IT WORKS and SAFE FOR CHILDREN in listing.md, for example:
  - Every page read aloud, so children who cannot read yet can follow
  - A picture for every page and little games in every story
  - Told from the Qur'an and the classical commentaries; a note for parents on every chapter
  - Parents can record the stories in their own voice
  - Free: no adverts, no in-app purchases, no accounts, no tracking
- **Keywords:** listing.md, Keywords

## Images
- **Small icon 114×114:** brand/kit/amazon/appstore-114.png
- **Large icon 512×512:** brand/kit/android/play-512.png
- **Screenshots (3–10):** brand/kit/screens/play-phone/ (1920×1080, all seven)
- **Promotional image 1024×500:** brand/kit/android/feature-1024x500.png

## Content rating
- No violence, no ads, no purchases, no user-to-user contact, no location. The app does not collect personal
  information (listing.md, Privacy answers): the optional voice sync stores a parent's recordings encrypted, under a
  random family code.
- **Directed at children under 13: yes.** Ages 1½ to 9 (listing.md).

## Binary
- Upload `asmau-<version>-N.apk` from the latest **Actions → Android app** run (android/README.md).
- Devices: all Fire tablets and Android phones and tablets. Not Fire TV (it is touch only).
- Language: English (the app offers more inside, under For parents → Language).
- **DRM:** no (the app is free and the site is open).

## Review notes (to Amazon's testers)
The app is the Asmau website (https://asmau.org) in app mode: no donation links, no outside links without a
grown-up check (a sum written in words). No account is needed. The microphone is used only when a parent chooses to
record a story in their own voice.
