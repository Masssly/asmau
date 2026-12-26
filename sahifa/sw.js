// Offline copy of Sahifa, the seven long duas, whole at the first visit.
//
// It shares its address with Asmau (asmau.org/sw.js, caches "asmau-…") and the Wird ("wird-…"), so it only ever touches
// caches called "sahifa-…", and only answers for its own folder and the two files it uses from /shared/. The reader's marks
// are not files of the site: they are in localStorage (marks.js), and nothing here can remove them.
//
// VERSION and FILES are written by scripts/sahifa.js.
const VERSION = "474eff62e7";
const FILES = ["data/fitr-jumua.json","data/kumayl.json","data/makarim.json","data/ramadan-farewell.json","data/ramadan-welcome.json","data/sabah.json","data/tahmid.json","fitr-jumua/","fonts/Amiri-Bold.ttf","fonts/Amiri-Regular.ttf","fonts/caveat-latin-500-normal.woff2","fonts/caveat-latin-ext-500-normal.woff2","fonts/hafs.18.ttf","home.js","","kumayl/","list.js","makarim/","margin.js","marks.js","ramadan-farewell/","ramadan-welcome/","read.js","sabah/","site.webmanifest","sky.js","style.css","tahmid/","when.js","words.js"];

const SHELL = "sahifa-shell-" + VERSION, SHARED = "sahifa-shared";
const SCOPE = self.registration.scope, BASE = new URL(SCOPE).pathname, ROOT = new URL("../", SCOPE).href;
const USED = ["shared/config.js", "shared/sync.js"].map((f) => ROOT + f);

self.addEventListener("install", (e) => {
  e.waitUntil(Promise.all([
    caches.open(SHELL).then((c) => c.addAll(FILES.map((f) => new Request(SCOPE + f, { cache: "no-cache" })))),
    caches.open(SHARED).then((c) => c.addAll(USED.map((u) => new Request(u, { cache: "no-cache" }))))
  ]).then(() => self.skipWaiting()));      // a page has loaded everything it needs when it opens: safe to take over at once
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("sahifa-") && k !== SHELL && k !== SHARED).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if (USED.includes(url.origin + url.pathname)) e.respondWith(live(req));
  else if (url.pathname.startsWith(BASE)) e.respondWith(saved(req, url));
});

// one version of the whole tool at a time: the saved files, and a new version arrives with a new worker
async function saved(req, url) {
  const c = await caches.open(SHELL);
  const at = req.mode === "navigate" ? url.origin + url.pathname.replace(/index\.html$/, "").replace(/\/?$/, "/") : req;
  return (await c.match(at, { ignoreSearch: true })) || fetch(req);
}
// Asmau's own sync code: the live one, so it always matches what asmau.org uses; without internet the saved one
async function live(req) {
  const c = await caches.open(SHARED);
  try { const r = await fetch(req); if (r.ok) await c.put(req, r.clone()); return r; } catch (err) { return (await c.match(req, { ignoreSearch: true })) || Response.error(); }
}
