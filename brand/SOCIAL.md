# Asmau on social media

The accounts, what each one says, and the launch posts. Pictures: `brand/kit/social/` (made by `brand/src/social.js`;
never hand-edit, change the script and run it). Every picture is also at `https://asmau.org/brand/kit/social/<file>`.
How we talk: brand/PITCH.md (free for ever; your own voice; whole stories with sources). Plain, warm, short, British
spelling. Never post a picture of the Prophet ﷺ (there are none) and never a child's real photo.

## Who we talk to

Parents, grandparents, teachers and mosques: not children. Children play on asmau.org; the accounts are for the
grown-ups who choose what children play.

## Accounts (decided 18 November 2026; updated 19 December 2026)

The links on the site (the footer row and asmau.org/follow.html) are made from `brand/socials.json`: a new channel is one
line there, then `python3 scripts/socials.py`. Only list a channel there once its account is live.

| Platform | Why | Name | Sign-up email |
|---|---|---|---|
| Instagram | parents, short posts and reels | Asmau, @asmaugames (on the site since 12 December 2026); **Creator account, connected in Metricool 19 December 2026** (via Instagram login) | hello@asmau.org |
| YouTube | story trailers, the soundtrack | Asmau, @asmaugames | (a brand channel under a Google account) |
| TikTok | short clips of the games | Asmau, @asmaugames (on the site since 20 November 2026) | hello@asmau.org |
| Pinterest | parents saving ideas: pictures from the stories, later printable colouring and activity sheets | Asmau, asmaugames (business account, made 19 December 2026; imprint: asmau.org/impressum.html) | (made by the owner) |
| Bluesky | short news for parents, teachers and scholars | Asmau, @asmaugames.bsky.social (made 19 December 2026) | (made by the owner) |
| LinkedIn Page | funders, partners, schools | Asmau | (a Page under the owner's LinkedIn) |
| Facebook Page | parents and grandparents in West Africa, mosque groups | **parked 19 December 2026** (owner) | |
| WhatsApp Channel | the way families in Ghana, Nigeria and Indonesia share | **parked 19 December 2026** (owner: no spare phone) | |
| Telegram channel | families who share news there | **parked 19 December 2026** (owner: no spare phone) | |
| X | press and scholars | **skipped** (19 December 2026) | |

Parked and skipped channels are not listed on the site and get no posts until the owner says so.
"asmau" was taken on Pinterest and Bluesky, so both are asmaugames. Metricool (one brand) has TikTok, YouTube, Pinterest,
Bluesky and Instagram (Creator, connected 19 December 2026).

Handle, the same everywhere if free, in this order of choice: `asmau`, `asmau.org`, `asmaugames`, `playasmau`.
(X allows no dot; YouTube handles start with @.) Link on every profile: `https://asmau.org`.

YouTube: set the channel's audience to "not made for kids" only if its videos are for parents; any video made for
children must be marked "made for kids" (US law, COPPA), which turns off comments on it.

## Profile texts

**Name:** Asmau
**Category:** Education (Facebook: "Education website"; LinkedIn: "E-learning"; Instagram: "Education")

**Short (80 characters, TikTok):**
Free Islamic story games for curious kids. No ads, no account, ever. asmau.org

**Bio (150 characters, Instagram):**
Free Islamic story games for curious kids 🌙 Prophets and great Muslims, told whole, with sources. No ads, no account, ever.

**X (160 characters; X is skipped, the text is kept for Bluesky):**
Free Islamic story games for curious kids: the prophets and great Muslims, told whole, with their sources. No adverts, no account, nothing to buy. Ever.

**Bluesky bio (256 characters):**
Free Islamic story games for curious kids: the prophets and great Muslims, told whole, with their sources. No adverts, no account, nothing to buy. Ever. Play at asmau.org

**LinkedIn tagline (120 characters):**
Free Islamic story games for children: whole stories, open sources, a parent's own voice. Free for ever.

**About (Facebook, YouTube, LinkedIn, WhatsApp Channel):**
Asmau is free Islamic story games for curious children: the prophets and great Muslims, told whole, chapter by
chapter, with something to do on every page.

- Free for ever: no adverts, no account, nothing to buy.
- Parents can read every story in their own voice, in any language, on all the family's devices.
- Every chapter is tied to its Qur'an verses; commentary and hadith are named, Sunni and Shia sources side by side, with a note for parents on each page.
- Children see themselves: the prophets' stories drawn with Black African families; the great Muslims drawn as the people they really were.
- Low data: download a game once and it works without internet.

Named after Nana Asma'u bint Usman dan Fodio, the scholar and teacher of 19th-century Sokoto.
Play at https://asmau.org

## Launch posts (one a day, in this order)

**Pictures from post 2 on (owner, 19 December 2026):** simple illustrations with **no people at all** (never a prophet,
angel or Companion, not even faceless or as a shape), no calligraphy, brand colours and fonts. Sources:
`brand/src/posts/*.svg`, made into `brand/kit/posts/*.png` by `sh brand/src/posts/render.sh` (Firefox headless; never
hand-edit the PNGs). Posts 2 to 9 use the pictures of the same name in `brand/kit/posts/` (posts 2-4 approved
19 December 2026, posts 5-9 on 22 December 2026; `https://asmau.org/brand/kit/posts/<file>` once merged).
`brand/src/social.js` copies them into `brand/kit/social/` under the same names, so old links get the new pictures.
YouTube takes only videos, so each picture also has an 8-second, silent, vertical Short (owner, 22 December 2026: posted
as Shorts, marked "not made for kids", because they are for parents): `brand/kit/posts/<name>-short.mp4`, made from the
PNGs by `sh brand/src/posts/shorts.sh` (ffmpeg; run it after render.sh, never hand-edit the videos). The game pictures in the table below for
posts 2 to 9 were replaced by these no-people pictures (the old ones showed prophets or Umm Ayman).

**Picture posts go out as JPEG, never PNG** (TikTok refused a PNG picture on 23 December 2026). The PNGs in the kit stay the
masters; make the copy to post from them, and give Metricool the public address of the `.jpg`:

`ffmpeg -i brand/kit/posts/<name>.png -q:v 2 scripts/social/out/<name>.jpg` (not in git; upload it as in
scripts/social/README.md, step 4). One JPEG serves every network, so there is no need for a second version.

| Picture | Caption |
|---|---|
| post-01-welcome.png | Asmau is here: free Islamic story games for curious kids. The prophets and great Muslims, told whole, chapter by chapter. No adverts, no account, nothing to buy. Ever. Play at asmau.org |
| post-02-your-voice.png | Your child's favourite voice is yours. In Asmau you can record every page in your own voice, in any language, and your child hears you on every phone and tablet in the family. asmau.org |
| post-03-sources.png | For parents: every chapter is tied to its verses, the commentary and hadith are named, Sunni and Shia sources side by side, and each page has a short note for you. asmau.org |
| post-04-yusuf.png | Yusuf, his whole story in thirteen chapters: the dream, the well, the prison, the king and a family together again. With three or four things to do in every chapter. asmau.org |
| post-05-nana-asmau.png | Who was Nana Asma'u? The girl from Degel, in today's Nigeria, who learned the Qur'an by heart and grew up to teach a whole land. Our games are named after her. asmau.org |
| post-06-umm-ayman.png | Umm Ayman, Barakah from Abyssinia, cared for the Prophet ﷺ from the day he was born, and he called her: O mother. Her story is free at asmau.org |
| post-07-ibn-battuta.png | He left Tangier at twenty-one to go on Hajj and kept travelling for nearly thirty years. Ibn Battuta's journey, told from his own book. asmau.org |
| post-08-rahmah.png | Rahmah El Yunusiyyah opened a school for girls in Sumatra in 1923 and never gave up. Her story is free at asmau.org, in English and Bahasa Indonesia. |
| post-09-offline.png | Low data? Download a game once and play it anywhere: on a journey, in the village, on the plane. Free at asmau.org |

Hashtags (at most five, at the end): #IslamicKids #MuslimParents #ProphetStories #IslamicEducation #MuslimKids

## Later (ideas, not done)

- **Bluesky handle `@asmau.org`** instead of @asmaugames.bsky.social: Bluesky shows the domain as the name once asmau.org
  has a DNS TXT record `_atproto.asmau.org` with the value Bluesky gives (Settings → Account → Handle → "I have my own
  domain"). It is a DNS change on asmau.org, so the owner decides first. Afterwards the old handle no longer
  works: change the Bluesky line in `brand/socials.json` and the profile links the same day.
