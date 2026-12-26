#!/usr/bin/env node
/*
  asmau.org/duas keeps an offline copy of its own (duas/sw.js). This writes its list of files and their fingerprint.

    node scripts/duas.js           after any change in duas/
    node scripts/duas.js --check   exit 1 if duas/sw.js is out of date (tests/duas.test.js runs this)

    node scripts/duas.js add <file.json>             a text that was delivered: copied byte for byte into duas/data/, its
                                                     checksum written down, its page made, and the dua opened on the first page
    node scripts/duas.js add <file.json> --replace   a corrected delivery of a text that is here already

  Only "add" writes to duas/data/ and duas/SHA256SUMS, so a text changed by accident is always noticed by the test.
*/
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const DIR = path.join(__dirname, "..", "duas"), SW = path.join(DIR, "sw.js"), SKIP = /^(sw\.js|SHA256SUMS)$|OFL\.txt$|^\./;

function files(d = "") {
  return fs.readdirSync(path.join(DIR, d), { withFileTypes: true }).flatMap((e) => {
    const p = d + e.name;
    return SKIP.test(e.name) ? [] : e.isDirectory() ? files(p + "/") : [p];
  }).sort();
}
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
    fs.writeFileSync(page, fs.readFileSync(path.join(DIR, "kumayl/index.html"), "utf8").replace(/<title>.*<\/title>/, "<title>Duas</title>").split("kumayl").join(id));
  }
  console.log(to + ": added");
}
if (require.main === module) {
  const a = process.argv.slice(2);
  if (a[0] === "add") add(a[1], a.includes("--replace"));
  const want = made(), now = fs.readFileSync(SW, "utf8");
  if (process.argv.includes("--check")) { if (want !== now) { console.error("duas/sw.js is out of date. Run: node scripts/duas.js"); process.exit(1); } }
  else { fs.writeFileSync(SW, want); console.log("duas/sw.js: " + files().length + " files"); }
}
module.exports = { current: () => made() === fs.readFileSync(SW, "utf8"), files };
