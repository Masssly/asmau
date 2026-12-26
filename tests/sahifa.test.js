// The seven long duas: the texts are exactly the files that were delivered, the words can be read on every step of every sky,
// and the reader's pencil marks last: on the device, through the family code, and as a copy.
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { execSync } = require("child_process");
const { chromium } = require("playwright");
const { serve, fakeWorker, useFakeWorker, checker } = require("./lib");
const S = require("./sahifa-sample");

const ROOT = path.join(__dirname, ".."), DIR = path.join(ROOT, S.AT);
const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

function files(T) {
  const sums = fs.readFileSync(path.join(DIR, "SHA256SUMS"), "utf8").trim().split("\n").map((l) => l.split(/\s+\*?/));
  const wrong = sums.filter(([h, f]) => !fs.existsSync(path.join(DIR, f)) || crypto.createHash("sha256").update(fs.readFileSync(path.join(DIR, f))).digest("hex") !== h).map((x) => x[1]);
  T.check(!wrong.length, "every text and Arabic font is exactly the file that was delivered (SHA256SUMS)" + (wrong.length ? ": not " + wrong.join(", ") : ""));
  const data = fs.existsSync(path.join(DIR, "data")) ? fs.readdirSync(path.join(DIR, "data")) : [];
  T.check(data.every((f) => sums.some((s) => s[1] === "data/" + f)), "no text without a checksum (" + data.length + " of 7 texts are here)");
  const list = [...fs.readFileSync(path.join(DIR, "list.js"), "utf8").matchAll(/id: "([a-z-]+)", ready: (true|false)/g)].map((m) => ({ id: m[1], ready: m[2] === "true" }));
  T.check(list.map((x) => x.id).join() === "kumayl,sabah,tahmid,makarim,ramadan-welcome,ramadan-farewell,fitr-jumua", "the seven duas in the order of the book");
  T.check(JSON.parse(/DUAS = (\[[^\]]+\])/.exec(fs.readFileSync(path.join(DIR, "marks.js"), "utf8"))[1]).join() === list.map((x) => x.id).join(), "loading a copy knows the same seven");
  const tools = /data-view="tools"[\s\S]*?<\/div>/.exec(fs.readFileSync(path.join(ROOT, "index.html"), "utf8"))[0];
  T.check(/href="sahifa\/"/.test(tools) && /Seven duas of Imam Ali and Imam Zayn al-Abidin/.test(tools), "it is linked under See our other tools");
  T.check(list.every((x) => x.ready === data.includes(x.id + ".json") && (!x.ready || fs.existsSync(path.join(DIR, x.id, "index.html")))), "a dua can be opened exactly when its text is here");
  const bad = [];
  data.forEach((f) => {
    const j = JSON.parse(fs.readFileSync(path.join(DIR, "data", f), "utf8")), ids = j.parts.map((p) => p.id);
    if (j.id + ".json" !== f || ["title_ar", "title", "from", "when", "source", "about"].some((k) => !j[k]) || new Set(ids).size !== ids.length || j.parts.some((p) => !p.id || !p.ar || !p.en)) bad.push(f);
  });
  T.check(!bad.length, "every text is whole: title, source, and each part with its own id, Arabic and English" + (bad.length ? ": not " + bad.join() : ""));
  const code = fs.readdirSync(DIR).filter((f) => /\.(js|html|css)$/.test(f)).map((f) => fs.readFileSync(path.join(DIR, f), "utf8")).join("\n");
  const ar = code.match(/[\u0600-\u06ff]+/g) || [];
  T.check(ar.length === 1 && ar[0] === "\u0635\u062d\u064a\u0641\u0629", "no Arabic is typed into the pages, except the name in the header");
  T.check(!/https?:\/\/(?!asmau\.org|www\.w3\.org)/.test(code) && !fs.readdirSync(DIR, { recursive: true }).some((f) => /\.(png|jpe?g|webp|gif|mp3|m4a|webm)$/i.test(f)), "no outside address, no picture and no sound file");
  const pages = list.filter((x) => fs.existsSync(path.join(DIR, x.id, "index.html"))).map((x) => fs.readFileSync(path.join(DIR, x.id, "index.html"), "utf8").replace(/<title>.*<\/title>/, "").replace(/content="#[0-9a-f]{6}"/, "").split(x.id).join("ID"));
  // the signs looked at in the King Fahd font on 26 December 2026. A new one in a later text: look at it first, then add it here
  const seen = /^[ \u0621-\u063a\u0641-\u0652\u0670\u0671\u0653.\u060c\u061b\u061f:()[\]\u00ab\u00bb!\u2013-]*$/, odd = new Set();
  data.forEach((f) => { const j = JSON.parse(fs.readFileSync(path.join(DIR, "data", f), "utf8")); [j.title_ar, ...j.parts.map((p) => p.ar)].forEach((t) => [...t].forEach((c) => { if (!seen.test(c)) odd.add(f + " U+" + c.codePointAt(0).toString(16)); })); });
  T.check(!odd.size, "every sign in the texts is one that was looked at in the King Fahd font" + (odd.size ? ": not " + [...odd].join(", ") : ""));
  const taken = /font-family: Mushaf;[^}]*unicode-range: ([^;]+);/.exec(code)[1].split(",").map((r) => r.trim().slice(2).split("-").map((x) => parseInt(x, 16)));
  T.check([0x60c, 0x61b, 0x61f, 0x2e, 0x661, 0x31, 0x6cc].every((c) => !taken.some(([a, b]) => c >= a && c <= (b || a))), "commas, full stops, question marks and numbers do not come from it (there they are ornaments)");
  T.check(require("crypto").createHash("sha256").update(fs.readFileSync(path.join(DIR, "fonts/hafs.18.ttf"))).digest("hex") === "a0636e68e375af9552470d67773936f54d536e6586ce2608311b2fe7f9cbec3a", "the King Fahd font is the file as it was given out");
  T.check(!/"(margin|duas)([:-]|\.(?!js"))|asmau-margin/.test(code) && /PRE = "sahifa:m:", SEEN = "sahifa:seen", REMOTE = "sahifa\.", FORMAT = "asmau-sahifa"/.test(code), "every key, online name, cache and saved copy is called sahifa");
  T.check(new Set(pages).size === 1, "the page of every dua is the same file");
  // what the privacy page says about the marks, in every language of the site
  const priv = fs.readFileSync(path.join(ROOT, "privacy.html"), "utf8").replace(/\s+/g, " "), about = [...priv.matchAll(/<(li|p|h2)(?: [^>]*)?>((?:(?!<\/\1>).)*(?:Sahifa|marks)(?:(?!<\/\1>).)*)<\/\1>/g)].map((x) => x[2].trim());
  T.check(/which dua, which occasion, which year and day/.test(priv) && /names of these entries show only that they belong to Sahifa/.test(priv) && /until you tap “Keep them online again”: in My recordings for the recordings, in Sahifa for the marks/.test(priv) && /small locked note for each stays online/.test(priv) && /or Sahifa on any device with your code counts as use/.test(priv) && !/Only the locked recordings, their/.test(priv), "the privacy page says that the marks are kept online with a family code, and how deleting works");
  const not = fs.readdirSync(path.join(ROOT, "lang")).filter((l) => fs.existsSync(path.join(ROOT, "lang", l, "site.json"))).flatMap((l) => { const d = JSON.parse(fs.readFileSync(path.join(ROOT, "lang", l, "site.json"), "utf8")); return about.filter((t) => !d[t]).map((t) => l + ": " + t.slice(0, 40)); });
  T.check(about.length >= 9 && !not.length, "and says it in every language (" + about.length + " places)" + (not.length ? ": not " + not.join("; ") : ""));
  T.check(require("../scripts/sahifa").current(), "the offline copy knows every file (node scripts/sahifa.js)");
  T.check(!fs.readdirSync(path.join(ROOT, "packs")).some((f) => new RegExp('"' + S.AT + "/").test(fs.readFileSync(path.join(ROOT, "packs", f), "utf8"))), "the duas are in no pack of the games");
}

function sky(T) {
  const Sky = require(DIR + "/sky.js"), low = [];
  let least = 99;
  for (const id of Sky.ids) for (let i = 0; i <= 200; i++) {
    const c = Sky.at(id, i / 200);
    for (let y = 0; y <= 20; y++) {
      const f = y / 10, bg = (f <= 1 ? c.top.map((v, k) => v + (c.mid[k] - v) * f) : c.mid.map((v, k) => v + (c.low[k] - v) * (f - 1)));
      for (const n of ["ink", "soft", "accent"]) { const r = ratio(hex(c[n]), bg); least = Math.min(least, r); if (r < 4.5) low.push(id + " " + n + " at " + i / 200 + ": " + r.toFixed(2)); }
    }
  }
  T.check(!low.length, "all seven skies, 201 steps, top to bottom: the words have a contrast of at least 4.5 (lowest " + least.toFixed(2) + ")" + (low.length ? ": " + low.slice(0, 3).join("; ") : ""));
  const css = fs.readFileSync(path.join(DIR, "style.css"), "utf8"), papers = [...css.matchAll(/--paper: (#\w{6}); --paper2: (#\w{6}); --line: #\w{6}; --text: (#\w{6}); --quiet: (#\w{6}); --lead: (#\w{6}); --go: (#\w{6}); --goText: (#\w{6})/g)];
  T.check(papers.length === 2 && papers.every((m) => { const [p1, p2, t, q, l, g, gt] = m.slice(1).map(hex); return [t, q, l].every((c) => ratio(c, p1) >= 4.5 && ratio(c, p2) >= 4.5) && ratio(gt, g) >= 4.5; }), "and so have ink and pencil on the light and the dark paper");
}

function when(T) {
  const W = require(DIR + "/when.js"), at = (s, n) => { const f = W.fits(new Date(s), n); return f ? f.id : null; };
  T.check(at("2026-12-24T19:30") === "kumayl" && at("2026-12-25T01:00") === "kumayl" && at("2026-12-24T12:00") === null, "Thursday evening and the night after it: Kumayl");
  T.check(at("2026-12-22T06:00") === "sabah" && at("2026-12-25T11:00") === "fitr-jumua" && at("2026-12-22T15:00") === null, "early morning: Sabah; Friday: Fitr and Friday; otherwise nothing");
  T.check(W.fits(new Date("2027-01-22T20:00"), 0).why === "shaban" && W.hijri(new Date("2027-01-22T20:00"), 0).d === 15, "the night of 15 Shaban: Kumayl, as its data file says");
  // Ramadan 1448 begins on 8 February 2027 in the Umm al-Qura calendar, and Eid al-Fitr is on 9 March 2027
  const h = W.hijri(new Date("2027-02-08T12:00"), 0);
  T.check(h && h.y === 1448 && h.m === 9 && h.d === 1, "the Islamic date: 8 February 2027 is 1 Ramadan 1448 (" + JSON.stringify(h) + ")");
  T.check(at("2027-02-07T19:00") === "ramadan-welcome" && at("2027-02-06T12:00") === null, "the evening before the first day belongs to Ramadan already");
  const eid = [...Array(4).keys()].map((n) => new Date(2027, 2, 7 + n, 12)).find((d) => W.hijri(d, 0).m === 10);
  T.check(eid && W.fits(eid, 0).why === "fitr" && W.fits(new Date(eid - 864e5), 0).id === "ramadan-farewell", "the last days: the farewell; then Eid");
  T.check(W.fits(eid, -1).id === "ramadan-farewell" && W.fits(new Date(eid - 864e5), 1).why === "fitr", "one day earlier or later moves both");
}

// the words against the pixels that are really drawn behind them: all seven, start, middle and end, at the usual and the largest text
async function behind(T, open, device, HOME, ids) {
  const low = [], jobs = ids.flatMap((id) => [[id, 2], [id, 5]]); let least = 99, seen = 0;
  const lane = async () => {
    for (let j; (j = jobs.shift());) {
      const D = await device({ viewport: { width: 375, height: 667 } }), p = D.p;
      await D.c.addInitScript((size) => localStorage.setItem("sahifa:look", JSON.stringify({ size })), j[1]); await open(p, HOME + j[0] + "/");
      for (const at of ["start", "middle", "end"]) {
        await p.evaluate((w) => { const q = [...document.querySelectorAll(".part")], y = (e) => e.getBoundingClientRect(); scrollTo(0, w === "start" ? 0 : w === "middle" ? y(q[q.length >> 1]).top + scrollY - 120 : y(q[q.length - 1]).bottom + scrollY - innerHeight * 0.74); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 60)))); }, at);
        await p.waitForSelector("html[data-still]", { timeout: 20000 });
        const r = await p.evaluate(() => {
          const lum = (c) => { const f = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
          const sky = document.getElementById("sky"), x = sky.getContext("2d"), k = sky.width / sky.clientWidth; let least = 99, n = 0;
          document.querySelectorAll("#titleAr, #title, #from, .part p, .differ").forEach((e) => {
            const L = lum(getComputedStyle(e).color.match(/[\d.]+/g).slice(0, 3).map(Number)), g = document.createRange(); g.selectNodeContents(e);
            for (const q of g.getClientRects()) {
              const t = Math.max(q.top, 74), h = Math.min(q.bottom, innerHeight * 0.79) - t, l = Math.max(q.left, 0), w = Math.min(q.right, innerWidth) - l;   // outside, the words fade away on purpose
              if (h < 4 || w < 2) continue;
              const d = x.getImageData(l * k, t * k, w * k, h * k).data; n++;
              for (let i = 0; i < d.length; i += 4) { const b = lum([d[i], d[i + 1], d[i + 2]]); least = Math.min(least, (Math.max(L, b) + 0.05) / (Math.min(L, b) + 0.05)); }
            }
          });
          return { least, n, wide: document.documentElement.scrollWidth > innerWidth };
        });
        seen += r.n; least = Math.min(least, r.least); if (r.least < 4.5 || !r.n || r.wide) low.push(j.join(" size ") + " " + at + ": " + r.least.toFixed(2) + (r.wide ? ", wider than the phone" : ""));
      }
      await D.c.close();
    }
  };
  await Promise.all([lane(), lane(), lane(), lane()]);
  T.check(!low.length, "every dua at the start, middle and end, usual and largest text: at least 4.5 against the sky as it is drawn, stars and clouds too (lowest " + least.toFixed(2) + ", " + seen + " lines)" + (low.length ? ": " + low.slice(0, 4).join("; ") : ""));
}

module.exports = async function () {
  const T = checker("sahifa"), errs = [];
  files(T); sky(T); when(T);

  const site = await serve(ROOT), fake = await fakeWorker(), browser = await chromium.launch();
  const REAL = JSON.parse(fs.readFileSync(path.join(ROOT, "config.json"), "utf8")).server;
  const HOME = site.url + S.AT + "/", K = HOME + "kumayl/", CODE = "ABCDEFGHJKLMNPQR", dua = S.dua();
  const device = async (o = {}) => {
    const c = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", ...o });
    if (!o.real) { await S.route(c); await useFakeWorker(c, REAL, fake.url); }
    const p = await c.newPage(); p.on("pageerror", (e) => errs.push(e.message));
    return { c, p };
  };
  const ready = (p) => p.waitForSelector("html[data-ready]", { timeout: 15000 });
  const open = async (p, u) => { await p.goto(u); await ready(p); };
  const online = () => [...fake.store.keys()].filter((k) => /\/sahifa\.[a-z0-9]+$/.test(k)).length, note = () => [...fake.store.keys()].some((k) => k.endsWith("/sahifa._online"));
  const live = (p) => p.evaluate(() => JSON.parse(window.SahifaMarks.copy()).marks.filter((m) => m.k === "mark"));
  const sync = (p) => p.evaluate(() => window.SahifaMarks.sync());

  // ---------- reading
  const A = await device(), p = A.p;
  await open(p, HOME);
  T.check((await p.locator("#list > li").count()) === 7, "the first page shows all seven");
  await open(p, K);
  T.check((await p.locator(".part").count()) === dua.parts.length && (await p.locator(".part > .ar").allTextContents()).join("|") === dua.parts.map((x) => x.ar.replace(/\u0652/g, "\u06e1")).join("|"), "the page shows every part, letter by letter as in the file, only the sukun as the mushaf writes it (" + (S.real ? "the real text" : "sample text: the real one is not here yet") + ")");
  T.check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "nothing is wider than the phone");
  if (S.real) {
    const vars = dua.parts.filter((x) => x.var), sign = p.locator(".differ").first();
    T.check((await p.locator(".differ").count()) === vars.length && (await p.locator(".var:visible").count()) === 0, "readings of other copies are not in the running text: " + vars.length + " small signs");
    await sign.click(); T.check((await p.locator(".var:visible").allTextContents()).join() === vars[0].var.replace(/\u0652/g, "\u06e1"), "a tap on the sign shows the other reading, word by word as in the file"); await sign.click(); T.check((await p.locator(".var:visible").count()) === 0, "and a second tap puts it away");
  }
  const sky0 = await p.evaluate(() => [document.documentElement.dataset.p, document.documentElement.dataset.lit].map(Number));
  await p.evaluate(() => { const e = document.querySelectorAll(".part"); scrollTo(0, e[Math.floor(e.length / 2)].getBoundingClientRect().top + scrollY - 200); });
  await p.waitForTimeout(2500);
  const sky1 = await p.evaluate(() => [document.documentElement.dataset.p, document.documentElement.dataset.lit].map(Number));
  T.check(sky0[0] < 0.1 && sky1[0] > 0.3 && sky1[0] < 0.75 && sky1[1] > sky0[1] + 5, "the sky turns with the place in the text, and the stars come out (" + sky0 + " → " + sky1 + ")");
  const half = await p.evaluate(() => JSON.parse(localStorage.getItem("sahifa:place:kumayl")).part);
  await p.click("#textBtn"); const before = await p.evaluate((id) => document.getElementById("p-" + id).getBoundingClientRect().top, half);
  await p.getByRole("switch", { name: "English" }).click(); await p.waitForTimeout(100);
  T.check(!(await p.locator(".part .en").first().isVisible()) && Math.abs(await p.evaluate((id) => document.getElementById("p-" + id).getBoundingClientRect().top, half) - before) < 3, "the English can be hidden, and the reader stays at the same words");
  await p.getByRole("switch", { name: "Arabic" }).click(); T.check(await p.locator(".part .en").first().isVisible() && !(await p.locator(".part > .ar").first().isVisible()), "one of the two always stays");
  await p.getByRole("switch", { name: "Arabic" }).click(); await p.getByRole("button", { name: "Larger" }).click(); await p.keyboard.press("Escape");
  await open(p, K);
  T.check(await p.evaluate(() => getComputedStyle(document.querySelector(".part > .ar")).fontSize) === "36px", "the size is remembered");
  await p.click("#goOn"); await p.waitForTimeout(1200);
  T.check(await p.evaluate((id) => { const t = document.getElementById("p-" + id).getBoundingClientRect().top; return t > 0 && t < innerHeight * 0.4; }, half), "“Go on where you stopped” leads to the same part");
  const R = await device({ reducedMotion: "reduce" }); await open(R.p, K); const s0 = await R.p.getAttribute("html", "data-p"); await R.p.evaluate(() => scrollTo(0, document.body.scrollHeight / 2)); await R.p.waitForTimeout(500);
  T.check((await R.p.getAttribute("html", "data-p")) === s0, "with “reduce motion” the sky stands still"); await R.c.close();

  if (S.real) await behind(T, open, device, HOME, require(DIR + "/sky.js").ids);

  // ---------- the pencil margin
  await open(p, HOME); await p.click("#nowBtn"); await p.fill("dialog [name=occ]", "30 days"); await p.fill("dialog [name=year]", "2026"); await p.click("dialog .go");
  await p.locator("#list .pencil", { hasText: "still open" }).first().waitFor({ timeout: 3000 }).catch(() => {});
  T.check(/30 days 2026/.test(await p.textContent("#nowText")) && (await p.locator("#list .pencil", { hasText: "still open" }).count()) === 7, "the current occasion in his own words; all seven are still open in it");
  await open(p, K); await p.click("#readBtn");
  let m = await live(p);
  T.check(m.length === 1 && m[0].occ === "30 days" && m[0].year === 2026 && m[0].day === (await p.evaluate(() => window.SahifaMarks.today())) && await p.locator("#slipEnd .tick.fresh").count() === 1, "“I have read it”: one tap draws a tick, with today's date and the occasion");
  T.check(await p.locator("#once").isVisible() && /only on this device/.test(await p.textContent("#once")), "after the first tick it says that marks can be lost, with two ways to keep them");
  await p.getByRole("button", { name: "Undo" }).click(); T.check(!(await live(p)).length && await p.locator("#readBtn").isVisible(), "undo takes it out again");
  await p.click("#readBtn"); T.check((await p.locator("#once").count()) === 1, "a second tick does not say it again");
  await open(p, K); await p.click("#readBtn"); T.check((await p.locator("#once").count()) === 0 && (await p.locator("#slipEnd .tick:not(.dash)").count()) === 2, "read twice in one occasion: two ticks");
  const past = async (occ, year, read = true) => { await p.click("#addPast"); await p.fill("dialog [name=occ]", occ); await p.fill("dialog [name=year]", String(year)); await p.check('dialog [value="' + (read ? "tick" : "none") + '"]'); await p.click("dialog .go"); };
  await past("Ramadan", 2023); await past("Umrah", 2025); await past("Ramadan", 2026, false);
  T.check((await p.locator("#slipEnd .y").allTextContents()).join() === "2023,2025,2026" && (await p.locator("#slipEnd .o.open", { hasText: "Ramadan" }).count()) === 1, "earlier ones with only a year; one that was left out stays, without a tick");
  await p.click("#addPast"); await p.fill("dialog [name=occ]", "Hajj"); await p.click("dialog .go"); T.check(/write a year/.test(await p.textContent("dialog .say")), "a mark without a year is not taken"); await p.keyboard.press("Escape");
  await p.locator("#slipEnd .o", { hasText: "Umrah" }).locator("button").click(); await p.fill("dialog [name=year]", "2024"); await p.click("dialog .go");
  T.check((await live(p)).some((x) => x.occ === "Umrah" && x.year === 2024) && (await live(p)).filter((x) => x.occ === "Umrah").length === 1, "a mark can be changed");
  await p.locator("#slipEnd .o", { hasText: "Umrah" }).locator("button").click(); await p.getByRole("button", { name: "Delete" }).click();
  T.check(!(await live(p)).some((x) => x.occ === "Umrah") && (await p.locator("#slipEnd").textContent()).indexOf("Umrah") < 0, "and deleted");
  await past("Hajj", 2022); await p.locator("#slipEnd .o", { hasText: "Hajj" }).locator("button").click(); await p.check('dialog [value="ring"]'); await p.click("dialog .go");
  T.check((await live(p)).some((x) => x.occ === "Hajj" && x.s === "ring") && (await p.locator("#slipEnd .o", { hasText: "Hajj" }).locator(".ring").count()) === 1 && /not sure/.test(await p.locator("#slipEnd .o", { hasText: "Hajj" }).locator("button").getAttribute("aria-label")), "“not sure”: a ring instead of a tick");
  await p.locator("#slipEnd .o", { hasText: "Hajj" }).locator("button").click(); T.check(await p.isChecked('dialog [value="ring"]'), "and it is still one when opened again"); await p.getByRole("button", { name: "Delete" }).click();
  await p.click("#changeNow"); await p.fill("dialog [name=occ]", "Umrah"); await p.fill("dialog [name=year]", "2026"); await p.click("dialog .go"); await p.click("#changeNow"); await p.fill("dialog [name=occ]", "30 days"); await p.click("dialog .go");
  T.check((await p.locator("#slipEnd .o.open", { hasText: "Umrah" }).count()) === 1, "an occasion that was the current one and went by stays visible, without a tick");
  await p.locator("#slipEnd .o.open", { hasText: "Umrah" }).locator("button").click(); await p.getByRole("button", { name: "Leave it out here" }).click();
  T.check((await p.locator("#slipEnd .o", { hasText: "Umrah" }).count()) === 0, "and can be left out here");
  await open(p, HOME); T.check(/^30 days 2026 read$/.test((await p.textContent('[data-dua="kumayl"] .pencil')).trim()) && (await p.locator("#list .pencil", { hasText: "still open" }).count()) === 6, "the first page: read in this occasion, and six still open");
  T.check(!/%|streak/i.test(await p.textContent("body")), "no percentages, no streaks");

  // the order inside a year, a long name on the narrow paper, and the last time beside a dash
  const Y = await device(); await open(Y.p, K); await Y.p.evaluate(() => { const s = (o) => window.SahifaMarks.save(Object.assign({ k: "mark", dua: "kumayl", s: "tick" }, o)); s({ occ: "Post Ramadan", year: 2026, day: "2026-04-02" }); s({ occ: "Ramadan", year: 2026, day: "2026-03-01" }); s({ occ: "The last ten nights at home", year: 2025, s: "ring" }); window.SahifaMarks.setNow("30 days", 2026); });
  await Y.p.waitForTimeout(100);
  T.check((await Y.p.locator("#slipEnd .yr").last().locator(".o").allTextContents()).map((t) => t.replace(/\d+ \w{3}$/, "")).join() === "Ramadan,Post Ramadan,30 days", "the occasions of a year stand in the order of their days, whatever was written first");
  const slips = await Y.p.evaluate(() => [...document.querySelectorAll("#slipTop .nb")].map((e) => { const a = e.firstChild, r = document.createRange(); r.selectNodeContents(a); const t = r.getBoundingClientRect(), s = e.querySelector("svg").getBoundingClientRect(), box = document.querySelector("#slipTop").getBoundingClientRect(); return s.top < t.bottom && s.bottom > t.top && s.left >= t.right - 3 && s.right <= box.right; }));
  T.check(slips.length === 4 && slips.every(Boolean), "on the small paper every sign stands beside the last word of its name");
  await open(Y.p, HOME); const lines = await Y.p.evaluate(() => [...document.querySelectorAll("#list .pencil")].map((e) => e.getBoundingClientRect().height));
  T.check(/last: Post Ramadan 2026/.test(await Y.p.textContent('[data-dua="kumayl"] .pencil')) && Math.max(...lines) < 34, "the first page: the last time in one line of pencil (" + Math.round(Math.max(...lines)) + " px high)"); await Y.c.close();

  // ---------- the margin at its longest: ten marks over six years, on the shortest and the longest title, at 375 and 320
  const TEN = [["Ramadan", 2021], ["Ramadan", 2022], ["30 days", 2022, "2022-11-20"], ["Ramadan", 2023, null, "ring"], ["The last ten nights at home", 2023], ["Ramadan", 2024], ["Umrah", 2024, "2024-12-28"], ["Post Ramadan", 2025, "2025-04-11"], ["30 days", 2025, "2025-11-02"], ["30 days", 2025, "2025-11-29"], ["Ramadan", 2026, null, "none"]];
  const long = (await Promise.all([["makarim", 375], ["kumayl", 375], ["makarim", 320]].filter(() => S.real).map(async ([id, width]) => {
    const D = await device({ viewport: { width, height: 667 } }); await open(D.p, HOME + id + "/"); await S.marks(D.p, TEN.map((x) => [id, ...x])); await D.p.reload(); await ready(D.p);
    const r = await D.p.evaluate(() => {
      const bad = [], box = (e) => e.getBoundingClientRect(), w = innerWidth;
      ["#slipTop", "#slipEnd"].forEach((s) => {
        document.querySelectorAll(s + " .nb").forEach((e) => { const g = document.createRange(); g.selectNodeContents(e.firstChild); const a = g.getBoundingClientRect(), b = box(e.querySelector("svg")); if (b.top >= a.bottom || b.bottom <= a.top) bad.push(s + ": a sign on a line of its own"); });
        const all = [...document.querySelectorAll(s + " .o")]; if (all.some((e) => box(e).right > w - 4)) bad.push(s + ": over the edge");
        all.forEach((e, i) => { if (all[i + 1] && box(all[i + 1]).left < box(e).right - 4 && box(all[i + 1]).top < box(e).bottom - 8) bad.push(s + ": one over the other"); });
        if (document.querySelectorAll(s + " .tick:not(.dash)").length !== 10 || document.querySelectorAll(s + " .yr").length !== 6) bad.push(s + ": not ten in six years");
      });
      if (box(document.getElementById("slipTop")).bottom > box(document.getElementById("from")).top || box(document.getElementById("title")).right > box(document.getElementById("slipTop")).left) bad.push("the paper lies on words");
      if (document.documentElement.scrollWidth > w) bad.push("wider than the phone");
      return bad;
    });
    await D.c.close(); return r.map((x) => id + " " + width + " " + x);
  }))).flat();
  T.check(!long.length, "ten marks over six years: every sign beside its name, nothing over the edge or over other words, at 375 and 320" + (long.length ? ": " + long.slice(0, 3).join("; ") : ""));

  // ---------- a copy
  await p.click("#keepBtn"); const dl = p.waitForEvent("download"); await p.getByRole("button", { name: "Save a copy" }).click(); const file = await (await dl).path(), mine = await live(p);
  const N = await device(); await open(N.p, HOME); await N.p.evaluate(() => window.SahifaMarks.save({ k: "mark", dua: "sabah", occ: "Own", year: 2020, s: "tick" }));
  await N.p.click("#keepBtn"); await N.p.setInputFiles("dialog [name=copy]", { name: "c.json", mimeType: "application/json", buffer: fs.readFileSync(file) }); await N.p.getByText(mine.length + " added.").waitFor({ timeout: 5000 });
  T.check((await live(N.p)).length === mine.length + 1, "a copy loaded on another device adds its marks and deletes nothing");
  await N.p.setInputFiles("dialog [name=copy]", { name: "c.json", mimeType: "application/json", buffer: fs.readFileSync(file) }); await N.p.getByText("0 added.").waitFor({ timeout: 5000 });
  await N.p.setInputFiles("dialog [name=copy]", { name: "x.json", mimeType: "application/json", buffer: Buffer.from("{}") }); await N.p.getByText("not a copy").waitFor({ timeout: 5000 });
  T.check((await live(N.p)).length === mine.length + 1, "loaded twice nothing doubles, and a wrong file is refused");
  // lines nobody can understand are left out and said, the others come in
  const line = (o) => Object.assign({ k: "mark", dua: "sabah", occ: "Ramadan", year: 2021, day: null, s: "tick", t: 1 }, o), before2 = (await live(N.p)).length;
  const typed = { app: "asmau-sahifa", version: 1, marks: [line({ id: "ok1" }), line({ id: "bad1", dua: "kumail" }), line({ id: "bad2", s: "tik" }), line({ id: "ok2", s: "ring", day: "2021-05-02" }), line({ id: "ok1", year: 2020 }), line({ id: "bad3", s: undefined }), line({ id: "bad4", year: "20x1" }), line({ id: "bad5", day: "2021-02-31" }), line({ id: "Bad 6" }), line({ id: "ok3", s: "none" })] };
  await N.p.setInputFiles("dialog [name=copy]", { name: "t.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(typed)) }); await N.p.getByText("3 added.").waitFor({ timeout: 5000 });
  const told = await N.p.locator("dialog .say li").allTextContents(), now2 = await live(N.p);
  T.check(now2.length === before2 + 3 && !now2.some((x) => /^bad/i.test(x.id)) && now2.find((x) => x.id === "ok1").year === 2021 && now2.find((x) => x.id === "ok2").s === "ring", "a copy with typing mistakes: the good lines are added, no bad one becomes a tick");
  T.check(told.length === 7 && /^Line 2 \(Ramadan 2021\): there is no dua called “kumail”/.test(told[0]) && /^Line 3 .*“tik” is not a word for a mark/.test(told[1]) && /^Line 5 .*twice/.test(told[2]) && /^Line 6 .*missing/.test(told[3]) && /7 lines were left out/.test(await N.p.textContent("dialog")), "and it names each line that was left out, and the word");
  typed.marks[1].dua = "kumayl"; typed.marks[2].s = "tick"; await N.p.setInputFiles("dialog [name=copy]", { name: "t.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(typed)) }); await N.p.getByText("2 added.").waitFor({ timeout: 5000 });
  T.check((await live(N.p)).length === before2 + 5, "the corrected file adds only what was missing"); await N.c.close();

  // ---------- the family code
  await p.getByRole("button", { name: "I have a code" }).click(); await p.locator("dialog [name=code]").pressSequentially(CODE.toLowerCase()); await p.getByRole("button", { name: "Use this code" }).click(); await p.getByText("Everything is kept online.").waitFor({ timeout: 15000 });
  const all = await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("sahifa:m:")).length);
  T.check(online() === all && all > 5, "with the family code every mark is one small entry online (" + online() + ")");
  T.check([...fake.store.values()].every((v) => !v.bytes.includes(Buffer.from("Ramadan")) && v.bytes.length < 600), "locked before it leaves the device, and small");
  const B = await device(); await B.c.addInitScript((c) => localStorage.setItem("asmau-sync-code", c), CODE); await open(B.p, HOME); await sync(B.p);
  const sorted = (x) => JSON.stringify(x.sort((a, b) => (a.id < b.id ? -1 : 1)));
  T.check(sorted(await live(B.p)) === sorted(await live(p)) && await B.p.locator("#nowText", { hasText: "30 days 2026" }).waitFor({ timeout: 5000 }).then(() => true, () => false), "an empty device with the code gets all marks back, and the occasion");   // (the page repaints in its next frame)
  // both without internet, one mark each
  const add = (q, occ) => q.evaluate((o) => window.SahifaMarks.save({ k: "mark", dua: "sabah", occ: o, year: 2026, s: "tick" }).id, occ);
  await A.c.setOffline(true); await B.c.setOffline(true); await A.c.route(REAL + "/**", (r) => r.abort()); await B.c.route(REAL + "/**", (r) => r.abort());
  const a1 = await add(p, "from A"), b1 = await add(B.p, "from B"); await sync(p); await sync(B.p);
  T.check((await p.evaluate(() => window.SahifaMarks.state().s)) === "later", "without internet a mark waits on the device");
  await A.c.unroute(REAL + "/**"); await B.c.unroute(REAL + "/**"); await useFakeWorker(A.c, REAL, fake.url); await useFakeWorker(B.c, REAL, fake.url); await A.c.setOffline(false); await B.c.setOffline(false);
  await sync(p); await sync(B.p); await sync(p);
  const both = async (q) => (await live(q)).filter((x) => x.id === a1 || x.id === b1).length;
  T.check((await both(p)) === 2 && (await both(B.p)) === 2, "two devices without internet, then both online: both marks are on both");
  await B.p.evaluate((id) => window.SahifaMarks.remove(id), a1); await sync(B.p); await sync(p); await sync(B.p); await sync(p);
  T.check((await both(p)) === 1 && (await both(B.p)) === 1, "deleted on one, it is gone on the other and does not come back");
  await p.evaluate((id) => window.SahifaMarks.change(id, { occ: "later word" }), b1); await sync(p); await sync(B.p);
  T.check((await live(B.p)).some((x) => x.id === b1 && x.occ === "later word"), "a change reaches the other device");

  // ---------- "Delete my online copy" lasts for the marks, on every device, until the reader asks for them online again
  const off = (q) => q.evaluate(() => window.SahifaMarks.stopped()), held = (q) => live(q).then((x) => x.length), wipe = (q) => q.evaluate(() => window.AsmauSync.removeAll());
  const said = (q) => q.locator("#stopped"), again = (q) => said(q).getByRole("button", { name: "Keep them online again" });
  await open(p, HOME); await sync(p); T.check(await said(p).isHidden() && !note(), "as long as nothing was deleted online, the page says nothing about it");
  const had = { on: online(), a: await held(p), b: await held(B.p) }, gone = await wipe(p);
  T.check(gone.marks === had.on && gone.deleted === 0 && online() === 0 && note() && fake.store.size === 2, "“Delete my online copy”: every mark is gone online, one small note stays (and one for the recordings), and marks are not counted as recordings " + JSON.stringify(gone));
  T.check([...fake.store.values()].every((v) => !v.bytes.includes(Buffer.from("keep"))), "the note is locked too");
  await open(p, HOME); await sync(p); await add(p, "after deleting"); await sync(p);
  T.check(online() === 0 && (await held(p)) === had.a + 1, "the marks stay on the device and do not go up again, not by opening Sahifa and not by a new mark");
  T.check(await said(p).isVisible() && /was deleted.*marks on your devices stay.*don’t go online again by themselves/.test(await said(p).textContent()) && (await said(p).locator("button").count()) === 1, "the page says so, with one button");
  await p.click("#keepBtn"); T.check((await p.locator("dialog .stopped button").count()) === 1 && !/Your marks are kept with your family code/.test(await p.textContent("dialog")), "and so does “Keep my marks”, which no longer says that they are kept online"); await p.keyboard.press("Escape");
  await sync(B.p); await add(B.p, "on the second"); await sync(B.p); await open(B.p, HOME); await sync(B.p);
  T.check(online() === 0 && (await held(B.p)) === had.b + 1 && await off(B.p) && await said(B.p).isVisible(), "a second device with the same code does not put them back either, keeps its marks, and says so");
  const F = await device(); await open(F.p, HOME); await add(F.p, "a third device"); await F.p.click("#keepBtn"); await F.p.getByRole("button", { name: "I have a code" }).click(); await F.p.fill("dialog [name=code]", CODE); await F.p.getByRole("button", { name: "Use this code" }).click(); await F.p.locator("dialog .stopped").waitFor({ timeout: 10000 });
  T.check(online() === 0 && (await held(F.p)) === 1, "nor does a device that gets the code only now"); await F.c.close();
  await A.c.route(REAL + "/**", (r) => r.abort()); await again(p).click(); await said(p).getByText("needs internet").waitFor({ timeout: 10000 });
  T.check(await off(p) && await again(p).isEnabled(), "the button without internet: it says so, and nothing changes"); await A.c.unroute(REAL + "/**"); await useFakeWorker(A.c, REAL, fake.url);
  await again(p).click(); await said(p).waitFor({ state: "hidden", timeout: 15000 }); await sync(p); await sync(B.p); await sync(p);
  T.check(!(await off(p)) && !(await off(B.p)) && online() > had.on && sorted(await live(p)) === sorted(await live(B.p)), "one tap on “Keep them online again”: online on all devices, with what was marked meanwhile on both");
  T.check(await said(B.p).isHidden(), "and the second device stops saying it");
  // deleted by an older copy of Asmau, or because nobody used the code for a year: no note, everything is gone
  fake.store.clear(); await sync(B.p); T.check(online() === 0 && await off(B.p) && note(), "gone online without a note (an older Asmau, a year without use): the marks do not go up by themselves either");
  await sync(p); T.check(online() === 0 && await off(p), "nor from the other device"); await open(B.p, HOME); await sync(B.p); await again(B.p).click(); await said(B.p).waitFor({ state: "hidden", timeout: 15000 }); await sync(p);
  T.check(online() > had.on && !(await off(p)), "and the button works on any of them");
  // deleted at the very moment when the other device is sending
  await B.c.route(REAL + "/**", (r) => r.abort()); for (const o of ["s1", "s2", "s3", "s4", "s5"]) await add(B.p, o); await B.c.unroute(REAL + "/**"); await useFakeWorker(B.c, REAL, fake.url);
  let cut = null; await B.c.route(REAL + "/**", async (r) => { if (r.request().method() === "PUT" && !cut) { cut = wipe(p); } if (cut) await cut; await r.fallback(); }); const h0 = await held(B.p); await sync(B.p);
  T.check(cut && online() === 0 && note() && await off(B.p) && (await held(B.p)) === h0, "deleted while the other device is sending: what it sent is taken away again, and it keeps all its marks"); await B.c.unroute(REAL + "/**"); await useFakeWorker(B.c, REAL, fake.url);
  // another family code has nothing to do with it
  const G = await device(); await G.c.addInitScript(() => localStorage.setItem("asmau-sync-code", "QRSTUVWXYZ234567")); await open(G.p, HOME); await add(G.p, "other"); await sync(G.p); T.check(!(await off(G.p)) && online() >= 1, "another family code is not touched by it"); await wipe(G.p); await G.c.close();
  await p.evaluate(() => window.SahifaMarks.keepOnline()); await sync(B.p); await sync(p);
  // a check that began before the tap and fails after it: the tap still counts
  await wipe(p); await sync(p); await open(p, HOME); await sync(p); let fail = null; const hold = new Promise((r) => { fail = r; });
  await A.c.route(REAL + "/**", async (r) => { await hold; await r.abort(); }, { times: 1 }); await p.evaluate(() => { window.__old = window.SahifaMarks.sync(); }); await p.waitForTimeout(200); await again(p).click(); await p.waitForTimeout(100); fail();
  T.check(await said(p).waitFor({ state: "hidden", timeout: 15000 }).then(() => true, () => false) && !(await off(p)) && online() > 5, "a tap on “Keep them online again” while an older check is still under way is not lost when that check fails"); await sync(B.p);
  // the year: one plain line, with and without a code, and opening Sahifa really counts
  const YEAR = "A code nobody uses for a year is deleted online. Opening Sahifa counts as use.", E = await device(); await open(E.p, HOME); await E.p.click("#keepBtn");
  T.check((await E.p.locator("dialog [data-year]").allTextContents()).join() === YEAR, "“Keep my marks” says what happens after a year, before a code is made"); await E.c.close();
  await open(p, HOME); await p.click("#keepBtn"); T.check((await p.locator("dialog [data-year]").allTextContents()).join() === YEAR, "and with a code");
  for (const u of [HOME, K]) { const asks = []; const f = (r) => { if (r.url().startsWith(REAL + "/v1/")) asks.push(r.method()); }; p.on("request", f); await open(p, u); await p.waitForTimeout(800); p.off("request", f); T.check(asks.includes("GET"), "opening " + (u === K ? "a dua" : "the first page") + " asks the server with the code (tests/worker.test.mjs: that counts as use)"); }

  // ---------- beside the recordings of the stories and the Wird
  const clips = (q) => q.evaluate(() => window.AsmauNarration.exportAll().then((b) => b.clips.map((c) => c.key)));
  const Q = await device(); await Q.c.addInitScript((c) => localStorage.setItem("asmau-sync-code", c), CODE);
  await Q.p.goto(site.url + "tools/record-voice/index.html", { waitUntil: "networkidle" }); await Q.p.locator("#syncStopped").waitFor({ timeout: 20000 });
  T.check(online() > 5 && !(await off(p)), "“Keep them online again” in Sahifa is for the marks: the recordings have their own button in My recordings"); await Q.p.click("#syncAgain"); await Q.p.waitForFunction(() => /Done|Could not/.test(document.getElementById("syncStatus").textContent), null, { timeout: 20000 });
  T.check(!(await clips(Q.p)).length && /Sent 0, received 0/.test(await Q.p.textContent("#syncStatus")), "the stories' recording page takes no mark for a recording: " + (await Q.p.textContent("#syncStatus")));
  T.check(/Online space used: 0\.0 MB of 25\.0 MB/.test(await Q.p.textContent("#syncUsage")), "and its count of the online space is right");
  await Q.p.evaluate(() => window.AsmauNarration.saveRecordedClip("yusuf", "t", new Blob([new Uint8Array(900)], { type: "audio/mpeg" })).then(() => window.AsmauSync.sync()));
  T.check([...fake.store.keys()].some((k) => k.endsWith("/yusuf:t")) && online() > 5, "a recording goes online beside them"); await sync(B.p); T.check(!(await B.p.evaluate(() => Object.keys(localStorage).some((k) => /yusuf/.test(k)))), "and is not taken for a mark");
  await Q.p.goto(site.url + "wird/recordings/", { waitUntil: "networkidle" }); T.check((await Q.p.evaluate(() => new Promise((res) => { const r = indexedDB.open("asmau-voice", 1); r.onsuccess = () => { const q = r.result.transaction("clips").objectStore("clips").getAllKeys(); q.onsuccess = () => res(q.result.join()); }; }))) === "yusuf:t", "nor do marks turn up in the Wird"); await Q.c.close();
  // a phone that still has the sync code from before the duas
  const old = execSync("git show 90e448f:shared/sync.js", { cwd: ROOT, encoding: "utf8" });
  const O = await device(); await O.c.addInitScript((c) => localStorage.setItem("asmau-sync-code", c), CODE); await O.c.route("**/shared/sync.js", (r) => r.fulfill({ contentType: "text/javascript", body: old }));
  await O.p.goto(site.url + "tools/record-voice/index.html", { waitUntil: "networkidle" }); await O.p.waitForFunction(() => window.AsmauNarration && /Done|Could not/.test(document.getElementById("syncStatus").textContent), null, { timeout: 20000 }).catch(() => {});
  T.check((await clips(O.p)).join() === "yusuf:t" && online() > 5, "an older saved copy of Asmau does not take or delete marks either"); await O.c.close();

  // ---------- a browser that keeps nothing
  const X = await device(); await X.c.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error("no"); }; }); await open(X.p, K); await X.p.click("#readBtn");
  T.check(/not saved/.test(await X.p.textContent("#said")), "where nothing can be kept, it says so and draws no tick"); await X.c.close();
  await B.c.close(); await A.c.close();

  // ---------- without internet, next to Asmau's own offline copy (the files as they are, without the sample)
  const W = await device({ serviceWorkers: "allow", real: true }), w = W.p;
  await w.goto(site.url, { waitUntil: "networkidle" }); await w.evaluate(() => navigator.serviceWorker.ready); await w.waitForFunction(async () => (await (await caches.open("asmau-files")).keys()).length > 20, null, { timeout: 20000 });
  const games = () => w.evaluate(async () => (await (await caches.open("asmau-files")).keys()).map((r) => r.url));
  const kept = await games(); T.check(!kept.some((u) => u.includes("/" + S.AT + "/")), "visiting Asmau does not download the duas");
  await w.goto(HOME); await w.waitForFunction((at) => navigator.serviceWorker.controller && navigator.serviceWorker.controller.scriptURL.endsWith(at), "/" + S.AT + "/sw.js", { timeout: 20000 });
  await w.evaluate(() => { window.SahifaMarks.setNow("Ramadan", 2026); window.SahifaMarks.tick("kumayl"); });
  await W.c.setOffline(true); await open(w, K);
  T.check((await w.locator("#slipEnd .tick:not(.dash)").count()) === 1 && (S.real ? (await w.locator(".part").count()) === dua.parts.length : await w.locator("#missing").isVisible()), "a dua never opened before opens without internet, with its marks");
  await w.click("#readBtn"); T.check((await w.locator("#slipEnd .tick:not(.dash)").count()) === 2, "and a tick can be made");
  T.check((await games()).length === kept.length, "Asmau's saved games are left alone");
  await w.goto(site.url, { waitUntil: "load" }); T.check(/Asmau/.test(await w.textContent("h1")), "and Asmau itself still opens");
  await W.c.setOffline(false); await w.goto(site.url + "reset.html", { waitUntil: "networkidle" }); const btn = w.locator("button").first(); if (await btn.count()) await btn.click().catch(() => {}); await w.waitForTimeout(1500);
  await w.goto(HOME); T.check((await w.evaluate(() => window.SahifaMarks.count())) === 2, "refreshing Asmau keeps the marks");
  await W.c.close();

  T.check(!errs.length, "no errors on the pages" + (errs.length ? ": " + errs.slice(0, 3).join(" | ") : ""));
  await browser.close(); await site.close(); await fake.close();
  return T.done();
};
