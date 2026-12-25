// Every picture a story asks for is asked for at its address on R2 (shared/media.js): a plain games/<slug>/assets/ path
// does not exist on the live site and only works once the service worker is in charge, so on a family's first visit the
// picture would be missing.
"use strict";
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { serve, checker } = require("./lib");

module.exports = async function () {
  const T = checker("pictures from their R2 address"), repo = path.join(__dirname, ".."), site = await serve(repo);
  const browser = await chromium.launch();
  const stories = fs.readdirSync(path.join(repo, "games")).filter((g) => fs.existsSync(path.join(repo, "games", g, "story.js")));
  for (const g of stories) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" }), p = await ctx.newPage(), plain = [], media = [];
    p.on("request", (r) => { const u = new URL(r.url()).pathname; if (/^\/games\/[^/]+\/assets\//.test(u)) plain.push(u); else if (/^\/media\//.test(u)) media.push(u); });
    await p.goto(site.url + "games/" + g + "/index.html?skipms=300", { waitUntil: "networkidle" });
    T.check(await p.isVisible("#startBtn"), g + ": the start page opens");
    await p.click("#startBtn"); await p.waitForTimeout(700);
    T.check(!plain.length, g + ": no picture is asked for without its fingerprint: " + [...new Set(plain)].join(" "));
    T.check(media.some((u) => /\.webp$/.test(u)), g + ": its pictures are asked for on R2");
    if (g === "yusuf") T.check(await p.evaluate(() => [...document.querySelectorAll("#titleSky img.ava, #endFig img.ava")].length === 2), "yusuf: his portrait is on the start page and on the last page");
    await ctx.close();
  }
  await browser.close(); await site.close();
  return T.done();
};
