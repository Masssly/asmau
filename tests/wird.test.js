// asmau.org/wird (built in Masssly/wird-al-latif): it uses this site's recorder, storage, family code and address, so
// what the two share is tested here: own voice, listening, the offline copies living side by side, the move from the old address.
"use strict";
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { serve, fakeWorker, useFakeWorker, checker } = require("./lib");

module.exports = async function () {
  const T = checker("wird"), root = path.join(__dirname, ".."), site = await serve(root), fake = await fakeWorker(), errs = [];
  const browser = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
  const REAL = JSON.parse(fs.readFileSync(path.join(root, "config.json"), "utf8")).server;
  const U = site.url + "wird/", shots = process.env.WIRD_SHOTS;
  const shot = (p, n) => shots ? p.screenshot({ path: path.join(shots, n + ".png") }) : null;
  const phone = { viewport: { width: 390, height: 844 }, permissions: ["microphone"] };
  const keys = (p) => p.evaluate(() => new Promise((res) => { const r = indexedDB.open("asmau-voice", 1); r.onsuccess = () => { const q = r.result.transaction("clips").objectStore("clips").getAllKeys(); q.onsuccess = () => { r.result.close(); res(q.result); }; }; }));
  const record = async (p, id) => {
    const card = p.locator("#" + id);
    await card.getByRole("button", { name: "Record", exact: true }).click(); await p.waitForTimeout(1500);
    await card.getByRole("button", { name: "Stop", exact: true }).click();
    await card.getByText(/✓ Saved (and sent|on this device\.)/).waitFor({ timeout: 15000 });
  };
  const evening = async (p) => { await p.getByRole("radio", { name: /Evening/ }).click(); };
  const morning = async (p) => { await p.getByRole("radio", { name: /Morning/ }).click(); };

  // ---- the site, and recording in one's own voice, with a family code on this device
  const A = await browser.newContext({ ...phone, serviceWorkers: "block" }); await useFakeWorker(A, REAL, fake.url);
  await A.addInitScript(() => { if (!localStorage.getItem("asmau-sync-code")) localStorage.setItem("asmau-sync-code", "ABCDEFGHJKLMNPQR"); });
  const p = await A.newPage(); p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => { if (/hydrat/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await p.goto(U, { waitUntil: "networkidle" }); await shot(p, "1-home");
  T.check((await p.getAttribute('link[rel="canonical"]', "href")) === "https://asmau.org/wird/", "the home page names asmau.org/wird as its address");
  await p.getByRole("link", { name: /English/ }).click(); await p.getByRole("button", { name: "Record your voice" }).waitFor();
  T.check(/\/wird\/en\/?$/.test(p.url()) && (await p.locator("article").count()) === 46, "the reader opens with its 46 lines");
  await morning(p); await shot(p, "2-reader");
  T.check(!(await p.getByRole("button", { name: /^Listen$|Play your recording/ }).count()), "everyone starts from scratch: nobody's voice comes with it");
  await p.getByRole("button", { name: "Record your voice" }).click();
  await record(p, "ikhlas"); await shot(p, "3-recorded");
  T.check((await keys(p)).join() === "wird:ikhlas", "a recording is kept beside the family's story recordings, as wird:ikhlas");
  T.check(/1 of 46/.test(await p.textContent("main")), "the count of recorded lines goes up");
  T.check([...fake.store.keys()].some((k) => k.endsWith("/wird:ikhlas")), "with a family code it is sent to the other devices");
  await record(p, "bika-asbahna");
  T.check((await keys(p)).includes("wird:bika-asbahna.morning"), "a line whose words change is recorded for the morning");
  await evening(p);
  T.check(await p.locator("#bika-asbahna").getByRole("button", { name: "Record", exact: true }).isVisible(), "and waits to be recorded for the evening");
  await morning(p);

  // ---- listening
  await p.getByRole("button", { name: "Done recording" }).click();
  await p.locator("#ikhlas").getByRole("button", { name: "Play your recording" }).click();
  const bar = p.getByRole("group", { name: "Your recording" });
  T.check(/Your voice/.test(await bar.textContent()), "the reader's own recording is played");
  await p.waitForTimeout(400); await shot(p, "4-playing");
  for (const n of [1, 2, 3]) await bar.getByText(new RegExp(n + " of 3")).waitFor({ timeout: 8000 });
  await bar.waitFor({ state: "detached", timeout: 8000 });
  T.check(true, "a line said three times plays three times, and stops");
  await p.locator("#bika-asbahna").getByRole("button", { name: "Play your recording" }).click();
  T.check(!/ of /.test(await bar.textContent()), "a line said once plays once");
  await bar.waitFor({ state: "detached", timeout: 8000 });
  await p.getByRole("button", { name: "Listen", exact: true }).first().click();
  const now = () => bar.textContent();
  T.check(/1 of 3/.test(await now()), "listening repeats a line as often as it is said");
  await bar.getByRole("button", { name: "Pause" }).click(); await bar.getByRole("button", { name: "Play", exact: true }).waitFor({ timeout: 3000 }); T.check(true, "pause");
  await bar.getByRole("button", { name: "Play", exact: true }).click();
  await bar.getByText(/^33\. |^Line 33/).waitFor({ timeout: 20000 });
  T.check(true, "then goes on to the next line recorded");
  await evening(p); T.check(!(await bar.count()), "changing to the evening stops the recitation");
  T.check(!(await p.locator("#bika-asbahna").getByRole("button", { name: "Play your recording" }).count()), "a recording of the morning words is not offered in the evening");
  await p.getByRole("button", { name: "Reading settings" }).click(); await p.waitForTimeout(700); await shot(p, "5-settings");
  await p.keyboard.press("Escape"); await p.waitForTimeout(500);

  // ---- removing
  await p.locator("#ikhlas").getByRole("button", { name: "Record this line in your voice" }).click();
  await p.locator("#ikhlas").getByRole("button", { name: "Remove" }).click();
  T.check((await keys(p)).includes("wird:ikhlas"), "one tap on Remove does not remove yet");
  await p.locator("#ikhlas").getByRole("button", { name: "Tap again to remove" }).click(); await p.waitForTimeout(800);
  T.check(!(await keys(p)).includes("wird:ikhlas") && ![...fake.store.keys()].some((k) => k.endsWith("/wird:ikhlas")), "the second removes it, here and online");
  // Asmau's own recording page is not confused by recordings that are no game's
  await p.goto(site.url + "tools/record-voice/index.html", { waitUntil: "networkidle" });
  T.check((await p.locator(".row").count()) > 0, "Asmau's recording page still works beside them");
  // back with a language chosen before
  await p.goto(U, { waitUntil: "networkidle" });
  T.check(await p.getByRole("link", { name: /Read this (morning|evening)’s wird · English/ }).isVisible(), "the home page offers to go on in the language read last");
  for (const l of ["dag", "de", "ha", "about", "sources", "recordings"]) { const r = await p.goto(U + l + "/", { waitUntil: "networkidle" }); if (r.status() !== 200) errs.push(l + " " + r.status()); }
  // a second device, with the family code typed into the wird itself
  const B = await browser.newContext({ ...phone, serviceWorkers: "block" }); await useFakeWorker(B, REAL, fake.url);
  const pb = await B.newPage(); pb.on("pageerror", (e) => errs.push(e.message));
  await pb.goto(U + "en/", { waitUntil: "networkidle" }); await pb.getByRole("button", { name: "Record your voice" }).waitFor(); await morning(pb);
  await pb.getByRole("button", { name: "Reading settings" }).click(); await pb.waitForTimeout(700);
  T.check(!(await pb.locator("[role=dialog] input").count()), "nothing is typed in the pull-up sheet: an iPhone's keyboard pushes it around");
  await pb.getByRole("link", { name: "Family code and other devices" }).click(); await pb.getByLabel("Family code").waitFor();
  await pb.getByLabel("Family code").pressSequentially("abcdefghjklmnpqr");
  T.check((await pb.getByLabel("Family code").inputValue()) === "ABCD-EFGH-JKLM-NPQR", "the dashes of a family code write themselves");
  await pb.getByLabel("Family code").scrollIntoViewIfNeeded(); await shot(pb, "7-code");
  await pb.getByRole("button", { name: "Use code" }).click(); await pb.getByText(/Done\. Sent 0, received 1/).waitFor({ timeout: 20000 });
  await pb.getByRole("link", { name: "Back" }).click(); await pb.getByRole("button", { name: "Record your voice" }).waitFor(); await morning(pb);
  await pb.locator("#bika-asbahna").getByRole("button", { name: "Play your recording" }).waitFor({ timeout: 8000 }); T.check(true, "with the family code the recordings arrive on another device");
  await B.close(); await A.close();

  // ---- settings brought along from the old address
  const M = await browser.newContext({ ...phone, serviceWorkers: "block" }), pm = await M.newPage();
  const keep = encodeURIComponent(JSON.stringify({ "wird:settings": '{"size":3,"theme":"dark"}', "asmau-sync-code": "EVIL" }));
  await pm.goto(U + "en/#keep=" + keep, { waitUntil: "networkidle" });
  T.check(await pm.evaluate(() => /"size":3/.test(localStorage.getItem("wird:settings")) && !localStorage.getItem("asmau-sync-code") && !location.hash && document.documentElement.classList.contains("dark")), "settings from the old address are kept, nothing else is taken from the link");
  await pm.waitForTimeout(300); await shot(pm, "6-dark"); await M.close();

  // ---- without internet, next to Asmau's own offline copy
  const O = await browser.newContext(phone), po = await O.newPage(); po.on("pageerror", (e) => errs.push(e.message));
  await po.goto(site.url, { waitUntil: "networkidle" }); await po.evaluate(() => navigator.serviceWorker.ready);
  await po.waitForFunction(async () => { const c = await caches.open("asmau-files"); return (await c.keys()).length > 20; }, null, { timeout: 20000 });
  const games = () => po.evaluate(async () => (await (await caches.open("asmau-files")).keys()).length);
  const before = await games();
  T.check(await po.evaluate(async () => !(await (await caches.open("asmau-files")).keys()).some((r) => /\/wird\//.test(r.url))), "visiting Asmau does not download the wird");
  await po.goto(U + "en/", { waitUntil: "networkidle" });
  await po.waitForFunction(() => navigator.serviceWorker.controller && /\/wird\/sw\.js$/.test(navigator.serviceWorker.controller.scriptURL), null, { timeout: 20000 });
  T.check((await games()) === before, "the wird's offline copy leaves Asmau's games alone");
  await po.reload({ waitUntil: "networkidle" });
  await po.getByRole("button", { name: "Record your voice" }).click(); await record(po, "falaq");
  await O.setOffline(true);
  await po.goto(U + "de/", { waitUntil: "load" });
  T.check((await po.locator("article").count()) === 46, "without internet a language never opened before still opens");
  await po.getByRole("button", { name: "Record your voice" }).waitFor({ timeout: 8000 });
  T.check(true, "and recording is still offered");
  await po.locator("#falaq").getByRole("button", { name: "Play your recording" }).click(); await po.getByRole("group", { name: "Your recording" }).waitFor({ timeout: 4000 });
  T.check(true, "and one's own recording plays");
  await po.goto(site.url, { waitUntil: "load" }); await po.waitForTimeout(800);
  T.check(/Asmau/.test(await po.textContent("h1")), "Asmau itself still opens without internet");

  T.check(!errs.length, "no errors on the pages" + (errs.length ? ": " + errs.slice(0, 3).join(" | ") : ""));
  await browser.close(); await site.close(); await fake.close();
  return T.done();
};
