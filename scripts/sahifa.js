#!/usr/bin/env node
/*
  Sahifa, the seven long duas (sahifa/). This writes the title and address of each dua's page, and the list of files of
  their own offline copy (sahifa/sw.js).

    node scripts/sahifa.js           after any change in sahifa/
    node scripts/sahifa.js --check   exit 1 if something is out of date (tests/sahifa.test.js runs this)

    node scripts/sahifa.js add <file.json>             a text that was delivered: copied byte for byte into data/, its
                                                       checksum written down, its page made, and the dua opened on the first page
    node scripts/sahifa.js add <file.json> --replace   a corrected delivery of a text that is here already

  Only "add" writes to data/ and SHA256SUMS, so a text changed by accident is always noticed by the test.
*/
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.join(__dirname, "..");
const DIR = path.join(ROOT, "sahifa"), SW = path.join(DIR, "sw.js"), SKIP = /^(sw\.js|SHA256SUMS)$|OFL\.txt$|^\./;

function files(d = "") {
  return fs.readdirSync(path.join(DIR, d), { withFileTypes: true }).flatMap((e) => {
    const p = d + e.name;
    return SKIP.test(e.name) ? [] : e.isDirectory() ? files(p + "/") : [p];
  }).sort();
}
// the pages of the duas as they should be: { file: text }
function pages() {
  const out = {};
  files().filter((f) => /^[a-z-]+\/index\.html$/.test(f)).forEach((f) => {
    const id = f.split("/")[0], title = JSON.parse(fs.readFileSync(path.join(DIR, "data", id + ".json"), "utf8")).title.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    out[f] = fs.readFileSync(path.join(DIR, f), "utf8").replace(/<title>.*<\/title>/, () => "<title>" + title + " · Sahifa</title>")
      .replace(/(rel="canonical" href=")[^"]*/, (m, a) => a + "https://asmau.org/sahifa/" + id + "/");
  });
  return out;
}
const stale = () => Object.entries(pages()).filter(([f, t]) => fs.readFileSync(path.join(DIR, f), "utf8") !== t);

function made() {
  const all = files(), h = crypto.createHash("sha256");
  all.forEach((f) => { h.update(f + "\0"); h.update(fs.readFileSync(path.join(DIR, f))); });
  const urls = all.map((f) => f.replace(/(^|\/)index\.html$/, "$1"));      // a page is saved under the address it is opened with
  return fs.readFileSync(SW, "utf8").replace(/const VERSION = .*;/, 'const VERSION = "' + h.digest("hex").slice(0, 10) + '";').replace(/const FILES = .*;/, "const FILES = " + JSON.stringify(urls) + ";");
}
function add(file, replace) {
  const bytes = fs.readFileSync(file), id = JSON.parse(bytes.toString("utf8")).id, to = "data/" + id + ".json";
  const LIST = path.join(DIR, "list.js"), SUMS = path.join(DIR, "SHA256SUMS"), list = fs.readFileSync(LIST, "utf8");
  if (!/^[a-z-]+$/.test(id || "") || !list.includes('id: "' + id + '"')) throw new Error("no dua of the list: " + id);
  if (fs.existsSync(path.join(DIR, to)) && !replace) throw new Error(to + " is here already (--replace for a corrected delivery)");
  fs.mkdirSync(path.join(DIR, "data"), { recursive: true });
  fs.writeFileSync(path.join(DIR, to), bytes);
  const sums = fs.readFileSync(SUMS, "utf8").trim().split("\n").filter((l) => !l.endsWith("  " + to));
  fs.writeFileSync(SUMS, sums.concat(crypto.createHash("sha256").update(bytes).digest("hex") + "  " + to).join("\n") + "\n");
  fs.writeFileSync(LIST, list.replace('id: "' + id + '", ready: false', 'id: "' + id + '", ready: true'));
  const page = path.join(DIR, id, "index.html");
  if (!fs.existsSync(page)) {
    fs.mkdirSync(path.dirname(page), { recursive: true });
    fs.writeFileSync(page, fs.readFileSync(path.join(DIR, "kumayl/index.html"), "utf8").split("kumayl").join(id));
  }
  console.log(to + ": added");
}
if (require.main === module) {
  const a = process.argv.slice(2);
  if (a[0] === "add") add(a[1], a.includes("--replace"));
  if (!a.includes("--check")) stale().forEach(([f, t]) => fs.writeFileSync(path.join(DIR, f), t));
  else if (stale().length) { console.error("a page has another title or address than its text. Run: node scripts/sahifa.js"); process.exit(1); }
  const want = made(), now = fs.readFileSync(SW, "utf8");
  if (process.argv.includes("--check")) { if (want !== now) { console.error("sahifa/sw.js is out of date. Run: node scripts/sahifa.js"); process.exit(1); } }
  else { fs.writeFileSync(SW, want); console.log("sahifa/sw.js: " + files().length + " files"); }
}
module.exports = { current: () => !stale().length && made() === fs.readFileSync(SW, "utf8"), files };
