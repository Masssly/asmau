// Sync between two devices through a fake of the Worker: the code, MP3 conversion, redo replaces, removal, limit.
const path = require("path");
const { execSync } = require("child_process");
const { chromium } = require("playwright");
const { serve, fakeWorker, useFakeWorker, checker } = require("./lib");

// "Delete my online copy" lasts for the recordings on every device, and never costs a device a recording
async function lasting(T, { site, fake, browser, REAL, root, errs }) {
  const CODE = "QRSTUVWXYZ234567", U = site.url + "tools/record-voice/index.html", J = site.url + "tools/record-voice/join.html";
  const older = (rev) => execSync("git show " + rev + ":shared/sync.js", { cwd: root, encoding: "utf8" });
  // a phone with the family code. `old`: it still has the sync code of that release
  const phone = async (old) => {
    const c = await browser.newContext({ serviceWorkers: "block" }); await useFakeWorker(c, REAL, fake.url);
    if (old) await c.route("**/shared/sync.js", (r) => r.fulfill({ contentType: "text/javascript", body: older(old) }));
    const p = await c.newPage(); p.on("pageerror", (e) => errs.push(e.message)); await p.goto(site.url + "impressum.html");
    await p.evaluate((x) => localStorage.setItem("asmau-sync-code", x), CODE);
    // a page with only the scripts, so that nothing syncs unless the test says so
    const bare = async () => { await p.goto(site.url + "impressum.html"); for (const f of ["config", "narration", "sync"]) await p.addScriptTag({ url: site.url + "shared/" + f + ".js" }); };
    await bare();
    return { c, p, bare,
      save: (key, words) => p.evaluate(([k, w]) => window.AsmauNarration.saveRecordedClip(k.split(":")[0], k.split(":")[1], new Blob([w], { type: "audio/mpeg" })), [key, words]),
      record: (key, words) => p.evaluate(async ([k, w]) => { const b = new Blob([w], { type: "audio/mpeg" }); await window.AsmauNarration.saveRecordedClip(k.split(":")[0], k.split(":")[1], b); return window.AsmauSync.pushOne(k, b).catch((e) => "failed"); }, [key, words]),
      remove: (key) => p.evaluate(async (k) => { await window.AsmauNarration.deleteRecordedClip(k.split(":")[0], k.split(":")[1]); return window.AsmauSync.dropOne(k).catch(() => "failed"); }, key),
      sync: () => p.evaluate(() => window.AsmauSync.sync().catch((e) => ({ failed: e.message }))), wipe: () => p.evaluate(() => window.AsmauSync.removeAll()), again: () => p.evaluate(() => window.AsmauSync.keepOnline().catch((e) => ({ failed: e.message }))),
      off: () => p.evaluate(() => window.AsmauSync.stopped()),
      has: () => p.evaluate(async () => (await window.AsmauNarration.exportAll()).clips.map((c) => c.key.split(":")[1] + "=" + atob(c.data)).sort().join()),
      cut: async () => { await c.route(REAL + "/**", (r) => r.abort()); }, back: async () => { await c.unroute(REAL + "/**"); await useFakeWorker(c, REAL, fake.url); } };
  };
  const online = () => [...fake.store.keys()].map((k) => k.replace(/.*\//, "")).filter((n) => /:/.test(n) && !/^del\./.test(n)).sort().join(), note = () => [...fake.store.keys()].some((k) => k.endsWith("/del._online"));
  const fresh = async (...old) => { fake.store.clear(); const out = []; for (const o of old) out.push(await phone(o)); return out; }, end = (...x) => Promise.all(x.map((y) => y.c.close()));

  let [A, B, C] = await fresh(null, null, null);
  await A.save("yusuf:a", "one"); await A.save("wird:b", "two"); await A.sync(); await B.sync(); await B.save("yusuf:c", "three"); await B.sync(); await A.sync(); await C.save("yusuf:d", "four");
  const all = "a=one,b=two,c=three"; T.check((await A.has()) === all && (await B.has()) === all && online() === "wird:b,yusuf:a,yusuf:c", "two phones with the same recordings, stories and Wird");
  const gone = await A.wipe(); T.check(gone.deleted === 3 && gone.marks === 0 && !online() && note() && (await A.off()), "deleted online: nothing but the note is left there");
  T.check([...fake.store.values()].every((v) => !v.bytes.includes(Buffer.from("keep"))), "the note is locked too");
  await A.bare(); const s1 = await A.sync(), s2 = await B.sync(), s3 = await C.sync();
  T.check(s1.stopped && s2.stopped && s3.stopped && !online() && (await A.has()) === all && (await B.has()) === all && (await C.has()) === "d=four", "no phone puts them back, not even one that never sent anything, and each keeps every recording");
  T.check((await A.record("yusuf:a", "one again")) === false && (await B.remove("yusuf:c")) === false && !online() && ![...fake.store.keys()].some((k) => /del\.yusuf/.test(k)), "a new recording stays on its phone; one that is removed is removed only there, and its name does not go online");
  await A.sync(); await B.sync(); T.check((await A.has()) === "a=one again,b=two,c=three" && (await B.has()) === "a=one,b=two", "still so after the next check");
  // My recordings and "add another device" say so
  await B.p.goto(U, { waitUntil: "networkidle" }); await B.p.locator("#syncStopped").waitFor({ timeout: 15000 });
  T.check(/online copy of your recordings was deleted.*on your devices stay.*don’t go online again by themselves/.test(await B.p.textContent("#syncStopped")) && (await B.p.locator("#syncStopped button").count()) === 1 && await B.p.locator("#syncIsOn").isHidden() && !(await B.p.textContent("#syncStatus")).trim() && !online(), "My recordings on the other phone says so, with one button");
  const N = await phone(); await N.p.evaluate(() => localStorage.clear()); await N.p.goto(J + "#" + CODE, { waitUntil: "networkidle" }); await N.p.click("#joinYes"); await N.p.waitForFunction(() => /Added|Done/.test(document.getElementById("joinMsg").textContent), null, { timeout: 15000 });
  T.check(/Added\. The online copy of the recordings was deleted/.test(await N.p.textContent("#joinMsg")), "a phone that is added now is told why nothing arrives"); await N.c.close();
  // the button without internet, then with
  await B.cut(); await B.p.click("#syncAgain"); await B.p.waitForFunction(() => /Could not sync/.test(document.getElementById("syncStatus").textContent), null, { timeout: 15000 });
  T.check(await B.p.locator("#syncStopped").isVisible() && await B.p.locator("#syncAgain").isEnabled() && !online(), "the button without internet: it says so, and nothing changes"); await B.back(); await B.bare();
  await A.again(); await B.sync(); await A.sync(); await C.sync(); await A.sync(); await B.sync();
  const now = "a=one again,b=two,c=three,d=four"; T.check((await A.has()) === now && (await B.has()) === now && (await C.has()) === now && online() === "wird:b,yusuf:a,yusuf:c,yusuf:d" && !(await B.off()), "one tap on one phone: online for all, with what was recorded meanwhile (the new “one” too)");
  await end(A, B, C);

  // the button on a phone with an older recording of a line: no phone loses the newer one
  [A, B, C] = await fresh(null, null, null);
  await A.save("yusuf:a", "old"); await A.sync(); await C.sync(); await B.sync(); await B.record("yusuf:a", "newer"); await A.sync(); await A.wipe(); await C.again();
  const b1 = await B.sync(); await A.sync(); await B.sync();
  T.check((await B.has()) === "a=newer" && (await A.has()) === "a=newer" && !b1.down, "put online again from a phone that was behind: no other phone's newer recording is replaced by the old one"); await end(A, B, C);

  // no note, everything gone: an older Asmau deleted it, or a year without use
  [A, B] = await fresh(null, null); await A.save("yusuf:a", "1"); await A.save("yusuf:b", "2"); await A.sync(); await B.sync(); fake.store.clear();
  await A.sync(); T.check(!online() && await A.off() && note() && (await A.has()) === "a=1,b=2", "gone online without a note: they do not go up by themselves either, and a note is left"); await B.sync(); T.check(!online() && await B.off(), "nor from the other phone"); await end(A, B);
  [A, B] = await fresh(null, null); await A.save("yusuf:a", "1"); await A.sync(); await B.sync(); await A.remove("yusuf:a"); await B.sync(); await B.save("yusuf:z", "9"); await B.sync();
  T.check(!(await B.off()) && online() === "yusuf:z" && (await B.has()) === "z=9", "removing the last recording by hand is not taken for that: it goes on both, and the next one is kept online"); await end(A, B);

  // deleted at the very moment when another phone is sending, a whole sync and one new recording
  for (const how of ["sync", "record"]) {
    [A, B] = await fresh(null, null); await A.save("yusuf:a", "1"); await A.sync(); await B.sync(); for (const k of ["b", "c", "d"]) if (how === "sync") await B.save("yusuf:" + k, k);
    let cut = null; await B.c.route(REAL + "/**", async (r) => { if (r.request().method() === "PUT" && !cut) cut = A.wipe(); if (cut) await cut; await r.fallback(); });
    const kept = how === "sync" ? "a=1,b=b,c=c,d=d" : "a=1,e=new", r = how === "sync" ? (await B.sync()).stopped : (await B.record("yusuf:e", "new")) === false;
    T.check(cut && r && !online() && note() && await B.off() && (await B.has()) === kept, "deleted while the other phone sends (" + how + "): what it sent is taken away again, and it keeps all it has"); await end(A, B);
  }

  // a tap during an older check that then fails
  [A] = await fresh(null); await A.save("yusuf:a", "1"); await A.sync(); await A.wipe(); let fail; const hold = new Promise((r) => { fail = r; }); await A.c.route(REAL + "/**", async (r) => { await hold; await r.abort(); }, { times: 1 });
  await A.p.evaluate(() => { window.__old = window.AsmauSync.sync().catch(() => {}); window.__tap = window.AsmauSync.keepOnline(); }); await A.p.waitForTimeout(200); fail(); await A.p.evaluate(() => window.__tap);
  T.check(online() === "yusuf:a" && !(await A.off()), "a tap on the button while an older check is still under way is not lost when that check fails");
  // another family's code on the same phone: nothing of the old one counts
  await A.p.evaluate(() => window.AsmauSync.connect("ZZZZYYYYXXXXWWWW")); await A.sync(); T.check(!(await A.off()) && online() === "yusuf:a,yusuf:a", "another family code is not touched by it"); await end(A);

  // phones that still have an older copy of the sync code
  for (const rev of ["90e448f", "71095a0"]) {
    let O; [A, O] = await fresh(null, rev); await A.save("yusuf:a", "1"); await A.sync(); await O.sync(); await O.save("yusuf:o", "mine"); await O.sync(); await A.sync(); await A.wipe();
    await O.sync(); T.check(online() === "yusuf:a,yusuf:o" && (await O.has()) === "a=1,o=mine", "an older copy (" + rev + ") does not know the note: it sends its recordings again, and loses none");
    await A.sync(); T.check(!online() && note() && await A.off() && (await A.has()) === "a=1,o=mine", "the next phone with this version takes away what it has itself, and says that they are not online");
    await O.sync(); await O.c.unroute("**/shared/sync.js"); await O.bare(); await O.sync(); T.check(!online() && await O.off() && (await O.has()) === "a=1,o=mine", "and so does that phone itself once it is updated");
    // the older copy deletes everything, the note too
    await A.again(); await O.sync(); await O.c.route("**/shared/sync.js", (r) => r.fulfill({ contentType: "text/javascript", body: older(rev) })); await O.bare(); await O.wipe(); await A.sync();
    T.check(!online() && await A.off() && (await A.has()) === "a=1,o=mine", "deleted with the older copy: this version does not put them back"); await end(A, O);
  }
}

module.exports = async function () {
  const T = checker("sync"), root = path.join(__dirname, ".."), site = await serve(root), fake = await fakeWorker({ limit: 60 * 1024 });
  const browser = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
  const REAL = (await (await fetch(site.url + "config.json")).json()).server;
  const U = site.url + "tools/record-voice/index.html", errs = [];
  const info = (p) => p.evaluate(async () => { const b = await window.AsmauNarration.getRecordedClip("yusuf", "c1-a"); return b ? { type: b.type, size: b.size } : null; });
  const done = (p) => p.waitForFunction(() => /Done|Could not|full/.test(document.getElementById("syncStatus").textContent), null, { timeout: 40000 });

  const A = await browser.newContext({ permissions: ["microphone"], serviceWorkers: "block" }); await useFakeWorker(A, REAL, fake.url);
  const pa = await A.newPage(); pa.on("pageerror", (e) => errs.push(e.message));
  await pa.goto(U, { waitUntil: "networkidle" }); await pa.selectOption("#gameSelect", "yusuf"); await pa.waitForTimeout(300);
  const rec = pa.locator(".row").first().locator("button.record");
  await rec.click(); await pa.waitForTimeout(1200); await rec.click(); await pa.waitForTimeout(2500);
  const first = await info(pa);
  T.check(first && first.type === "audio/mpeg", "a new recording is saved as an MP3 (plays on every device): " + JSON.stringify(first));

  // an old WebM recording made before conversion existed
  await pa.evaluate(async () => { const rec = await new Promise(async (res) => { const s = await navigator.mediaDevices.getUserMedia({ audio: true }); const mr = new MediaRecorder(s, { mimeType: "audio/webm;codecs=opus" }); const ch = []; mr.ondataavailable = (e) => ch.push(e.data); mr.onstop = () => res(new Blob(ch, { type: "audio/webm;codecs=opus" })); mr.start(); setTimeout(() => mr.stop(), 1200); }); await window.AsmauNarration.saveRecordedClip("yusuf", "c1-a", rec); });
  await pa.locator("#syncBox > summary").click();
  T.check(await pa.locator("#syncOff").isVisible(), "sync is off by default and offered");
  await pa.click("#syncNew"); const code = (await pa.textContent("#syncCodeShow")).trim();
  T.check(/^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/.test(code), "one tap turns it on and makes a family code");
  T.check(await pa.locator("#qr svg").isVisible(), "a code to scan with the other device's camera is shown");
  await done(pa);
  const conv = await info(pa);
  T.check(conv && conv.type === "audio/mpeg", "turning sync on converted the old recording to MP3");
  T.check([...fake.store.values()].every((v) => !v.bytes.includes(Buffer.from("OggS")) && !v.bytes.includes(Buffer.from("ID3"))), "what the server holds is encrypted, not an MP3 or Ogg stream");

  const B = await browser.newContext({ serviceWorkers: "block" }); await useFakeWorker(B, REAL, fake.url);
  const pb = await B.newPage(); pb.on("pageerror", (e) => errs.push(e.message));
  await pb.goto(U, { waitUntil: "networkidle" }); await pb.locator("#syncBox > summary").click();
  await pb.fill("#syncCodeIn", "nonsense"); await pb.click("#syncUse");
  T.check((await pb.textContent("#syncStatus")).includes("does not look like"), "a malformed code is refused");
  await pb.fill("#syncCodeIn", ""); await pb.locator("#syncCodeIn").pressSequentially("abcdefghj");
  T.check((await pb.inputValue("#syncCodeIn")) === "ABCD-EFGH-J", "the dashes of a family code write themselves");
  await pb.press("#syncCodeIn", "Backspace"); await pb.press("#syncCodeIn", "Backspace");
  T.check((await pb.inputValue("#syncCodeIn")) === "ABCD-EFG", "and go again when letters are deleted");
  await pb.evaluate(() => document.getElementById("syncCodeIn").setSelectionRange(2, 2)); await pb.keyboard.type("z");
  T.check(await pb.evaluate(() => { const e = document.getElementById("syncCodeIn"); return e.value === "ABZC-DEFG" && e.selectionStart === 3; }), "a letter put in the middle keeps the cursor where it was");
  await pb.fill("#syncCodeIn", code.toLowerCase().replace(/-/g, ""));
  T.check((await pb.inputValue("#syncCodeIn")) === code, "a code pasted without dashes gets them"); await pb.click("#syncUse"); await pb.waitForTimeout(5000); await pb.waitForLoadState("networkidle");
  const got = await info(pb);
  T.check(got && got.size === conv.size, "the second device received the same recording");
  const C = await browser.newContext({ serviceWorkers: "block" }); await useFakeWorker(C, REAL, fake.url);
  const pc = await C.newPage(); await pc.goto(U, { waitUntil: "networkidle" }); await pc.locator("#syncBox > summary").click();
  await pc.fill("#syncCodeIn", "ABCD-EFGH-JKLM-NPQR"); await pc.click("#syncUse"); await pc.waitForTimeout(4000);
  T.check((await info(pc)) === null, "a different code gets nothing");
  // the other way in: the link inside the code to scan (join.html#<family code>)
  const D = await browser.newContext({ serviceWorkers: "block" }); await useFakeWorker(D, REAL, fake.url);
  const pd = await D.newPage(); pd.on("pageerror", (e) => errs.push(e.message));
  await pd.goto(site.url + "tools/record-voice/join.html#" + code, { waitUntil: "networkidle" });
  T.check(!(await pd.evaluate(() => location.hash)), "the family code is taken out of the address at once");
  await pd.click("#joinYes"); await pd.waitForFunction(() => /arrived|already/.test(document.getElementById("joinMsg").textContent), null, { timeout: 15000 }).catch(() => {});
  T.check(/1 recording arrived/.test(await pd.textContent("#joinMsg")), "scanning the code adds the device, and the recording arrives: " + (await pd.textContent("#joinMsg")));
  await D.close();

  // redo on A reaches B and replaces the old online copy
  const before = fake.store.size;
  await pa.selectOption("#gameSelect", "yusuf"); await pa.waitForTimeout(300);
  await pa.locator(".row").first().locator("button.record").click(); await pa.waitForTimeout(1800); await pa.locator(".row").first().locator("button.record").click(); await pa.waitForTimeout(3000);
  const redone = await info(pa);
  T.check(redone.size !== conv.size && fake.store.size === before, "recording again replaces the online copy (no extra copy kept)");
  await pb.click("#syncNow"); await pb.waitForTimeout(4000); await pb.waitForLoadState("networkidle");
  T.check((await info(pb)).size === redone.size, "the other device picks up the redo");
  // remove on B removes it online and it does not come back to A
  pb.on("dialog", (d) => d.accept());
  await pb.selectOption("#gameSelect", "yusuf"); await pb.waitForTimeout(300);
  await pb.locator(".row").first().locator("button.delete").click(); await pb.waitForTimeout(2500);
  T.check(![...fake.store.keys()].some((k) => k.endsWith("/yusuf:c1-a")), "removing a recording removes its online copy");
  await pa.click("#syncNow"); await pa.waitForTimeout(3500); await pa.waitForLoadState("networkidle");
  T.check(![...fake.store.keys()].some((k) => k.endsWith("/yusuf:c1-a")) && (await info(pa)) === null, "and the other device removes its copy instead of uploading it again");

  const asked = []; await pa.locator("#syncOn details.more summary").click();
  pa.on("dialog", (d) => { asked.push(d.message()); d.accept(); }); await pa.click("#syncWipe"); await pa.waitForTimeout(1500);
  const names = () => [...fake.store.keys()].map((k) => k.replace(/.*\//, "")).sort().join();
  T.check(names() === "del._online" && !/Sahifa/.test(asked[0]), "'Delete my online copy' empties it but for one small note, and says nothing about Sahifa to a family that has no marks there: " + names());
  T.check(await pa.locator("#syncStopped").isVisible() && await pa.locator("#syncNow").isHidden(), "and My recordings says that they stay here and do not go online again by themselves"); await pa.click("#syncAgain"); await done(pa); T.check(await pa.locator("#syncStopped").isHidden(), "one tap, and they are kept online again");
  // with marks of Sahifa beside the recordings (tests/sahifa.test.js tests what the devices do then)
  await pa.evaluate(async () => { await window.AsmauSync.small.put("sahifa.abc1", { id: "abc1" }); await window.AsmauSync.small.put("sahifa.abc2", { id: "abc2" }); await window.AsmauNarration.saveRecordedClip("yusuf", "w", new Blob([new Uint8Array(900)], { type: "audio/mpeg" })); });
  await pa.click("#syncNow"); await pa.waitForTimeout(2500); await pa.click("#syncWipe"); await pa.waitForTimeout(2000);
  T.check(/marks of Sahifa/.test(asked[1]) && /^Deleted 1 online recording\. The marks of Sahifa are deleted online too\./.test(await pa.textContent("#syncStatus")), "with marks of Sahifa it asks about both, and counts only the recordings: " + (await pa.textContent("#syncStatus")));
  T.check(names() === "del._online,sahifa._online" && !(await pa.evaluate(() => window.AsmauSync.small.get("sahifa._online"))).keep, "one small note for each stays: do not put them back");
  // the connection breaks before the note is up: nothing is deleted, and the parent can try again
  await pa.evaluate(() => window.AsmauSync.small.put("sahifa.abc3", { id: "abc3" })); const puts = (r) => (r.request().method() === "PUT" ? r.abort() : r.fallback()); await A.route(REAL + "/**", puts); await pa.click("#syncWipe"); await pa.waitForTimeout(1500);
  T.check([...fake.store.keys()].some((k) => k.endsWith("/sahifa.abc3")) && /Could not delete/.test(await pa.textContent("#syncStatus")), "when it can't say so to the other devices, it deletes nothing and says that it did not work"); await A.unroute(REAL + "/**", puts);
  await pa.click("#syncOffBtn");
  T.check(await pa.evaluate(() => localStorage.getItem("asmau-sync-code")) === null, "turning off forgets the code on the device");
  await lasting(T, { site, fake, browser, REAL, root, errs });
  T.check(errs.length === 0, "no page errors" + (errs[0] ? ": " + errs[0] : ""));
  await browser.close(); await site.close(); await fake.close();
  return T.done();
};
