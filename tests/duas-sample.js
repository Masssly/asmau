// Stand-ins for the tests and pictures of the seven long duas. The Arabic is copied by the program from the Wird, which
// is in this repository already: no Arabic is typed here. The marks are made up; nobody's real ones belong in this public repository.
"use strict";
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, ".."), AT = require("../scripts/duas.json").folder, REAL = path.join(ROOT, AT, "data", "kumayl.json");

// forty passages of al-Wird al-Latif, taken as they are from the built Wird page
function sample() {
  const dir = path.join(ROOT, "wird/assets"), all = fs.readdirSync(dir).filter((f) => f.endsWith(".js")).map((f) => fs.readFileSync(path.join(dir, f), "utf8")).join("\n");
  const ar = [...new Set(all.match(/[\u0600-\u06ff][\u0600-\u06ff\s]{60,}/g))].map((t) => t.trim()).slice(0, 40);
  const parts = ar.map((t, i) => ({ id: String(i + 1), ar: t, en: "Sample line " + (i + 1) + ". The words of the dua will stand here, long enough to fill two or three lines on a phone, as the real ones do." }));
  return { id: "kumayl", title_ar: "", title: "Dua Kumayl (sample)", from: "Sample text, not the dua", when: "Sample", source: "Sample", about: "Sample text.", parts };
}
const real = fs.existsSync(REAL);
const dua = () => (real ? JSON.parse(fs.readFileSync(REAL, "utf8")) : sample());

// until the real text is here, the page gets the sample and Kumayl counts as ready
async function route(context) {
  if (real) return;
  await context.route("**/" + AT + "/data/kumayl.json", (r) => r.fulfill({ contentType: "application/json", body: JSON.stringify(sample()) }));
  await context.route("**/" + AT + "/list.js", (r) => r.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(ROOT, AT, "list.js"), "utf8").replace('"kumayl", ready: false', '"kumayl", ready: true') }));
}

// made-up marks of several years
const MARKS = [["kumayl", "Ramadan", 2023], ["kumayl", "Ramadan", 2024], ["kumayl", "30 days", 2024], ["kumayl", "30 days", 2024, null, "ring"], ["kumayl", "Umrah", 2025, "2025-05-08"], ["kumayl", "Ramadan", 2026, null, "none"], ["kumayl", "Post Ramadan", 2026, "2026-04-02"],
  ["sabah", "Ramadan", 2025], ["sabah", "30 days", 2026, "2026-12-14"], ["tahmid", "Umrah", 2025], ["makarim", "30 days", 2026, "2026-12-20"], ["ramadan-welcome", "Ramadan", 2026, "2026-02-18"], ["ramadan-farewell", "Ramadan", 2025], ["fitr-jumua", "Post Ramadan", 2026, "2026-03-20"]];
const marks = (page, set = MARKS) => page.evaluate(async (m) => {
  for (const [dua, occ, year, day, s] of m) { window.DuasMarks.save({ k: "mark", dua, occ, year, day: day || null, s: s || "tick" }); await new Promise((r) => setTimeout(r, 5)); }
  window.DuasMarks.setNow("30 days", 2026, new Date("2026-12-10T12:00"));
}, set);

module.exports = { AT, dua, real, route, marks };
