// The landing page: sections, coming-soon cards that cannot be opened, the parents panel, the version.
const path = require("path");
const { chromium } = require("playwright");
const { serve, checker } = require("./lib");

module.exports = async function () {
  const T = checker("landing page"), root = path.join(__dirname, ".."), site = await serve(root);
  const browser = await chromium.launch();
  const fs = require("fs"), repo = path.join(__dirname, "..");
  const games = JSON.parse(fs.readFileSync(path.join(repo, "manifest.json"), "utf8")).sections.reduce((a, s) => a.concat(s.games), [])
    .map((g) => JSON.parse(fs.readFileSync(path.join(repo, "games", g, "game.json"), "utf8")));
  {
    // a quick tap while the games load must not reach a link that leaves Asmau: the footer waits for the games
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: "block" }), p = await ctx.newPage();
    let release; const held = new Promise((r) => { release = r; });
    await p.route("**/games/index.json*", async (r) => { await held; await r.continue(); });
    await p.goto(site.url + "index.html", { waitUntil: "domcontentloaded" });
    T.check(await p.locator("#sections .empty").isVisible() && !(await p.locator("footer .write-us a").isVisible()), "while the games load, the footer's links cannot be tapped");
    release(); await p.locator("a.tile").first().waitFor();
    T.check(await p.locator("footer .write-us a").isVisible(), "once the games are there, the footer shows");
    await p.unroute("**/games/index.json*"); await p.route("**/games/index.json*", (r) => r.abort()); await p.reload({ waitUntil: "networkidle" });
    T.check(await p.locator("footer .write-us a").isVisible(), "if the games cannot load, the footer still shows");
    await ctx.close();
  }
  const soon = games.filter((g) => g.status === "coming-soon").length, ready = games.length - soon;
  for (const [tag, vp] of [["phone", { width: 390, height: 844 }], ["tablet", { width: 1024, height: 768 }]]) {
    const ctx = await browser.newContext({ viewport: vp, serviceWorkers: "block" }), p = await ctx.newPage(), errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(site.url + "index.html", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
    const nSections = JSON.parse(fs.readFileSync(path.join(repo, "manifest.json"), "utf8")).sections.length;
    T.check(await p.locator(".section").count() === nSections, tag + ": all " + nSections + " sections, all open");
    // which games are ready is read from the games themselves, so this does not go stale when one is finished
    T.check(await p.locator("a.tile").count() === ready, tag + ": the " + ready + " finished games can be opened");
    T.check(await p.locator(".tile.soon").count() === soon && await p.locator(".tile.soon a").count() === 0, tag + ": the " + soon + " unfinished games say Coming soon and have no link");
    T.check(await p.locator(".icons a.lab").evaluate((e) => e.getBoundingClientRect().height) >= 36, tag + ": Follow Asmau is tall enough for a finger");
    if (soon) {
      // folded under one row with their faces; a tap opens the cards, and the choice is remembered
      T.check(!(await p.locator(".tile.soon").first().isVisible()) && await p.locator(".soon-head").first().isVisible() && await p.locator(".soon-head .faces > *").count() > 0, tag + ": the coming-soon cards start folded under one row that shows their faces");
      await p.locator(".soon-head").first().click();
      T.check(await p.locator(".tile.soon").first().isVisible(), tag + ": a tap on the row opens the coming-soon cards");
      await p.reload({ waitUntil: "networkidle" }); await p.waitForTimeout(300);
      T.check(await p.locator(".tile.soon").first().isVisible(), tag + ": the row stays open after a reload");
      await p.locator(".soon-head").first().click();
      T.check(!(await p.locator(".tile.soon").first().isVisible()), tag + ": a second tap folds them away");
    }
    T.check((await p.textContent("#verNote")).includes("Version 20"), tag + ": the version is shown: " + (await p.textContent("#verNote")).trim());
    await p.click("#parentsBtn"); await p.waitForTimeout(200);
    T.check(await p.locator("#parents .sheet").isVisible() && (await p.textContent("#parents")).includes("What’s new"), tag + ": the parents panel opens, with what's new");
    // the panel opens on a short home: recording first, then privacy and support, every other topic one tap away
    T.check(await p.locator('#parents [data-view="home"] .p-feature[data-go="record"]').isVisible() && await p.locator('#parents [data-go="privacy"]').isVisible() && await p.locator('#parents [data-go="support"]').isVisible(), tag + ": the panel's home leads with recording, privacy and support");
    await p.click('#parents [data-go="record"]');
    T.check(await p.locator('[data-view="record"] a.big-link[href="tools/record-voice/story.html"]').isVisible() && !(await p.locator('[data-view="home"]').isVisible()), tag + ": the recording topic opens on its own page, with the way to the recorder");
    await p.click("#pBack");
    T.check(await p.locator('[data-view="home"]').isVisible(), tag + ": “All topics” goes back");
    T.check(await p.locator("#voiceStrip").isVisible(), tag + ": the page itself shows the way to record your voice");
    await p.keyboard.press("Escape");
    T.check(!(await p.locator("#parents").isVisible()), tag + ": Escape closes it");
    await p.click("a.tile"); await p.waitForLoadState("networkidle");
    // the first card is the first game listed (the first prophet), which opens its game
    const first = JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "..", "games", JSON.parse(require("fs").readFileSync(require("path").join(__dirname, "..", "manifest.json"))).sections[0].games[0], "game.json")));
    T.check((await p.title()).startsWith(first.title), tag + ": the first card (" + first.title + ") opens its game");
    T.check(errs.length === 0, tag + ": no page errors" + (errs[0] ? ": " + errs[0] : ""));
    await ctx.close();
  }
  await browser.close(); await site.close();
  return T.done();
};
