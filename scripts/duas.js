#!/usr/bin/env node
/*
  asmau.org/duas keeps an offline copy of its own (duas/sw.js). This writes its list of files and their fingerprint.

    node scripts/duas.js           after any change in duas/
    node scripts/duas.js --check   exit 1 if duas/sw.js is out of date (tests/duas.test.js runs this)

  It never touches duas/data/ or duas/SHA256SUMS: a text's checksum is written once, by hand, when the file arrives.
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
if (require.main === module) {
  const want = made(), now = fs.readFileSync(SW, "utf8");
  if (process.argv.includes("--check")) { if (want !== now) { console.error("duas/sw.js is out of date. Run: node scripts/duas.js"); process.exit(1); } }
  else { fs.writeFileSync(SW, want); console.log("duas/sw.js: " + files().length + " files"); }
}
module.exports = { current: () => made() === fs.readFileSync(SW, "utf8"), files };
