// Refresh (reset.html) tapped without internet, on a journey: nothing is deleted, and Asmau still opens.
"use strict";
const path = require("path");
const { chromium } = require("playwright");
const { serve, checker } = require("./lib");

module.exports = async function () {
  const T = checker("Refresh without internet"), site = await serve(path.join(__dirname, "..")), browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } }), p = await ctx.newPage();
  const pages = () => p.evaluate(async () => (await (await caches.open("asmau-files")).keys()).filter((q) => !/\/media\//.test(q.url)).length);
  const opens = async (u) => { try { await p.goto(site.url + u, { waitUntil: "load", timeout: 15000 }); return true; } catch (e) { return false; } };
  await p.goto(site.url, { waitUntil: "networkidle" }); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(1500);
  await p.goto(site.url + "games/count-the-crescents/", { waitUntil: "networkidle" }); await p.waitForTimeout(1500);
  const before = await pages();
  T.check(before > 30, "the site's pages are saved on the device (" + before + ")");

  for (const q of ["", "?all"]) {
    await ctx.setOffline(true);
    await opens("reset.html" + q); await p.waitForTimeout(3000);
    T.check(await opens("index.html") && await p.isVisible("#parentsBtn"), "reset.html" + q + " without internet: the home page still opens");
    T.check(await opens("games/count-the-crescents/") && (await pages()) >= before, "and so does a game played before");
    await opens("reset.html" + q); await p.waitForTimeout(1000);
    T.check(/reset\.html/.test(p.url()) && await p.isVisible("#go") && /Nothing was changed/.test(await p.textContent("#msg")), "the page says that nothing was changed, with a way back");
    await ctx.setOffline(false);
  }

  await p.goto(site.url + "reset.html", { waitUntil: "load" });
  await p.waitForURL(/index\.html\?fresh=/, { timeout: 15000 }).catch(() => {});
  T.check(/fresh=/.test(p.url()), "with internet, Refresh works as before");
  await browser.close(); await site.close();
  return T.done();
};
