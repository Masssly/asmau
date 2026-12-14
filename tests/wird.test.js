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
  // the recording screen: the red button, then the same again
  const record = async (p) => {
    await p.getByRole("button", { name: "Start recording" }).click(); await p.getByText(/^Recording 0:/).waitFor({ timeout: 8000 }); await p.waitForTimeout(1300);
    await p.getByRole("button", { name: "Stop recording" }).click();
    await p.getByText(/✓ Saved (and sent|on this device\.)/).waitFor({ timeout: 15000 });
  };
  const line = (p) => p.getByTestId("line"), place = (p, n) => p.getByText(n + " / 46", { exact: true }).waitFor({ timeout: 8000 });
  const press = (p, name) => p.getByRole("button", { name, exact: true }).click();
  const goTo = async (p, n) => { for (let i = 0; i < 46 && !(await p.getByText(n + " / 46", { exact: true }).count()); i++) await press(p, "Next"); await place(p, n); };
  const evening = async (p) => { await p.getByRole("radio", { name: /Evening/ }).click(); };
  const morning = async (p) => { await p.getByRole("radio", { name: /Morning/ }).click(); };

  // ---- the site, and recording in one's own voice, with a family code on this device
  const A = await browser.newContext({ ...phone, serviceWorkers: "block" }); await useFakeWorker(A, REAL, fake.url);
  await A.addInitScript(() => { if (!localStorage.getItem("asmau-sync-code")) localStorage.setItem("asmau-sync-code", "ABCDEFGHJKLMNPQR"); });
  const p = await A.newPage(); p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => { if (/hydrat/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await p.goto(U, { waitUntil: "networkidle" }); await shot(p, "1-home");
  T.check((await p.getAttribute('link[rel="canonical"]', "href")) === "https://asmau.org/wird/", "the home page names asmau.org/wird as its address");
  await p.getByRole("link", { name: /English/ }).click(); await place(p, 1); await morning(p); await shot(p, "2-one-line");
  T.check(/\/wird\/en\/?$/.test(p.url()) && !(await p.locator("article").count()), "the wird opens with one line on the screen");
  T.check(!(await p.getByRole("button", { name: "Listen", exact: true }).count()), "everyone starts from scratch: nobody's voice comes with it");

  // ---- reading: a tap for each time it is said
  await line(p).click(); await line(p).click(); await p.getByText("Said 2 of 3").waitFor(); await shot(p, "2b-said-two");
  await place(p, 1); await line(p).click(); await place(p, 2); T.check(true, "after the third tap the next line comes by itself");
  await line(p).click(); await p.waitForTimeout(150); T.check(/Said 0 of 3/.test(await p.textContent("body")), "a tap too many does not count for the next line");
  await p.waitForTimeout(500); await p.keyboard.press("ArrowLeft"); await place(p, 1); await p.getByText("Said · tap for the next line").waitFor(); T.check(true, "going back shows the line as said");
  await evening(p); await place(p, 1); await p.getByText("Said 0 of 3").waitFor(); T.check(true, "the evening counts for itself");
  await morning(p); await place(p, 2); T.check(true, "coming back, it opens at the first line not said yet");
  const tall = [];
  for (let i = 2; i <= 46; i++) { await place(p, i); const o = await line(p).evaluate((e) => [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight]); if (o[0] > 1) errs.push("line " + i + " is too wide"); if (o[1] > 1) tall.push(i); if (i === 8) await shot(p, "2c-long-passage"); await p.keyboard.press("ArrowRight"); }
  if (shots) console.log("  lines that scroll on a phone: " + tall.join(", "));
  await p.getByText("1 of 46 lines said").waitFor(); await shot(p, "2d-end"); T.check(true, "after the last line comes the end, with what is left");
  await press(p, "Go to the first line left"); await place(p, 2);
  await press(p, "Text"); await p.waitForTimeout(700); await shot(p, "5-settings");
  T.check(!(await p.locator("[role=dialog]").getByText(/Family code|Print/).count()), "the Text sheet is about the text only"); await p.keyboard.press("Escape"); await p.waitForTimeout(500);
  await press(p, "Long page"); T.check((await p.locator("article").count()) === 46, "the long page has all 46 lines"); await shot(p, "2e-long-page");
  T.check(!(await p.locator("article").getByRole("button", { name: /record/i }).count()), "without a microphone beside every line");
  await p.goto(U + "en/", { waitUntil: "networkidle" }); await p.locator("article").first().waitFor(); T.check(await p.locator("article").first().isVisible(), "who prefers the long page keeps it");
  await morning(p); await press(p, "One by one"); await place(p, 2);

  // ---- recording
  await p.keyboard.press("ArrowLeft"); await place(p, 1); await press(p, "Record"); await place(p, 1); await shot(p, "3-record");
  await record(p); await shot(p, "3b-recorded");
  T.check((await keys(p)).join() === "wird:ikhlas", "a recording is kept beside the family's story recordings, as wird:ikhlas");
  T.check(/1 of 46 recorded/.test(await p.textContent("body")), "the count of recorded lines goes up");
  T.check([...fake.store.keys()].some((k) => k.endsWith("/wird:ikhlas")), "with a family code it is sent to the other devices");
  await press(p, "Hear it"); await p.waitForTimeout(1800);
  await goTo(p, 33); await p.getByRole("button", { name: "Start recording" }).click(); await p.getByText(/^Recording 0:/).waitFor();
  await p.keyboard.press("ArrowRight"); await p.waitForTimeout(1300); T.check(await p.getByText("33 / 46", { exact: true }).count() === 1, "while recording, nothing moves to another line");
  await press(p, "Stop recording"); await p.getByText(/✓ Saved/).waitFor({ timeout: 15000 });
  T.check((await keys(p)).includes("wird:bika-asbahna.morning"), "a line whose words change is recorded for the morning");
  await evening(p); await p.getByText(/evening wording is recorded on its own/).waitFor(); T.check(true, "and waits to be recorded for the evening");
  await morning(p); await press(p, "Finish recording");

  // ---- listening
  const bar = p.getByRole("group", { name: "Your recording" }), now = () => bar.textContent();
  await press(p, "Long page");
  await p.locator("#ikhlas").getByRole("button", { name: "Play your recording" }).click();
  T.check(/Your voice/.test(await now()), "the reader's own recording is played");
  for (const n of [1, 2, 3]) await bar.getByText(new RegExp(n + " of 3")).waitFor({ timeout: 8000 });
  await bar.waitFor({ state: "detached", timeout: 8000 });
  T.check(true, "a line said three times plays three times, and stops");
  await p.locator("#bika-asbahna").getByRole("button", { name: "Play your recording" }).click();
  T.check(!/ of /.test(await now()), "a line said once plays once");
  await bar.waitFor({ state: "detached", timeout: 8000 });
  await evening(p); T.check(!(await p.locator("#bika-asbahna").getByRole("button", { name: "Play your recording" }).count()), "a recording of the morning words is not offered in the evening");
  await morning(p); await press(p, "One by one"); await place(p, 2); await p.keyboard.press("ArrowLeft"); await place(p, 1);
  await press(p, "Listen"); T.check(/1 of 3/.test(await now()), "listening repeats a line as often as it is said"); await p.waitForTimeout(300); await shot(p, "4-playing");
  await press(p, "Pause"); await bar.getByRole("button", { name: "Play", exact: true }).waitFor({ timeout: 3000 }); T.check(true, "pause");
  await bar.getByRole("button", { name: "Play", exact: true }).click();
  await place(p, 33).catch(() => place(p, 33)); T.check(true, "then goes on to the next line recorded, and the screen follows");
  await evening(p); T.check(!(await bar.count()), "changing to the evening stops the recitation"); await morning(p);

  // ---- removing
  for (let i = 0; i < 46 && !(await p.getByText("1 / 46", { exact: true }).count()); i++) await p.keyboard.press("ArrowLeft");
  await press(p, "Record"); for (let i = 0; i < 46 && !(await p.getByText("1 / 46", { exact: true }).count()); i++) await press(p, "Back");
  await press(p, "Remove"); await p.waitForTimeout(400);
  T.check((await keys(p)).includes("wird:ikhlas"), "one tap on Remove does not remove yet");
  await press(p, "Remove"); await p.waitForTimeout(800);
  T.check(!(await keys(p)).includes("wird:ikhlas") && ![...fake.store.keys()].some((k) => k.endsWith("/wird:ikhlas")), "the second removes it, here and online");
  // Asmau's own recording page is not confused by recordings that are no game's
  await p.goto(site.url + "tools/record-voice/index.html", { waitUntil: "networkidle" });
  T.check((await p.locator(".row").count()) > 0, "Asmau's recording page still works beside them");
  // back with a language chosen before
  await p.goto(U, { waitUntil: "networkidle" }); await p.waitForURL(/\/wird\/en\/?$/, { timeout: 8000 });
  T.check(true, "who has read before goes straight to the wird");
  await p.getByRole("link", { name: "Home" }).click(); await p.getByText("Choose a language").waitFor(); T.check(true, "and Home still shows the languages");
  // paper
  await p.getByRole("link", { name: "Print or PDF" }).click(); await p.getByRole("button", { name: "Print or save as PDF" }).waitFor(); await shot(p, "9-print");
  T.check((await p.locator(".paper article").count()) === 46 && (await p.locator(".paper").getByText("Evening", { exact: true }).count()) > 5, "on paper: all lines, morning and evening words both");
  await p.getByRole("radio", { name: "Morning", exact: true }).click(); T.check(!(await p.locator(".paper").getByText("Evening", { exact: true }).count()), "or only the morning");
  if (shots) { await p.pdf({ path: path.join(shots, "a4.pdf"), preferCSSPageSize: true, printBackground: true }); await p.getByRole("radio", { name: /A5/ }).click(); await p.getByRole("radio", { name: "Both" }).click(); await p.pdf({ path: path.join(shots, "a5.pdf"), preferCSSPageSize: true, printBackground: true }); }
  for (const l of ["dag", "de", "ha", "about", "sources", "recordings", "print"]) { const r = await p.goto(U + l + "/", { waitUntil: "networkidle" }); if (r.status() !== 200) errs.push(l + " " + r.status()); }
  // a second device, with the family code typed into the wird itself
  const B = await browser.newContext({ ...phone, serviceWorkers: "block" }); await useFakeWorker(B, REAL, fake.url);
  const pb = await B.newPage(); pb.on("pageerror", (e) => errs.push(e.message));
  await pb.goto(U + "en/", { waitUntil: "networkidle" }); await place(pb, 1); await morning(pb);
  await pb.getByRole("link", { name: "Home" }).click(); await pb.getByRole("link", { name: "My recordings" }).click(); await pb.getByLabel("Family code").waitFor();
  await pb.getByLabel("Family code").pressSequentially("abcdefghjklmnpqr");
  T.check((await pb.getByLabel("Family code").inputValue()) === "ABCD-EFGH-JKLM-NPQR", "the dashes of a family code write themselves");
  await pb.getByLabel("Family code").scrollIntoViewIfNeeded(); await shot(pb, "7-code");
  await pb.getByRole("button", { name: "Use code" }).click(); await pb.getByText(/Done\. Sent 0, received 1/).waitFor({ timeout: 20000 });
  await pb.getByRole("link", { name: "Open the wird" }).click(); await place(pb, 1); await morning(pb);
  await pb.getByRole("button", { name: "Listen", exact: true }).waitFor({ timeout: 8000 }); T.check(true, "with the family code the recordings arrive on another device");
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
  await place(po, 1); await press(po, "Record"); await record(po);
  await O.setOffline(true);
  await po.goto(U + "de/", { waitUntil: "load" });
  await place(po, 1); T.check(true, "without internet a language never opened before still opens");
  await po.getByRole("button", { name: "Record", exact: true }).waitFor({ timeout: 8000 });
  T.check(true, "and recording is still offered");
  await press(po, "Listen"); await po.getByRole("group", { name: "Your recording" }).waitFor({ timeout: 4000 });
  T.check(true, "and one's own recording plays");
  await po.goto(site.url, { waitUntil: "load" }); await po.waitForTimeout(800);
  T.check(/Asmau/.test(await po.textContent("h1")), "Asmau itself still opens without internet");

  T.check(!errs.length, "no errors on the pages" + (errs.length ? ": " + errs.slice(0, 3).join(" | ") : ""));
  await browser.close(); await site.close(); await fake.close();
  return T.done();
};
