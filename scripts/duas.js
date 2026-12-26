#!/usr/bin/env node
/*
  The seven long duas. Their name and address stand in one place, scripts/duas.json; this writes them into the pages
  and the manifest. It also writes the list of files of their own offline copy (sw.js in their folder).

    node scripts/duas.js           after any change in their folder
    node scripts/duas.js --check   exit 1 if something is out of date (tests/duas.test.js runs this)

    node scripts/duas.js name "<New name>" <new-folder>     another name and address, in one step. What a reader has kept
                                                     is not touched: its keys ("margin:", "margin.") hold neither of the two

    node scripts/duas.js add <file.json>             a text that was delivered: copied byte for byte into data/, its
                                                     checksum written down, its page made, and the dua opened on the first page
    node scripts/duas.js add <file.json> --replace   a corrected delivery of a text that is here already

  Only "add" writes to data/ and SHA256SUMS, so a text changed by accident is always noticed by the test.
*/
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.join(__dirname, ".."), ONE = path.join(__dirname, "duas.json"), { name: NAME, folder: FOLDER } = JSON.parse(fs.readFileSync(ONE, "utf8"));
const DIR = path.join(ROOT, FOLDER), SW = path.join(DIR, "sw.js"), SKIP = /^(sw\.js|SHA256SUMS)$|OFL\.txt$|^\./;

function files(d = "") {
  return fs.readdirSync(path.join(DIR, d), { withFileTypes: true }).flatMap((e) => {
    const p = d + e.name;
    return SKIP.test(e.name) ? [] : e.isDirectory() ? files(p + "/") : [p];
  }).sort();
}
// the files that show the name or the address, as they should be: { file: text }
function named() {
  const read = (f) => fs.readFileSync(path.join(DIR, f), "utf8"), html = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;"), out = {};
  const page = (f, title, at) => { out[f] = read(f).replace(/<title>.*<\/title>/, () => "<title>" + html(title) + "</title>").replace(/(rel="canonical" href=")[^"]*/, (m, a) => a + "https://asmau.org/" + FOLDER + "/" + at); };
  page("index.html", NAME, "");
  out["index.html"] = out["index.html"].replace(/(<h1 data-t="site">).*(<\/h1>)/, (m, a, b) => a + html(NAME) + b);
  files().filter((f) => /^[a-z-]+\/index\.html$/.test(f)).forEach((f) => { const id = f.split("/")[0]; page(f, JSON.parse(read("data/" + id + ".json")).title + " · " + NAME, id + "/"); });
  out["words.js"] = read("words.js").replace(/^    site: .*,$/m, () => "    site: " + JSON.stringify(NAME) + ",");
  out["site.webmanifest"] = read("site.webmanifest").replace(/"name": "[^"]*", "short_name": "[^"]*", "id": "[^"]*"/, () => '"name": ' + JSON.stringify(NAME) + ', "short_name": ' + JSON.stringify(NAME) + ', "id": "/' + FOLDER + '/"');
  return out;
}
const stale = () => Object.entries(named()).filter(([f, t]) => fs.readFileSync(path.join(DIR, f), "utf8") !== t);
function rename(name, folder) {
  if (!name || /["\\]/.test(name) || !/^[a-z][a-z-]*$/.test(folder || "")) throw new Error('node scripts/duas.js name "<New name>" <new-folder>  (small letters and "-")');
  if (folder !== FOLDER) {
    if (fs.existsSync(path.join(ROOT, folder))) throw new Error(folder + "/ is there already");
    fs.renameSync(DIR, path.join(ROOT, folder));
    // the notes that say where it is
    ["CLAUDE.md", "README.md", "scripts/KEEPING.md"].forEach((f) => {
      const p = path.join(ROOT, f), t = fs.readFileSync(p, "utf8");
      fs.writeFileSync(p, t.split("asmau.org/" + FOLDER).join("asmau.org/" + folder).split("`" + FOLDER + "/").join("`" + folder + "/").split("├── " + FOLDER + "/").join("├── " + folder + "/"));
    });
  }
  fs.writeFileSync(ONE, JSON.stringify({ name, folder }).replace(/^{/, "{ ").replace(/}$/, " }").replace(/":/g, '": ').replace(/,"/g, ', "') + "\n");
  require("child_process").execFileSync(process.execPath, [__filename], { stdio: "inherit" });   // once more, with the new address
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
    fs.writeFileSync(page, fs.readFileSync(path.join(DIR, "kumayl/index.html"), "utf8").split("kumayl").join(id));
  }
  console.log(to + ": added");
}
if (require.main === module) {
  const a = process.argv.slice(2);
  if (a[0] === "name") { rename(a[1], a[2]); process.exit(0); }
  if (a[0] === "add") add(a[1], a.includes("--replace"));
  if (!a.includes("--check")) stale().forEach(([f, t]) => fs.writeFileSync(path.join(DIR, f), t));
  else if (stale().length) { console.error("the name is not the same everywhere. Run: node scripts/duas.js"); process.exit(1); }
  const want = made(), now = fs.readFileSync(SW, "utf8");
  if (process.argv.includes("--check")) { if (want !== now) { console.error("its sw.js is out of date. Run: node scripts/duas.js"); process.exit(1); } }
  else { fs.writeFileSync(SW, want); console.log(FOLDER + "/sw.js: " + files().length + " files"); }
}
module.exports = { folder: FOLDER, name: NAME, current: () => !stale().length && made() === fs.readFileSync(SW, "utf8"), files };
