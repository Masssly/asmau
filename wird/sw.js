// Offline support for the Wird, at asmau.org/wird/.
//
// It shares its address with Asmau, whose own worker (asmau.org/sw.js) keeps the games in caches called
// "asmau-…". So this one only ever touches caches called "wird-…", and only answers for its own folder
// and for the recorder files it uses from /shared/.
//
// VERSION and FILES are filled in after the build (scripts/stamp-sw.ts): the whole site is saved at the
// first visit. The reader's recordings are not files of the site: Asmau's recorder keeps them.
const VERSION = "1f0d80604f";
const FILES = ["about/","apple-touch-icon.png","assets/Legend-CaySZUTX.js","assets/LineText-_Yy8nfH0.js","assets/PageShell-4C08wOgk.js","assets/StatusBadge-CosJMiX8.js","assets/_lang-CD39UWUj.js","assets/about-CDn40ZlQ.js","assets/chevron-left-DwUU8c3b.js","assets/createLucideIcon-i_oVxbvg.js","assets/index-CGHMxz9v.js","assets/inter-latin-ext-wght-normal-DO1Apj_S.woff2","assets/inter-latin-wght-normal-Dx4kXJAl.woff2","assets/inter-vietnamese-wght-normal-CBcvBZtf.woff2","assets/print-CBPNNMmO.js","assets/recordings-DZ4Uy-vp.js","assets/routes-CI2chm0n.js","assets/sources-Bp2y70_Q.js","assets/styles-CanBa-mT.css","assets/voice-B7EQER24.js","dag/","de/","en/","favicon.ico","fonts/Amiri-Bold.ttf","fonts/Amiri-Regular.ttf","fonts/hafs.18.ttf","ha/","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-192.png","icons/icon-maskable-512.png","","print/","recordings/","site.webmanifest","sources/"];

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
