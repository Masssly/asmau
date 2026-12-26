// The first page: the contents page of the book, with the pencil in its margin.
(function () {
  "use strict";
  var M = window.SahifaMarks, T = window.SahifaT, G = window.SahifaMargin, W = window.SahifaWhen, el = G.el, list = window.SAHIFA_LIST;
  var $ = function (id) { return document.getElementById(id); }, data = {};
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function shift() { var n = parseInt(get("sahifa:moon"), 10); return n === 1 || n === -1 ? n : 0; }
  // ?now=2027-02-08T20:00 shows the page as it is at that time (for the tests and for looking at it)
  function clock() { var q = /[?&]now=([\dT:-]+)/.exec(location.search), d = q ? new Date(q[1]) : new Date(); return isNaN(d) ? new Date() : d; }

  function title(id) { return data[id] ? data[id].title : T("names." + id); }
  function drawSky(c, id, p, words) {
    var r = Math.min(window.devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight, x = c.getContext("2d");
    c.width = w * r; c.height = h * r; x.scale(r, r);
    window.SahifaSky.paint(x, w, h, id, p, { words: words ? window.SahifaSky.lines(words, c.getBoundingClientRect()) : null });
  }

  function top() {
    var d = clock(), f = W.fits(d, shift()), h = W.hijri(d, shift()), box = $("fits");
    box.textContent = "";
    box.hidden = !f;
    if (f) {
      var ready = list.some(function (x) { return x.id === f.id && x.ready; }), c = el("canvas", { "aria-hidden": "true" });
      box.appendChild(el(ready ? "a" : "div", { class: "fit" + (window.SahifaSky.at(f.id, 0).day ? " day" : ""), href: ready ? f.id + "/" : null }, [c,
        el("span", { class: "fit-in" }, [el("small", { text: T("fits." + f.why) }), el("strong", { text: title(f.id) }), ready ? el("span", { class: "fit-go", text: T("open") }) : null])]));
      drawSky(c, f.id, f.id === "kumayl" ? 0.75 : 0.35, box.querySelectorAll(".fit-in > *"));
    }
    $("hijri").textContent = h ? T("hijri", { d: h.d, month: T("months")[h.m - 1], y: h.y }) : "";
    $("hijriBtn").hidden = !h;
  }

  function rows() {
    var o = M.now(), ol = $("list");
    $("nowText").textContent = G.occText(o);
    ol.textContent = "";
    list.forEach(function (x) {
      var last = M.last(x.id), done = M.markIn(x.id, o), t = data[x.id];
      var c = el("canvas", { class: "port", "aria-hidden": "true" });
      // one line in pencil: the current occasion with its sign, or a dash (still open in it) and the last time
      var show = done || (o ? null : last), words = show ? G.held(G.markText(show), G.sign(show)) : !last ? [T("neverRead")] :
        last.s === "ring" ? G.held(T("lastRead", { when: G.markText(last) }), G.sign(last)) : [T("lastRead", { when: G.markText(last) })];
      if (o && !done) words.unshift(G.dash(x.id), el("span", { class: "sr", text: T("stillOpen") + ", " }));
      if (show) words.push(el("span", { class: "sr", text: " " + T(show.s + "Label") }));
      var when = el("span", { class: "pencil" }, words);
      var li = el("li", { "data-dua": x.id }, el(x.ready ? "a" : "div", { class: "item", href: x.ready ? x.id + "/" : null }, [c,
        el("span", { class: "names" }, [t ? el("span", { class: "ar", lang: "ar", dir: "rtl", text: G.arabic(t.title_ar) }) : null, el("span", { class: "en", text: title(x.id) }), when, x.ready ? null : el("small", { text: T("soon") })])]));
      ol.appendChild(li);
      drawSky(c, x.id, x.id === "sabah" ? 0.95 : x.id === "ramadan-farewell" ? 0.45 : 0.5);
    });
  }

  function moonSheet() {
    var say = el("p", { class: "code" }), pick = el("div", { class: "steps" });
    function draw() {
      var n = shift(), h = W.hijri(clock(), n);
      say.textContent = h ? T("hijri", { d: h.d, month: T("months")[h.m - 1], y: h.y }) : "";
      pick.textContent = "";
      [-1, 0, 1].forEach(function (v) {
        pick.appendChild(el("button", { type: "button", "aria-pressed": String(v === n), text: v ? T("dayShift", { n: v > 0 ? "+1" : "−1" }) : T("dayOff"), on: { click: function () {
          try { localStorage.setItem("sahifa:moon", String(v)); } catch (e) { /* only for now */ }
          draw(); top();
        } } }));
      });
    }
    draw();
    G.sheet(T("moonDay"), [el("p", { class: "help", text: T("moonHelp") }), say, pick], "moon");
  }

  document.querySelectorAll("[data-t]").forEach(function (e) { e.textContent = T(e.getAttribute("data-t")); });
  $("nowBtn").addEventListener("click", G.nowSheet);
  $("keepBtn").addEventListener("click", G.keepSheet);
  $("hijriBtn").addEventListener("click", moonSheet);
  // the marks were deleted online: said here until they are kept there again
  function online() { var box = $("stopped"), off = M.stopped(); if (box.hidden !== off) return; box.hidden = !off; box.textContent = ""; if (off) box.appendChild(G.stoppedNote()); }
  var waiting = 0;
  M.on(function (what) { if (what === "sync") { online(); return; } cancelAnimationFrame(waiting); waiting = requestAnimationFrame(rows); });
  top(); rows(); online();
  // the titles come from the data files
  Promise.all(list.filter(function (x) { return x.ready; }).map(function (x) {
    return fetch("data/" + x.id + ".json").then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j) data[x.id] = j; }).catch(function () { /* its short name stays */ });
  })).then(function () { top(); rows(); document.documentElement.setAttribute("data-ready", ""); });
  if (M.count()) G.hold();
  M.sync();
})();
