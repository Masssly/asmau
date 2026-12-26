// The reading page of one dua: the text on one long page, the sky that turns behind it, the margin at both ends.
(function () {
  "use strict";
  var M = window.SahifaMarks, T = window.SahifaT, G = window.SahifaMargin, Sky = window.SahifaSky, el = G.el;
  var id = document.body.getAttribute("data-dua"), $ = function (x) { return document.getElementById(x); };
  var root = document.documentElement, calm = matchMedia("(prefers-reduced-motion: reduce)");
  function get(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* only for now */ } }

  /* ---------- how the text looks ---------- */
  var look = Object.assign({ ar: true, en: true, size: 2 }, get("sahifa:look"));
  var SIZES = [[24, 16], [27, 17], [31, 18.5], [36, 21], [42, 24], [49, 28]];
  function applyLook() {
    var s = SIZES[look.size] || SIZES[2];
    root.style.setProperty("--ar", s[0] + "px"); root.style.setProperty("--en", s[1] + "px");
    root.classList.toggle("no-ar", !look.ar); root.classList.toggle("no-en", !look.en);
  }
  // change the look and stay at the same words
  function relook(f) { var at = here(), y = at ? at.getBoundingClientRect().top : 0; f(); set("sahifa:look", look); applyLook(); if (at) window.scrollBy(0, at.getBoundingClientRect().top - y); measure(); }
  function textSheet() {
    var box = el("div");
    function draw() {
      box.textContent = "";
      var sw = function (k, other, word) {
        return el("button", { type: "button", class: "switch", role: "switch", "aria-checked": String(look[k]), on: { click: function () {
          relook(function () { look[k] = !look[k]; if (!look[k] && !look[other]) look[other] = true; }); draw();
        } } }, [el("span", { text: word }), el("i")]);
      };
      box.appendChild(sw("ar", "en", T("showArabic"))); box.appendChild(sw("en", "ar", T("showEnglish")));
      var step = function (d, word, sign) { return el("button", { type: "button", "aria-label": word, disabled: d < 0 ? look.size === 0 : look.size === SIZES.length - 1, text: sign, on: { click: function () { relook(function () { look.size += d; }); draw(); } } }); };
      box.appendChild(el("div", { class: "size" }, [el("span", { text: T("size") }), step(-1, T("smaller"), "A−"), step(1, T("larger"), "A+")]));
    }
    draw(); G.sheet(T("text"), box, "text");
  }

  /* ---------- the sky ---------- */
  var back = $("sky"), front = $("front"), parts = [], tops = [], from = 0, to = 1, p = 0, lit = 0, want = 0, wantLit = 0, raf = 0, W = 0, H = 0;
  function measure() {
    var y = window.scrollY;
    H = window.innerHeight;
    tops = parts.map(function (e) { return e.getBoundingClientRect().top + y; });
    if (tops.length) { from = Math.max(0, tops[0] - H * 0.7); to = Math.max(from + 1, parts[parts.length - 1].getBoundingClientRect().bottom + y - H * 0.8); }
    aim();
  }
  function aim() {
    var y = window.scrollY;
    if (calm.matches) { want = Sky.still(id); wantLit = parts.length * want; p = want; lit = wantLit; }
    else {
      want = Math.max(0, Math.min(1, (y - from) / (to - from)));
      wantLit = 0;                                         // each part lights its star once it has come up to be read
      var line = y + H * 0.62;
      while (wantLit < tops.length && tops[wantLit] < line) wantLit++;
    }
    if (!raf) raf = requestAnimationFrame(step);
  }
  function step() {
    raf = 0;
    var dp = want - p, dl = wantLit - lit;
    p += Math.abs(dp) < 0.0006 ? dp : dp * 0.07; lit += Math.abs(dl) < 0.01 ? dl : dl * 0.06;
    draw();
    if (p !== want || lit !== wantLit) raf = requestAnimationFrame(step);
  }
  // where words stand now: the stars there fade behind them. Under the bar and at the horizon the words themselves fade
  // (style.css, #front). With "reduce motion" nothing may twinkle while one scrolls: the whole column stays without stars.
  function words(w, h) {
    var bar = [$("barTitle"), $("homeBtn"), $("textBtn")], box = { left: 0, top: 0 }, last = parts[parts.length - 1];
    if (calm.matches) {
      var m = $("text").getBoundingClientRect(), gone = last ? Math.max(0, Math.min(1, 1.25 - 2 * last.getBoundingClientRect().bottom / h)) : 1;
      return [[m.left, 0, m.right, h * 0.86, 1 - gone]];
    }
    var near = parts.filter(function (e, i) { return tops[i] < window.scrollY + h && (i + 1 === tops.length || tops[i + 1] > window.scrollY); });
    var els = window.scrollY < h ? [$("title"), $("titleAr"), $("from"), $("goOn")] : [];
    near.forEach(function (e) { els.push.apply(els, e.querySelectorAll("p")); });
    return Sky.lines(bar, box).concat(Sky.lines(els, box).filter(function (r) {
      // as long as any part of the line can be read, top or bottom, no star shines in it
      r[4] = Math.max(0, Math.min(1, (r[3] - 50) / 24, (h * 0.86 - r[1]) / (h * 0.07)));
      return r[4] > 0 && r[1] < h;
    }));
  }
  function draw() {
    var r = Math.min(window.devicePixelRatio || 1, 2), w = back.clientWidth, h = back.clientHeight;
    if (!w || !h) return;
    if (back.width !== Math.round(w * r) || back.height !== Math.round(h * r)) { [back, front].forEach(function (c) { c.width = Math.round(w * r); c.height = Math.round(h * r); }); }
    var x = back.getContext("2d"), f = front.getContext("2d"), c = Sky.at(id, p);
    x.setTransform(r, 0, 0, r, 0, 0);
    Sky.paint(x, w, h, id, p, { parts: parts.length, lit: lit, words: words(w, h) });
    f.clearRect(0, 0, front.width, front.height); f.drawImage(back, 0, 0);
    // on the body, where style.css has the colours of the first moment: on <html> those would win
    var b = document.body.style; b.setProperty("--halo", Sky.css(c.mid)); b.setProperty("--ink", c.ink); b.setProperty("--soft", c.soft); b.setProperty("--accent", c.accent);
    var m = document.querySelector('meta[name="theme-color"]'), top = Sky.css(c.top); if (m.content !== top) m.content = top;
    root.setAttribute("data-p", p.toFixed(3)); root.setAttribute("data-lit", Math.round(lit)); root.toggleAttribute("data-still", p === want && lit === wantLit);
  }

  /* ---------- the place in the text ---------- */
  // the part at the upper third of the screen
  function here() {
    var line = window.innerHeight * 0.34, got = null;
    for (var i = 0; i < parts.length; i++) { if (parts[i].getBoundingClientRect().top <= line) got = parts[i]; else break; }
    return got;
  }
  var placeTimer = null, moved = false;
  function notePlace() {
    clearTimeout(placeTimer);
    placeTimer = setTimeout(function () {
      if (!moved) return;                                   // just opened: the place from last time stands
      var e = here(), last = parts[parts.length - 1];
      if (last && last.getBoundingClientRect().bottom < window.innerHeight) set("sahifa:place:" + id, null);
      else if (e && e !== parts[0]) set("sahifa:place:" + id, { part: e.getAttribute("data-part") });
    }, 400);
  }
  window.addEventListener("scroll", function () { if (!moved && window.scrollY > 40) moved = true; aim(); notePlace(); }, { passive: true });
  window.addEventListener("resize", measure);
  if (calm.addEventListener) calm.addEventListener("change", aim);

  /* ---------- the screen stays on ---------- */
  var lock = null;
  function awake() {
    if (document.hidden || lock || !navigator.wakeLock) return;
    navigator.wakeLock.request("screen").then(function (l) { lock = l; l.addEventListener("release", function () { lock = null; }); }).catch(function () { /* not allowed now: the next touch asks again */ });
  }
  document.addEventListener("visibilitychange", awake); document.addEventListener("pointerdown", awake); awake();

  /* ---------- the margin ---------- */
  var fresh = null;
  function margins() {
    var a = $("slipTop"), b = $("slipEnd"), o = M.now();
    a.textContent = ""; a.appendChild(G.slip(id));
    b.textContent = ""; b.appendChild(G.slip(id, { big: true, edit: true, fresh: fresh }));
    $("under").textContent = G.occText(o);
  }
  function readIt() {
    var m = M.tick(id), say = $("said");
    say.textContent = "";
    if (!m) { say.textContent = T("noSpace"); return; }
    fresh = m.id; G.hold(); set("sahifa:place:" + id, null); margins();
    $("readBtn").hidden = true;
    var undo = el("button", { type: "button", class: "quiet", text: T("undo"), on: { click: function () {
      M.remove(m.id); fresh = null; margins(); $("readBtn").hidden = false; say.textContent = T("undone"); $("readBtn").focus();
    } } });
    say.appendChild(el("span", { text: T("written") + " " })); say.appendChild(undo);
    // said once, after the first tick, when nothing else keeps the marks
    if (!M.code() && !get("sahifa:told")) {
      set("sahifa:told", 1);
      var note = el("div", { class: "once", id: "once" }, [el("p", { text: T("keepOnce") }), el("div", { class: "row" }, [
        el("button", { type: "button", class: "go", text: T("keepCode"), on: { click: G.keepSheet } }),
        el("button", { type: "button", class: "quiet", text: T("keepFile"), on: { click: function () { G.saveCopy(); } } })])]);
      $("said").parentNode.insertBefore(note, $("said").nextSibling);
    }
  }

  /* ---------- the page ---------- */
  // the asterisk of a footnote: another copy has another word here
  function asterisk() {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), d = document.createElementNS("http://www.w3.org/2000/svg", "path");
    s.setAttribute("viewBox", "0 0 18 18"); s.setAttribute("aria-hidden", "true"); d.setAttribute("d", "M9 2.5v13 M3.4 5.75l11.2 6.5 M14.6 5.75l-11.2 6.5"); s.appendChild(d);
    return s;
  }
  function fill(j) {
    $("title").textContent = j.title; $("titleAr").textContent = G.arabic(j.title_ar); $("barTitle").textContent = j.title.replace(/ \(.*$/, ""); $("from").textContent = j.from || "";
    document.title = j.title + " · " + T("site");
    // a title of three or four words gets the whole width; beside the paper it would stand one word to a line
    document.querySelector(".head").classList.toggle("long", j.title_ar.trim().split(/\s+/).length > 2);
    var box = $("text");
    j.parts.forEach(function (x) {
      var ar = el("p", { class: "ar", lang: "ar", dir: "rtl", text: G.arabic(x.ar) }), note = null;
      if (x.var) {                                          // where the copies differ: only behind a small sign
        note = el("p", { class: "var", id: "v-" + x.id, hidden: true }, G.mixed(x.var));
        ar.appendChild(el("button", { type: "button", class: "differ", "aria-label": T("differ"), "aria-expanded": "false", "aria-controls": "v-" + x.id, on: { click: function (e) {
          note.hidden = !note.hidden; e.currentTarget.setAttribute("aria-expanded", String(!note.hidden)); measure();
        } } }, asterisk()));
      }
      box.appendChild(el("section", { class: "part", id: "p-" + x.id, "data-part": x.id }, [ar, note, el("p", { class: "en", lang: "en", text: x.en })]));
    });
    parts = [].slice.call(box.children);
    var ab = $("aboutBody"), row = function (h, t) { if (t) { ab.appendChild(el("h3", { text: h })); ab.appendChild(el("p", { text: t })); } };
    if (j.about) [].concat(j.about).forEach(function (t) { ab.appendChild(el("p", { text: t })); });
    row(T("aboutFrom"), j.from); row(T("aboutWhen"), j.when); row(T("aboutSource"), j.source);
    if (!/checked by a scholar/.test(j.source || "")) ab.appendChild(el("p", { class: "honest", text: T("englishNew") }));
    $("aboutBox").hidden = false; $("end").hidden = false;
    var was = get("sahifa:place:" + id), e = was && document.getElementById("p-" + was.part);
    if (e) {
      var b = $("goOn"); b.hidden = false;
      b.addEventListener("click", function () { b.hidden = true; moved = true; window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.2); });
    }
  }

  document.querySelectorAll("[data-t]").forEach(function (e) { e.textContent = T(e.getAttribute("data-t")); });
  $("title").textContent = $("barTitle").textContent = T("names." + id); document.title = T("names." + id) + " · " + T("site");
  $("homeBtn").setAttribute("aria-label", T("home")); $("textBtn").setAttribute("aria-label", T("text"));
  $("textBtn").addEventListener("click", textSheet);
  $("readBtn").addEventListener("click", readIt);
  $("changeNow").addEventListener("click", G.nowSheet);
  $("addPast").addEventListener("click", function () { G.edit(id); });
  $("slipTop").addEventListener("click", function () { document.getElementById("marginHead").scrollIntoView({ block: "center", behavior: calm.matches ? "auto" : "smooth" }); });
  M.on(function (what) { if (what !== "sync") margins(); });
  applyLook(); margins(); measure();

  fetch("../data/" + id + ".json").then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).then(fill, function (e) {
    $("missing").hidden = false; $("missing").textContent = T(e.message === "404" ? "soon" : "offlineMissing"); $("end").hidden = false;
  }).then(function () {
    var ready = function () { measure(); root.setAttribute("data-ready", ""); };
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(ready);
  });
  M.sync();
})();
