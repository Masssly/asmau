/*
  The pencil margin, on both kinds of page: the slip beside a title, and the sheets behind it (one mark, the current
  occasion, keeping the marks). The marks themselves are in marks.js, the words in words.js.
*/
(function () {
  "use strict";
  var M = window.SahifaMarks, T = window.SahifaT;

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "on") Object.keys(attrs.on).forEach(function (n) { e.addEventListener(n, attrs.on[n]); });
      else if (k === "text") e.textContent = attrs.text;
      else if (attrs[k] === true) e.setAttribute(k, "");
      else if (attrs[k] != null && attrs[k] !== false) e.setAttribute(k, attrs[k]);
    });
    [].concat(kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }

  /* ---------- pencil ---------- */
  var NS = "http://www.w3.org/2000/svg";
  function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function wobble(seed) { return function (n) { seed = (seed * 1664525 + 1013904223) >>> 0; return (seed / 4294967296 - 0.5) * n; }; }
  function path(d, w, a) {
    var p = document.createElementNS(NS, "path");
    p.setAttribute("d", d); p.setAttribute("stroke-width", w); p.setAttribute("opacity", a); p.setAttribute("pathLength", "1");
    return p;
  }
  // a tick by hand: no two are quite the same, and one mark's tick always looks like itself
  function tick(seed, fresh) {
    var r = wobble(hash(seed)), s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 30 26"); s.setAttribute("class", "tick" + (fresh ? " fresh" : "")); s.setAttribute("aria-hidden", "true");
    var x = 11 + r(2), y = 21 + r(2), ex = 26 + r(4), ey = 3.5 + r(3);
    var d = "M" + (4 + r(2)) + " " + (13 + r(3)) + " Q" + (8 + r(1.6)) + " " + (15 + r(2)) + " " + x + " " + y + " Q" + (15 + r(3)) + " " + (11 + r(3)) + " " + ex + " " + ey;
    var d2 = "M" + (4.6 + r(2)) + " " + (13.8 + r(2)) + " Q" + (8.4 + r(1.6)) + " " + (15.6 + r(2)) + " " + (x + 0.5) + " " + (y - 0.6) + " Q" + (15.6 + r(3)) + " " + (11.4 + r(3)) + " " + (ex - 0.8) + " " + (ey + 0.7);
    s.appendChild(path(d, 2.3, 0.86)); s.appendChild(path(d2, 1.1, 0.55));
    return s;
  }
  function dash(seed) {
    var r = wobble(hash(seed)), s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 20 26"); s.setAttribute("class", "tick dash"); s.setAttribute("aria-hidden", "true");
    s.appendChild(path("M4 " + (14 + r(2)) + " Q9 " + (12.6 + r(2)) + " 16 " + (13.6 + r(2)), 1.7, 0.6));
    return s;
  }
  // a ring: he put a mark there, and no longer knows whether he read it
  function ring(seed) {
    var r = wobble(hash(seed)), s = document.createElementNS(NS, "svg"), a = 15 + r(2), b = 3.6 + r(1.4);
    s.setAttribute("viewBox", "0 0 30 26"); s.setAttribute("class", "tick ring"); s.setAttribute("aria-hidden", "true");
    s.appendChild(path("M" + a + " " + b + " C" + (1.5 + r(2)) + " " + (3.5 + r(2)) + " " + (1 + r(2)) + " " + (21.5 + r(2)) + " " + (14.5 + r(1.5)) + " " + (22 + r(1)) +
      " C" + (29 + r(2)) + " " + (22.5 + r(2)) + " " + (29 + r(2)) + " " + (3.5 + r(2)) + " " + (a - 3) + " " + (b + 1.4), 1.9, 0.8));
    return s;
  }
  function sign(m, fresh) { return m.s === "ring" ? ring(m.id) : tick(m.id, fresh); }
  // a name and its first sign: the last word holds the sign, so it never stands on a line of its own
  function held(name, first) {
    var w = name.split(" "), end = w.pop();
    return [w.length ? w.join(" ") + " " : null, el("span", { class: "nb" }, [end, first])];
  }

  /* ---------- Arabic ---------- */
  // How the King Fahd font writes the sukun: with the mushaf's own sign. Only on the screen; the data files keep the
  // usual spelling. Commas, full stops and question marks come from Amiri (style.css, unicode-range).
  function arabic(s) { return String(s || "").replace(/\u0652/g, "\u06e1"); }
  // English with Arabic words in it
  function mixed(s) {
    return String(s).split(/([\u0621-\u0671][\u0621-\u0671 ]*[\u0621-\u0671])/).map(function (t, i) { return i % 2 ? el("span", { class: "ar", lang: "ar", dir: "rtl", text: arabic(t) }) : t; });
  }

  function tilt(seed) { return "transform:rotate(" + (wobble(hash(seed))(2.6)).toFixed(2) + "deg)"; }

  function shortDay(day) {
    var d = new Date(day + "T12:00");
    try { return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }); } catch (e) { return day.slice(5); }
  }

  // the slip for one dua. big: with the day beside a tick; edit: every occasion can be tapped
  function slip(dua, o) {
    o = o || {};
    var years = M.margin(dua), box = el("div", { class: "slip" + (o.big ? " big" : "") });
    if (!years.length) { box.appendChild(el("p", { class: "none", text: T("marginEmpty") })); return box; }
    years.forEach(function (y) {
      var row = el("div", { class: "yr" }, el("span", { class: "y", text: y.year ? String(y.year) : "·" })), list = el("div", { class: "os" });
      y.items.forEach(function (g) {
        var name = g.occ || T("noName"), marks = g.ticks.length ? g.ticks : [null];
        var said = name + " " + (y.year || "") + ": " + (g.ticks.length ? g.ticks.map(function (m) { return T(m.s + "Label"); }).join(", ") : T("noneLabel"));
        var item = el(o.edit ? "div" : "span", { class: "o" + (g.ticks.length ? "" : " open"), style: tilt(name + y.year), role: o.edit ? null : "img", "aria-label": o.edit ? null : said });
        var signs = marks.map(function (m) {
          var kids = [m ? sign(m, m.id === o.fresh) : dash(name + y.year), o.big && m && m.day ? el("small", { text: shortDay(m.day) }) : null];
          return o.edit ? el("button", { type: "button", class: "mk", "aria-label": said + ". " + T("editMark"), on: { click: function () { editSheet(dua, m || g.none, g); } } }, kids) : kids[0];
        });
        held(name, signs[0]).concat(signs.slice(1)).forEach(function (k) { if (k) item.appendChild(typeof k === "string" ? document.createTextNode(k) : k); });
        list.appendChild(item);
      });
      row.appendChild(list); box.appendChild(row);
    });
    return box;
  }

  /* ---------- sheets ---------- */
  function sheet(title, kids, name) {
    var d = el("dialog", { class: "sheet", "aria-label": title, "data-sheet": name });
    d.appendChild(el("div", { class: "sheet-top" }, [el("h2", { text: title }), el("button", { type: "button", class: "x", "aria-label": T("close"), text: "×", on: { click: function () { d.close(); } } })]));
    [].concat(kids).forEach(function (k) { if (k) d.appendChild(k); });
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
    d.addEventListener("close", function () { d.remove(); });
    document.body.appendChild(d); d.showModal();
    return d;
  }
  function field(label, input) { return el("label", { class: "field" }, [el("span", { text: label }), input]); }
  function chips(input) {
    return el("div", { class: "chips" }, M.names().slice(0, 8).map(function (n) {
      return el("button", { type: "button", class: "chip", text: n, on: { click: function () { input.value = n; } } });
    }));
  }

  // one mark: a new earlier one (mark and group empty), a tick or a ring, or an occasion without either
  function editSheet(dua, mark, group) {
    var isNew = !mark && !group, d;
    var occ = el("input", { type: "text", maxlength: 60, placeholder: T("occasionHint"), autocomplete: "off", name: "occ" });
    var year = el("input", { type: "text", inputmode: "numeric", maxlength: 4, name: "year", autocomplete: "off" });
    var day = el("input", { type: "date", name: "day", max: M.today() });
    var yes = el("input", { type: "radio", name: "s", value: "tick" }), ringed = el("input", { type: "radio", name: "s", value: "ring" }), no = el("input", { type: "radio", name: "s", value: "none" });
    var note = el("p", { class: "say", role: "status" });
    occ.value = mark ? mark.occ : group ? group.occ : "";
    year.value = (mark ? mark.year : group ? group.year : "") || "";
    day.value = (mark && mark.day) || "";
    (isNew || (mark && mark.s === "tick") ? yes : mark && mark.s === "ring" ? ringed : no).checked = true;
    // a day brings its year along
    day.addEventListener("change", function () { if (day.value) { year.value = day.value.slice(0, 4); if (no.checked) yes.checked = true; } });
    function store() {
      var y = parseInt(year.value, 10), name = occ.value.trim();
      if (!name && isNew) { note.textContent = T("nameNeeded"); occ.focus(); return; }
      if (!(y >= 1900 && y <= 2200)) { note.textContent = T("yearNeeded"); year.focus(); return; }
      var v = { k: "mark", dua: dua, occ: name, year: y, day: !no.checked && day.value ? day.value : null, s: yes.checked ? "tick" : ringed.checked ? "ring" : "none" };
      if (!(mark ? M.change(mark.id, v) : M.save(v))) { note.textContent = T("noSpace"); return; }
      d.close();
    }
    function away() {
      if (mark) M.remove(mark.id);
      // an occasion that was the current one shows by itself: leaving it out here is a mark of its own
      if (group && !(mark && mark.s !== "none")) M.save({ k: "mark", dua: dua, occ: group.occ, year: group.year, s: "hide" });
      d.close();
    }
    d = sheet(isNew ? T("addPast") : T("editMark"), [
      field(T("occasion"), occ), isNew ? chips(occ) : null,
      el("div", { class: "two" }, [field(T("year"), year), field(T("day"), day)]),
      el("div", { class: "pick" }, [el("label", {}, [yes, el("span", { text: T("didRead") })]), el("label", {}, [ringed, el("span", { text: T("notSure") })]), el("label", {}, [no, el("span", { text: T("notRead") })])]),
      note,
      el("div", { class: "row" }, [
        el("button", { type: "button", class: "go", text: T("save"), on: { click: store } }),
        isNew ? null : el("button", { type: "button", class: "quiet", text: mark && mark.s !== "none" ? T("remove") : T("leaveOut"), on: { click: away } })
      ])
    ], "mark");
  }

  function nowSheet() {
    var cur = M.now(), d, note = el("p", { class: "say", role: "status" });
    var name = el("input", { type: "text", maxlength: 60, placeholder: T("occasionHint"), autocomplete: "off", name: "occ" });
    var year = el("input", { type: "text", inputmode: "numeric", maxlength: 4, name: "year", autocomplete: "off" });
    name.value = cur ? cur.name : ""; year.value = cur ? cur.year : new Date().getFullYear();
    d = sheet(T("setNow"), [el("p", { class: "help", text: T("setNowHelp") }), field(T("occasion"), name), chips(name), field(T("year"), year), note,
      el("div", { class: "row" }, el("button", { type: "button", class: "go", text: T("useIt"), on: { click: function () {
        var y = parseInt(year.value, 10);
        if (!name.value.trim()) { note.textContent = T("nameNeeded"); name.focus(); return; }
        if (!(y >= 1900 && y <= 2200)) { note.textContent = T("yearNeeded"); year.focus(); return; }
        if (!M.setNow(name.value, y)) { note.textContent = T("noSpace"); return; }
        d.close();
      } } }))], "now");
  }

  /* ---------- keeping the marks ---------- */
  function saveCopy() {
    var name = "asmau-sahifa-" + M.today() + ".json", text = M.copy();
    var file = null;
    try { file = new File([text], name, { type: "application/json" }); } catch (e) { /* an old browser */ }
    if (file && navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia("(pointer: coarse)").matches) {
      return navigator.share({ files: [file] }).then(function () { return T("fileDone"); }, function (e) { if (e && e.name === "AbortError") return ""; return download(); });
    }
    return Promise.resolve(download());
    function download() {
      var u = URL.createObjectURL(new Blob([text], { type: "application/json" })), a = el("a", { href: u, download: name });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 30000);
      return T("fileDone");
    }
  }

  // how many marks a copy brought, and each line that was left out, with the word nobody knows
  function loaded(box, r) {
    box.textContent = T("fileAdded", { n: r.added });
    if (!r.left.length) return;
    box.appendChild(el("b", { class: "left", text: r.left.length === 1 ? T("fileLeft1") : T("fileLeft", { n: r.left.length }) }));
    box.appendChild(el("ul", {}, r.left.map(function (x) {
      var where = [x.occ, x.year].filter(Boolean).join(" "), word = x.word == null || x.word === "" ? null : String(x.word).slice(0, 40);
      return el("li", { text: T("fileLine", { n: x.n }) + (where ? " (" + where.slice(0, 70) + ")" : "") + ": " + (word ? T("fileWrong." + x.why, { word: word }) : T("fileEmpty." + x.why)) });
    })));
  }

  // after "Delete my online copy": what that means for the marks, and the one button to keep them online again
  function stoppedNote() {
    var say = el("p", { class: "say", role: "status" }), b = el("button", { type: "button", class: "go", text: T("keepAgain"), on: { click: function () {
      b.disabled = true; say.textContent = T("sync.busy");
      M.keepOnline().then(function (done) { b.disabled = false; say.textContent = done ? "" : T("keepAgainLater"); });
    } } });
    return el("div", { class: "stopped" }, [el("p", { text: T("stopped") }), el("p", { class: "help", text: T("stoppedAll") }), b, say]);
  }

  function keepSheet() {
    var body = el("div", { class: "keep" }), d, off;
    var S = window.AsmauSync, open = false;
    function draw() {
      var c = M.code(), said = el("p", { class: "say", role: "status", "data-sync": true, text: T("sync." + M.state().s) });
      body.textContent = ""; off = M.stopped();
      if (c) {
        body.appendChild(off ? stoppedNote() : el("p", { text: T("codeOn") }));
        body.appendChild(el("p", { class: "code", text: c }));
        body.appendChild(el("p", { class: "help", text: T("codeYour") }));
        body.appendChild(el("p", { class: "help", "data-year": true, text: T("codeYear") }));
        body.appendChild(el("button", { type: "button", class: "quiet", text: T("codeCopy"), on: { click: function () {
          navigator.clipboard.writeText(c).then(function () { said.textContent = T("codeCopied"); }, function () { /* the code stands there to be copied by hand */ });
        } } }));
        body.appendChild(said);
      } else {
        body.appendChild(el("p", { text: T("codeOff") }));
        body.appendChild(el("p", { class: "help", "data-year": true, text: T("codeYear") }));
        if (open) {
          var input = el("input", { type: "text", name: "code", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", maxlength: 24 });
          input.addEventListener("input", function () {
            if (input.selectionStart === input.value.length) input.value = (input.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 16).match(/.{1,4}/g) || []).join("-");
          });
          body.appendChild(field(T("codeIn"), input));
          body.appendChild(el("button", { type: "button", class: "go", text: T("codeUse"), on: { click: function () {
            if (!S.valid(input.value)) { said.textContent = T("codeBad"); return; }
            S.connect(input.value); draw(); M.sync();
          } } }));
        } else {
          body.appendChild(el("div", { class: "row" }, [
            el("button", { type: "button", class: "go", text: T("codeHave"), on: { click: function () { open = true; draw(); body.querySelector("input").focus(); } } }),
            el("button", { type: "button", class: "quiet", text: T("codeNew"), on: { click: function () { S.connect(S.newCode()); draw(); M.sync(); } } })
          ]));
        }
        body.appendChild(said);
      }
      var told = el("p", { class: "say", role: "status" });
      var pick = el("input", { type: "file", accept: ".json,application/json", hidden: true, name: "copy" });
      pick.addEventListener("change", function () {
        var f = pick.files[0]; if (!f) return;
        f.text().then(function (t) { loaded(told, M.load(t)); }).catch(function (e) { told.textContent = e.message === "full" ? T("noSpace") : T("fileBad"); });
        pick.value = "";
      });
      body.appendChild(el("hr"));
      body.appendChild(el("p", { text: T("fileHelp") }));
      body.appendChild(el("div", { class: "row" }, [
        el("button", { type: "button", class: "quiet", text: T("fileSave"), on: { click: function () { saveCopy().then(function (m) { told.textContent = m; }); } } }),
        el("button", { type: "button", class: "quiet", text: T("fileLoad"), on: { click: function () { pick.click(); } } }), pick
      ]));
      body.appendChild(told);
    }
    M.on(function (what) { if (what === "sync" && M.code() && off !== M.stopped()) draw(); var s = body.querySelector("[data-sync]"); if (what === "sync" && s && M.code()) s.textContent = T("sync." + M.state().s); });
    draw();
    d = sheet(T("keep"), body, "keep");
    return d;
  }

  function occText(o) { return o ? o.name + " " + o.year : T("noOccasion"); }
  function markText(m) { return (m.occ ? m.occ + " " : "") + (m.day && !m.occ ? shortDay(m.day) + " " : "") + (m.year || ""); }

  // a device with marks asks the browser not to clear them when space runs low (as Asmau does, scripts/KEEPING.md)
  function hold() { try { navigator.storage.persist().catch(function () {}); } catch (e) { /* not supported */ } }

  window.SahifaMargin = { el: el, sign: sign, dash: dash, held: held, arabic: arabic, mixed: mixed, slip: slip, sheet: sheet, edit: editSheet, nowSheet: nowSheet, keepSheet: keepSheet, stoppedNote: stoppedNote, saveCopy: saveCopy, occText: occText, markText: markText, hold: hold };

  if ("serviceWorker" in navigator) {
    var here = document.currentScript.src;
    window.addEventListener("load", function () { navigator.serviceWorker.register(new URL("sw.js", here).href).catch(function () { /* works without */ }); });
  }
})();
