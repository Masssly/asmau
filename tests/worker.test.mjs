// The Worker's clean-up of families unused for a year, against a fake bucket. (Run by run.js.)
import worker, { purgeInactive } from "../sync/worker.js";

const DAY = 86400000, now = Date.UTC(2027, 10, 12), id = (c) => c.repeat(64);
const store = new Map();
const put = (key, ageDays) => store.set(key, { key, size: 1, uploaded: new Date(now - ageDays * DAY), text: "" });
put("_active/" + id("a"), 400); put(id("a") + "/yusuf:c1-a", 400); put("_limits/" + id("a"), 400);   // idle 400 days: all goes
put("_active/" + id("b"), 10);  put(id("b") + "/yusuf:c1-a", 500);                                    // used 10 days ago: stays
put("_active/" + id("c"), 364); put(id("c") + "/yusuf:c1-a", 364);                                    // just inside the year: stays
put("_active/" + id("d"), 366); put(id("d") + "/yusuf:c1-a", 366);                                    // just outside: goes
put("media/abc/def.webp", 9999);                                                                       // not a family: never touched
const env = { CLIPS: {
  async list({ prefix = "", cursor, limit = 1000 }) {
    const all = [...store.values()].filter((o) => o.key.startsWith(prefix)).sort((x, y) => (x.key < y.key ? -1 : 1));
    const from = cursor ? all.findIndex((o) => o.key > cursor) : 0;
    const objs = from < 0 ? [] : all.slice(from, from + limit);
    const truncated = from >= 0 && from + limit < all.length;
    return { objects: objs, truncated, cursor: truncated ? objs[objs.length - 1].key : undefined };
  },
  async get(key) { const o = store.get(key); return o ? { text: async () => o.text } : null; },
  async put(key, value) { store.set(key, { key, size: 1, uploaded: new Date(now), text: String(value) }); },
  async delete(keys) { (Array.isArray(keys) ? keys : [keys]).forEach((k) => store.delete(k)); },
} };

let bad = 0;
const check = (ok, m) => { console.log("  " + (ok ? "ok  " : "FAIL") + " " + m); if (!ok) bad++; };
const removed = await purgeInactive(env, now, 365, 2);          // a tiny page size: it must remember where it stopped
check(removed + (await purgeInactive(env, now, 365, 2)) + (await purgeInactive(env, now, 365, 2)) === 2, "two idle families are removed, over several small runs");
const left = [...store.keys()].map((k) => k.replace(/[0-9a-f]{64}/, (m) => m[0] + "…"));
check(!left.some((k) => k.includes("a…") || k.includes("d…")), "everything of the idle families is gone (recordings, marker, raised limit)");
check(left.includes("b…/yusuf:c1-a") && left.includes("c…/yusuf:c1-a"), "families used within the year are kept, even with old files");
check(left.includes("media/abc/def.webp"), "files that are not a family's are never touched");
check(!store.has("_state/purge-cursor"), "the saved place is cleared once a pass is finished");
// ---- how much space a family has: 10 MB, more if the owner gave it, 25 MB if they were here before it was lowered
{
  const MB = 1048576, files = new Map(), yes = { limit: async () => ({ success: true }) };
  const file = (key, size, when, text) => files.set(key, { key, size, uploaded: new Date(when), text: text || "" });
  const E = { PER_FAMILY: yes, PER_IP: yes, NEW_FAMILY: yes, CLIPS: {
    async list({ prefix = "" }) { return { objects: [...files.values()].filter((o) => o.key.startsWith(prefix)), truncated: false }; },
    async get(k) { const o = files.get(k); return o ? { text: async () => o.text } : null; },
    async head(k) { return files.get(k) || null; },
    async put(k, v) { file(k, 1, Date.UTC(2027, 0, 5), typeof v === "string" ? v : ""); } } };
  const ask = (f, o = {}) => worker.fetch(new Request("https://x.dev/v1/" + f + "/" + (o.name || ""), { method: o.method || "GET", body: o.size ? "x" : undefined, headers: o.size ? { "content-length": String(o.size) } : {} }), E, {});
  const fresh = id("1"), early = id("2"), friend = id("3"), jan = Date.UTC(2027, 0, 4);
  file(fresh + "/yusuf:a", 9 * MB, jan); file(early + "/yusuf:a", 9 * MB, Date.UTC(2026, 10, 20)); file(friend + "/yusuf:a", 9 * MB, jan);
  const limit = async (f) => parseInt((await ask(f)).headers.get("x-asmau-limit"), 10) / MB;
  check((await limit(fresh)) === 10, "a new family has 10 MB");
  check((await limit(early)) === 25, "a family from before the change keeps 25 MB");
  const ref = (await ask(friend)).headers.get("x-asmau-ref");
  file("_space/" + ref, 3, jan, "100\n");
  check((await limit(friend)) === 100 && (await limit(fresh)) === 10, "space given to one reference raises that family only: " + ref);
  const put = async (f) => (await ask(f, { method: "PUT", name: "yusuf:b", size: 2 * MB })).status;
  check((await put(fresh)) === 413 && (await put(early)) === 201 && (await put(friend)) === 201, "and that is what uploads go by");
}
// ---- opening Sahifa only asks for the list: that is "use", so the year begins again; without it the marks go like the recordings
{
  const files = new Map(), yes = { limit: async () => ({ success: true }) }, t0 = Date.now(), f = id("4"), g = id("5");
  const file = (key, days) => files.set(key, { key, size: 1, uploaded: new Date(t0 - days * DAY), text: "" });
  for (const x of [f, g]) ["_active/" + x, x + "/sahifa.now", x + "/sahifa.3f9a", x + "/sahifa._online"].forEach((k) => file(k, 364));
  const E = { PER_FAMILY: yes, PER_IP: yes, NEW_FAMILY: yes, CLIPS: {
    async list({ prefix = "" }) { return { objects: [...files.values()].filter((o) => o.key.startsWith(prefix)), truncated: false }; },
    async get(k) { const o = files.get(k); return o ? { text: async () => o.text } : null; }, async head(k) { return files.get(k) || null; },
    async put(k) { file(k, 0); }, async delete(ks) { [].concat(ks).forEach((k) => files.delete(k)); } } };
  await worker.fetch(new Request("https://x.dev/v1/" + f + "/"), E, {});
  await purgeInactive(E, t0 + 2 * DAY, 365);
  check([...files.keys()].filter((k) => k.startsWith(f + "/")).length === 3, "opening Sahifa once in the year keeps the marks of a family code");
  check(![...files.keys()].some((k) => k.includes(g)), "a code nobody used for a year loses its marks, and the note about deleting too");
}
console.log(bad ? "  → worker clean-up: " + bad + " failed" : "  → worker clean-up: all passed");
process.exit(bad ? 1 : 0);
