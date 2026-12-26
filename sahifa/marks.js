/*
  The reader's own marks: which dua was read, on which occasion, in which year. They must last for years.

  Each mark is one small entry, kept in localStorage under its own key (sahifa:m:<id>). With a family code each entry is
  also kept online under its own name (sahifa.<id>), encrypted on this device by shared/sync.js. There is never one big
  list, so two phones cannot overwrite each other:
    - an entry that is only on one side goes to the other side;
    - when both have it, the one changed last wins (t);
    - a deleted entry stays as an empty one ("gone"), so a phone that was off for a year does not bring it back.
  "Delete my online copy" (My recordings) lasts: the marks stay on every device, but none of them puts its marks online
  again by itself. shared/sync.js leaves a small locked note online for that (sahifa._online, { keep: false }). A device also
  stops when there is no note but everything it had online is gone (deleted by an older copy of Asmau, or because nobody used
  the code for a year). It then remembers that here (sahifa:off) until the reader, on any device, asks for it: keepOnline().
  The name has no ":", which is how a recording is named: the recording pages of the stories and the Wird never take one
  of these for a recording.

    { id, k: "mark", dua, occ, year, day, s, t }   s: "tick" read · "ring" not sure any more
                                                   "none" not read · "hide" leave the occasion out here
    { id, k: "occ", name, year, t }                an occasion that was the current one (shown even without a tick)
    { id: "now", k: "now", name, year, since, t }  the current occasion
*/
(function (root) {
  "use strict";

  var PRE = "sahifa:m:", SEEN = "sahifa:seen", REMOTE = "sahifa.", FORMAT = "asmau-sahifa";
  var OFF = "sahifa:off";                                 // { of: which family code }: not kept online any more
  // the duas and the words for a mark: a copy with any other word in it is not guessed at (load)
  var DUAS = ["kumayl", "sabah", "tahmid", "makarim", "ramadan-welcome", "ramadan-farewell", "fitr-jumua"], SIGNS = ["tick", "ring", "none", "hide"];
  var listeners = [];
  function changed() { listeners.forEach(function (f) { f(); }); }

  function read(key) { try { return JSON.parse(localStorage.getItem(key) || "null"); } catch (e) { return null; } }
  function write(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch (e) { return false; } }

  function newId() { return Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(8)), function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); }
  var ID = /^[a-z0-9]{1,40}$/;

  // everything on this device, the deleted ones too
  function entries() {
    var out = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k.indexOf(PRE) === 0) { var e = read(k); if (e && ID.test(e.id || "")) out.push(e); }
      }
    } catch (e2) { /* storage is closed: nothing kept */ }
    return out;
  }
  function live(kind) { return entries().filter(function (e) { return e.k === kind && !e.gone; }); }

  // the later one; at the very same moment both phones choose the same
  function newer(a, b) {
    if (a.t !== b.t) return a.t > b.t;
    if (!a.gone !== !b.gone) return !!a.gone;
    return JSON.stringify(a) > JSON.stringify(b);
  }

  function clean(e) {
    var o = { id: String(e.id), k: String(e.k), t: Number(e.t) || 0 };
    if (e.gone) { o.gone = 1; return o; }
    var text = function (v) { return String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, 60); };
    var year = Math.round(Number(e.year)) || null;
    if (e.k === "mark") {
      o.dua = text(e.dua); o.occ = text(e.occ); o.year = year;
      o.day = /^\d{4}-\d\d-\d\d$/.test(e.day || "") ? e.day : null;
      o.s = e.s == null ? "tick" : e.s;
    } else { o.name = text(e.name); o.year = year; if (e.since) o.since = String(e.since).slice(0, 10); }
    return o;
  }
  function valid(e) { return !!e && ID.test(e.id || "") && /^(mark|occ|now)$/.test(e.k) && (e.gone || (e.k === "mark" ? !!e.dua && SIGNS.indexOf(e.s) >= 0 : true)); }

  function put(e) {
    var old = read(PRE + e.id);
    e.t = Math.max(Date.now(), old ? old.t + 1 : 0);
    e = clean(e);
    if (!write(PRE + e.id, e)) return null;
    changed(); syncSoon();
    return e;
  }
  function save(e) { return put(Object.assign({ id: newId() }, e)); }
  function remove(id) { var e = read(PRE + id); return e ? put({ id: id, k: e.k, gone: 1 }) : null; }

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function today(d) { d = d || new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function same(a, b) { return String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase(); }

  // the current occasion. It keeps the year it began in, also over New Year; left standing for longer than half a
  // year it means this year's (Ramadan again)
  function now(d) {
    var e = read(PRE + "now"); d = d || new Date();
    if (!e || e.gone || !e.name) return null;
    var age = (d - new Date((e.since || today(d)) + "T12:00")) / 864e5;
    return { name: e.name, year: age > 183 ? d.getFullYear() : e.year || d.getFullYear() };
  }
  function setNow(name, year, d) {
    d = d || new Date(); year = Math.round(Number(year)) || d.getFullYear();
    name = String(name || "").replace(/\s+/g, " ").trim();
    if (!name) return null;
    if (!live("occ").some(function (o) { return same(o.name, name) && o.year === year; })) save({ k: "occ", name: name, year: year });
    return put({ id: "now", k: "now", name: name, year: year, since: today(d) });
  }

  // the words used for occasions so far, the latest first
  function names() {
    var out = [], all = live("occ").map(function (o) { return { n: o.name, t: o.t }; })
      .concat(live("mark").map(function (m) { return { n: m.occ, t: m.t }; })).sort(function (a, b) { return b.t - a.t; });
    all.forEach(function (o) { if (o.n && !out.some(function (n) { return same(n, o.n); })) out.push(o.n); });
    return out;
  }

  // the margin of one dua: [{ year, items: [{ occ, ticks: [mark, a tick or a ring], none: mark or null }] }], the oldest year first
  function margin(dua) {
    var groups = [], hidden = [];
    function group(occ, year, t, w) {
      var g = groups.filter(function (x) { return x.year === year && same(x.occ, occ); })[0];
      if (!g) { g = { occ: occ, year: year, ticks: [], none: null, t: t, w: w }; groups.push(g); }
      g.t = Math.min(g.t, t); g.w = Math.min(g.w, w);
      return g;
    }
    // in the order of the year: a day where one is known, else the start of its year, in the order written
    var when = function (m) { return m.day ? new Date(m.day + "T12:00").getTime() : new Date(m.year || 2000, 0, 1).getTime(); };
    live("mark").filter(function (m) { return m.dua === dua; }).forEach(function (m) {
      if (m.s === "hide") { hidden.push(m); return; }
      var g = group(m.occ, m.year, when(m), m.t);
      if (m.s === "none") g.none = m; else g.ticks.push(m);
    });
    live("occ").forEach(function (o) {
      if (!hidden.some(function (m) { return same(m.occ, o.name) && m.year === o.year; })) group(o.name, o.year, new Date(o.t).getFullYear() === o.year ? o.t : new Date(o.year, 0, 1).getTime(), o.t);
    });
    groups.forEach(function (g) { g.ticks.sort(function (a, b) { return when(a) - when(b) || a.t - b.t; }); });
    groups.sort(function (a, b) { return (a.year || 0) - (b.year || 0) || a.t - b.t || a.w - b.w; });
    var years = [];
    groups.forEach(function (g) {
      var y = years[years.length - 1];
      if (!y || y.year !== g.year) years.push(y = { year: g.year, items: [] });
      y.items.push(g);
    });
    return years;
  }

  // the last time it was read: the latest day, and for marks with only a year the latest year. A ring only when there is no tick
  function last(dua) {
    var all = live("mark").filter(function (m) { return m.dua === dua; }), ticks = all.filter(function (m) { return m.s === "tick"; });
    if (!ticks.length) ticks = all.filter(function (m) { return m.s === "ring"; });
    var key = function (m) { return m.day || (m.year || 0) + "-00-00"; };
    ticks.sort(function (a, b) { return key(a) < key(b) ? 1 : key(a) > key(b) ? -1 : b.t - a.t; });
    return ticks[0] || null;
  }
  // its mark in one occasion: a tick, else a ring, else null
  function markIn(dua, o) {
    var here = !o ? [] : live("mark").filter(function (m) { return m.dua === dua && m.year === o.year && same(m.occ, o.name); });
    return here.filter(function (m) { return m.s === "tick"; })[0] || here.filter(function (m) { return m.s === "ring"; })[0] || null;
  }

  function tick(dua, d) {
    var o = now(d) || { name: "", year: (d || new Date()).getFullYear() };
    return save({ k: "mark", dua: dua, occ: o.name, year: o.year, day: today(d), s: "tick" });
  }

  /* ---------- a copy as a file ---------- */
  function copy() {
    return JSON.stringify({ app: FORMAT, version: 1, saved: today(), marks: entries().filter(function (e) { return !e.gone; }).map(clean) }, null, 1);
  }
  // what is wrong with one line of a copy: the name of the field that cannot be understood, or null
  function wrong(e, had) {
    if (!e || typeof e !== "object") return "line";
    if (typeof e.id !== "string" || !ID.test(e.id)) return "id";
    if (had[e.id]) return "twice";
    if (!/^(mark|occ|now)$/.test(e.k)) return "k";
    if (e.k !== "mark") return null;
    if (DUAS.indexOf(e.dua) < 0) return "dua";
    if (SIGNS.indexOf(e.s) < 0) return "s";
    if (!(Number(e.year) >= 1900 && Number(e.year) <= 2200)) return "year";
    if (e.day != null && e.day !== "" && !(/^\d{4}-\d\d-\d\d$/.test(e.day) && today(new Date(e.day + "T12:00")) === e.day)) return "day";
    return null;
  }
  // Loading only adds: nothing here is deleted or changed. A mark deleted here that is in the copy comes back, because
  // the reader asks for it. A line that cannot be understood is left out and said, never guessed at.
  // Returns { added: how many marks, left: [{ n: which line, why: a field (wrong), word: what stands there, occ, year }] }.
  function load(text) {
    var j = null, n = 0, left = [], had = {};
    try { j = JSON.parse(text); } catch (e) { /* said below */ }
    if (!j || j.app !== FORMAT || !Array.isArray(j.marks)) throw new Error("not a copy");
    j.marks.forEach(function (e, i) {
      if (e && e.gone) return;
      var why = wrong(e, had);
      if (why) { left.push({ n: i + 1, why: why, word: e && e[why === "twice" ? "id" : why], occ: e && e.occ, year: e && e.year }); return; }
      had[e.id] = 1;
      var mine = read(PRE + e.id);
      if (mine && !mine.gone) return;
      if (e.k === "now" && mine) return;
      e = clean(e);
      if (mine) e.t = Math.max(Date.now(), mine.t + 1);
      if (!write(PRE + e.id, e)) throw new Error("full");
      if (e.k === "mark") n += 1;
    });
    changed(); syncSoon();
    return { added: n, left: left };
  }

  /* ---------- the family code ---------- */
  var S = function () { return root.AsmauSync; };
  function code() { return S() ? S().code() : null; }
  // what was seen online, for this family code only: { of, at: { id: [upload time, t] } }
  function finger(c) { var h = 5381; for (var i = 0; i < c.length; i++) h = (h * 33 ^ c.charCodeAt(i)) >>> 0; return h.toString(36); }

  // the marks of this family code were deleted online, and nobody has asked to keep them there again
  function stopped() { var o = code() && read(OFF); return !!o && o.of === finger(code()); }

  // resume: the reader tapped "Keep them online again". asking: the check now under way carries that request
  var running = null, again = false, resume = false, asking = false, timer = null, state = { s: "off" };
  function say(s, why) { state = { s: s, why: why || null }; listeners.forEach(function (f) { f("sync"); }); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  // the server allows 120 requests a minute: when it says slow down, wait and go on
  function patient(job, tries) {
    return job().catch(function (e) {
      if (!/Too many/.test(e.message) || !tries) throw e;
      return wait(21000).then(function () { return patient(job, tries - 1); });
    });
  }
  function each(list, job) {                              // three at a time
    var q = list.slice();
    function next() { var x = q.shift(); return x ? patient(function () { return job(x); }, 5).then(next) : null; }
    return Promise.all([next(), next(), next()]);
  }

  function once() {
    var mark = finger(code()), seen = read(SEEN), small = S().small;
    if (!seen || seen.of !== mark) seen = { of: mark, at: {} };
    var mine = function () { return !!code() && finger(code()) === mark; };
    var keep = function () { if (mine()) write(SEEN, seen); };
    // what is online now, and whether the marks are to be kept there: { there: { id: upload time }, note: true | false | null }
    function look() {
      return patient(function () { return small.list(REMOTE); }, 5).then(function (list) {
        var r = { there: {}, note: null }, at = null;
        list.forEach(function (o) { var id = o.name.slice(REMOTE.length); if (o.name === small.NOTE) at = o.uploaded; else if (ID.test(id)) r.there[id] = o.uploaded; });
        if (!at) return r;
        return patient(function () { return small.get(small.NOTE); }, 5).then(function (n) { r.note = !!(n && n.keep); return r; });
      });
    }
    // some were online, and not one of them is there any more
    function wiped(before, there) { return before.length > 0 && !before.some(function (id) { return there[id]; }); }
    // Not kept online any more. Another device may have been sending while it was deleted: a device takes away again only what
    // it has itself, so nothing is ever lost.
    function stop(now, ids) {
      if (mine()) write(OFF, { of: mark });
      seen.at = {}; keep();
      return each(ids.filter(function (id) { return now.there[id] && read(PRE + id); }), function (id) { return small.del(REMOTE + id); }).then(function () {
        // no note, and nothing there: leave one, so that the other devices know it too
        return now.note === null && !Object.keys(now.there).length ? small.keep(false).catch(function () { /* they notice it themselves */ }) : null;
      }).then(function () { return "stopped"; });
    }
    // the reader asked to keep them online again: that is written down online first, for all devices
    asking = resume;
    var asked = asking ? patient(function () { return small.keep(true); }, 5).then(function () { resume = false; seen.at = {}; keep(); if (mine()) localStorage.removeItem(OFF); }) : Promise.resolve();
    return asked.then(look).then(function (now) {
      var there = now.there;
      if (now.note === false) return stop(now, Object.keys(there));
      if (now.note === null && (stopped() || wiped(Object.keys(seen.at), there))) return stop(now, []);
      if (now.note && stopped()) localStorage.removeItem(OFF);           // asked for on another device
      var fetchThese = Object.keys(there).filter(function (id) { return (!seen.at[id] || seen.at[id][0] !== there[id] || !read(PRE + id)); }), sent = [];
      return each(fetchThese, function (id) {
        return S().small.get(REMOTE + id).then(function (e) {
          if (!valid(e) || e.id !== id) { seen.at[id] = [there[id], 0]; return; }
          e = clean(e);
          var mine = read(PRE + id);
          if ((!mine || newer(e, mine)) && !write(PRE + id, e)) throw new Error("full");
          seen.at[id] = [there[id], e.t]; keep(); changed();
        });
      }).then(function () {
        var send = entries().filter(function (e) { return !there[e.id] || !seen.at[e.id] || e.t > seen.at[e.id][1]; });
        return each(send, function (e) {
          return S().small.put(REMOTE + e.id, clean(e)).then(function () { sent.push(e.id); seen.at[e.id] = ["sent", e.t]; keep(); });
        });
      }).then(function () {
        keep();
        // was it deleted while this device was sending? Then what it sent goes again
        return !sent.length ? "ok" : look().then(function (then) {
          return then.note === false || (then.note === null && wiped(Object.keys(there), then.there)) ? stop(then, sent) : "ok";
        });
      });
    });
  }

  function sync() {
    if (!code()) { say("off"); return Promise.resolve(false); }
    if (running) { again = true; return running; }
    say("busy");
    running = once().then(function (r) { say(r); return r === "ok"; }, function (e) { if (asking) resume = false; say(stopped() ? "stopped" : e.full ? "full" : "later", e.message); return false; })
      .then(function (r) { running = null; if (again) { again = false; return sync(); } return r; });
    return running;
  }
  // the one button after "Delete my online copy": for all devices with this family code. True when it worked
  function keepOnline() { if (!code()) return Promise.resolve(false); resume = true; return sync().then(function () { return !!code() && !stopped(); }); }
  function syncSoon() { if (!code()) return; clearTimeout(timer); timer = setTimeout(sync, 700); }

  if (root.addEventListener) {
    root.addEventListener("online", syncSoon);
    root.addEventListener("storage", function (e) { if (!e.key || e.key.indexOf(PRE) === 0) changed(); if (e.key === OFF) { say(stopped() ? "stopped" : "busy"); syncSoon(); } });
    if (root.document) root.document.addEventListener("visibilitychange", function () { if (!root.document.hidden) syncSoon(); });
  }

  root.SahifaMarks = {
    save: save, remove: remove, get: function (id) { return read(PRE + id); }, change: function (id, v) { var e = read(PRE + id); return e ? put(Object.assign({}, e, v)) : null; },
    tick: tick, margin: margin, last: last, markIn: markIn, now: now, setNow: setNow, names: names, today: today,
    copy: copy, load: load, count: function () { return live("mark").length; },
    sync: sync, stopped: stopped, keepOnline: keepOnline, code: code, state: function () { return code() ? state : { s: "off" }; },
    on: function (f) { listeners.push(f); }
  };
})(window);
