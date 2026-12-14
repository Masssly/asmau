// Offline support for the Wird, at asmau.org/wird/.
//
// It shares its address with Asmau, whose own worker (asmau.org/sw.js) keeps the games in caches called
// "asmau-…". So this one only ever touches caches called "wird-…", and only answers for its own folder
// and for the recorder files it uses from /shared/.
//
// VERSION and FILES are filled in after the build (scripts/stamp-sw.ts): the whole site is saved at the
// first visit. The reader's recordings are not files of the site: Asmau's recorder keeps them.
const VERSION = "1a25a129b6";
const FILES = ["about/","apple-touch-icon.png","assets/Legend-C5s-eVVp.js","assets/PageShell-BRnHF9Xo.js","assets/StatusBadge-ba7HVcm0.js","assets/_lang-CWXcVfyJ.js","assets/about-CuAeVNpg.js","assets/chevron-left-BObr_z3t.js","assets/createLucideIcon-B78J3FQM.js","assets/index-DdegO8TX.js","assets/inter-latin-ext-wght-normal-DO1Apj_S.woff2","assets/inter-latin-wght-normal-Dx4kXJAl.woff2","assets/inter-vietnamese-wght-normal-CBcvBZtf.woff2","assets/recordings-DFPpVY9f.js","assets/routes-ouTmWjLv.js","assets/sources-RJOV6OSA.js","assets/styles-DWCjItwC.css","assets/voice-CXORNHRd.js","dag/","de/","en/","favicon.ico","fonts/Amiri-Bold.ttf","fonts/Amiri-Regular.ttf","fonts/hafs.18.ttf","ha/","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-192.png","icons/icon-maskable-512.png","","recordings/","site.webmanifest","sources/"];

const SHELL = `wird-shell-${VERSION}`;
const SHARED = "wird-shared";
const SCOPE = self.registration.scope;
const BASE = new URL(SCOPE).pathname;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES.map((f) => new Request(SCOPE + f, { cache: "no-cache" })))));
});

// No skipWaiting: a page that is open keeps the files it was opened with. The new ones take over next time.
self.addEventListener("activate", (e) => {
  const keep = [SHELL, SHARED];
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith("wird-") && !keep.includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/shared/")) e.respondWith(networkFirst(req));
  else if (!url.pathname.startsWith(BASE)) return;
  else if (req.mode === "navigate") e.respondWith(page(req, url));
  else e.respondWith(caches.open(SHELL).then((c) => c.match(req, { ignoreSearch: true })).then((hit) => hit || fetch(req)));
});

// Pages: the live one, so a new version shows on reload; without a connection the saved one.
async function page(req, url) {
  try {
    return await fetch(req);
  } catch {
    const c = await caches.open(SHELL);
    const path = url.pathname.replace(/\/?$/, "/");
    return (await c.match(url.origin + path)) || (await c.match(SCOPE)) || Response.error();
  }
}

// Asmau's recorder: the live one, so it always matches what asmau.org itself uses.
async function networkFirst(req) {
  const c = await caches.open(SHARED);
  try {
    const res = await fetch(req);
    if (res.ok) await c.put(req, res.clone());
    return res;
  } catch {
    return (await c.match(req)) || Response.error();
  }
}
