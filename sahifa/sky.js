/*
  The sky behind a dua. It turns with the reader's place in the text: p goes from 0 (the first words) to 1 (the last).

  Everything here is drawn, there are no picture files, and never people. Two rules keep the words easy to read:
    - The sky behind the words stays on one side: dark with light words, or (Fitr and Friday) light with dark words.
      Bright things (the dawn, the sun, the moon) live in a band at the bottom of the screen, near the horizon, where a
      moon really is at the start of a month. The words fade out before they reach that band (style.css, #front).
    - tests/sahifa.test.js measures the contrast of every colour on every step of every sky (WCAG AA, 4.5 to 1).

  SahifaSky.at(id, p)                         the colours: { top, mid, low, ink, soft, accent, glow, gs, ground }
  SahifaSky.paint(ctx, w, h, id, p, opt)      draws it. opt: { parts, lit, words }: the number of parts, how many are reached,
                                            and where words stand: no star shines behind them (a dot there looks like a
                                            letter's dot), it comes back when they have moved on
  SahifaSky.lines(elements, box)              the lines of their words, for opt.words: [[left, top, right, bottom, 0 to 1]]
*/
(function (root) {
  "use strict";

  var NIGHT = { ink: "#f3ecdc", soft: "#ced2e4", accent: "#efd49a" };
  var SKIES = {
    // deep night: the last of the dusk goes, and the stars come out, one for each part that is read
    kumayl: { still: 0.6, stars: "out", keys: [
      { p: 0, top: "#10163a", mid: "#1a2250", low: "#37305c", glow: "#c27a62", gs: 0.6 },
      { p: 0.22, top: "#0b1030", mid: "#121942", low: "#1f2250", glow: "#7a5068", gs: 0.25 },
      { p: 0.6, top: "#070a20", mid: "#0b1030", low: "#12173a", glow: "#3a4478", gs: 0.12 },
      { p: 1, top: "#03050f", mid: "#060a1e", low: "#0b102c", glow: "#5a6cae", gs: 0.16 }] },
    // dark until the dawn breaks: first a thin white line, then rose, then gold
    sabah: { still: 0.7, stars: "fade", sun: true, keys: [
      { p: 0, top: "#04060f", mid: "#070b1c", low: "#0c1228", glow: "#26304e", gs: 0.1 },
      { p: 0.3, top: "#060a1a", mid: "#0b122c", low: "#141d3e", glow: "#c9d6ec", gs: 0.35 },
      { p: 0.6, top: "#0c1836", mid: "#16264e", low: "#2c3a66", glow: "#e59a7c", gs: 0.75 },
      { p: 1, top: "#1a3a66", mid: "#2a4f7b", low: "#46577e", glow: "#ffd28c", gs: 1 }] },
    // the stars go round the pole while one reads, until their trails close into circles
    tahmid: { still: 0.6, stars: "trails", keys: [
      { p: 0, top: "#0a1534", mid: "#0f1d44", low: "#1c2b58", glow: "#4c6296", gs: 0.25 },
      { p: 1, top: "#040a1e", mid: "#08112e", low: "#101b40", glow: "#3c5288", gs: 0.2 }] },
    // the clouds part, and leave a clear evening
    makarim: { still: 0.8, stars: "one", clouds: true, keys: [
      { p: 0, top: "#30363f", mid: "#3a4049", low: "#464a52", glow: "#7c7f86", gs: 0.3 },
      { p: 0.5, top: "#22364a", mid: "#2f475c", low: "#465a6b", glow: "#d3a878", gs: 0.55 },
      { p: 1, top: "#10294a", mid: "#1b4067", low: "#37597c", glow: "#f3bf7e", gs: 0.85 }] },
    // the thin new moon after sunset; it sinks as the evening goes on
    "ramadan-welcome": { still: 0.3, stars: "out", moon: { from: 0.07, to: 0.07, y0: 0.885, y1: 0.955, side: 1 }, keys: [
      { p: 0, top: "#1c2a54", mid: "#363863", low: "#5a4560", glow: "#f2aa6c", gs: 0.95 },
      { p: 0.5, top: "#101840", mid: "#1e2350", low: "#34305c", glow: "#b5705f", gs: 0.5 },
      { p: 1, top: "#070b20", mid: "#0d1232", low: "#181b42", glow: "#50466c", gs: 0.2 }] },
    // the moon of the last nights: it wanes to the thinnest line, and the morning is near
    "ramadan-farewell": { still: 0.5, stars: "fade", moon: { from: 0.62, to: 0.04, y0: 0.9, y1: 0.89, side: -1 }, keys: [
      { p: 0, top: "#060a1e", mid: "#0b1130", low: "#141a40", glow: "#3c4878", gs: 0.15 },
      { p: 0.7, top: "#0a1230", mid: "#131f48", low: "#262f5c", glow: "#8a6a84", gs: 0.35 },
      { p: 1, top: "#101e44", mid: "#1e305c", low: "#3a426c", glow: "#e2a088", gs: 0.65 }] },
    // full morning
    "fitr-jumua": { still: 0.5, sun: true, day: true, ink: "#14263a", soft: "#364a5c", accent: "#6f4206", keys: [
      { p: 0, top: "#c4ddf0", mid: "#dcebf3", low: "#fbecd2", glow: "#ffd48a", gs: 0.9 },
      { p: 1, top: "#a6d0ef", mid: "#cbe4f5", low: "#eef3ec", glow: "#fff0c4", gs: 0.9 }] }
  };

  function rgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function mix(a, b, f) { return a.map(function (v, i) { return v + (b[i] - v) * f; }); }
  function css(c, a) { return "rgba(" + c.map(Math.round).join(",") + "," + (a == null ? 1 : a) + ")"; }
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

  function at(id, p) {
    var s = SKIES[id] || SKIES.kumayl, k = s.keys, i = 0;
    p = clamp(p);
    while (i < k.length - 2 && p > k[i + 1].p) i++;
    var a = k[i], b = k[i + 1], f = clamp((p - a.p) / (b.p - a.p)), o = {};
    ["top", "mid", "low", "glow"].forEach(function (n) { o[n] = mix(rgb(a[n]), rgb(b[n]), f); });
    o.gs = a.gs + (b.gs - a.gs) * f;
    o.ground = s.day ? mix(o.low, [96, 128, 104], 0.6) : mix(o.low, [0, 0, 0], 0.72);
    o.ink = s.ink || NIGHT.ink; o.soft = s.soft || NIGHT.soft; o.accent = s.accent || NIGHT.accent;
    o.day = !!s.day;
    return o;
  }

  // how much of a star at x, y is left beside the words: 0 behind them, 1 from a little away
  function veil(words, x, y) {
    var v = 1;
    for (var i = 0; words && i < words.length; i++) {
      var r = words[i], d = Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - y, 0, y - r[3]));
      if (d < 16) v = Math.min(v, 1 - (r[4] == null ? 1 : r[4]) * (1 - clamp((d - 5) / 11)));
    }
    return v;
  }
  function lines(els, box) {
    var out = [], range = document.createRange();
    [].forEach.call(els, function (e) { range.selectNodeContents(e); [].forEach.call(range.getClientRects(), function (r) { if (r.width) out.push([r.left - box.left, r.top - box.top, r.right - box.left, r.bottom - box.top, 1]); }); });
    return out;
  }

  // the same stars at the same places every time
  function rand(seed) { return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
  var DUST = {};
  function dust(n) {
    if (DUST[n]) return DUST[n];
    var r = rand(41), out = [];
    for (var i = 0; i < n; i++) out.push({ x: r(), y: r(), s: 0.4 + r() * r() * 0.9, a: 0.25 + r() * 0.5, on: r(), warm: r() });
    return (DUST[n] = out);
  }

  function star(ctx, x, y, r, a, warm) {
    ctx.fillStyle = warm > 0.8 ? "rgba(255,226,186," + a + ")" : warm < 0.2 ? "rgba(198,216,255," + a + ")" : "rgba(245,244,238," + a + ")";
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
  }

  // a star of one's own for each part: a little larger, with a soft light round it
  function partStars(ctx, w, h, n, lit, words) {
    var r = rand(977);
    for (var i = 0; i < n; i++) {
      var x = (0.04 + 0.92 * ((0.3 + i * 0.75488 + r() * 0.1) % 1)) * w, y = (0.02 + 0.86 * ((0.1 + i * 0.56984 + r() * 0.1) % 1)) * h, s = 0.9 + r() * 0.8, a = clamp(lit - i);
      var warm = r();
      a *= veil(words, x, y);
      if (a < 0.01) continue;
      var g = ctx.createRadialGradient(x, y, 0, x, y, s * 6);
      g.addColorStop(0, "rgba(226,232,255," + 0.3 * a * a + ")"); g.addColorStop(1, "rgba(226,232,255,0)");
      ctx.fillStyle = g; ctx.fillRect(x - s * 6, y - s * 6, s * 12, s * 12);
      star(ctx, x, y, s, 0.92 * a, warm);
    }
  }

  function trails(ctx, w, h, p, words) {
    var r = rand(7), cx = w * 0.5, cy = h * 0.36, R = Math.hypot(w, h) * 0.72, sweep = 0.02 + p * 6.26;
    ctx.lineCap = "round";
    for (var i = 0; i < 74; i++) {
      var q = (0.03 + 0.97 * (i + r()) / 74) * R, a0 = r() * 6.2832;
      ctx.strokeStyle = "rgba(214,224,250," + (0.1 + r() * 0.16) + ")"; ctx.lineWidth = 0.7 + r() * 0.6;
      ctx.beginPath(); ctx.arc(cx, cy, q, a0, a0 + sweep); ctx.stroke();
      var ex = cx + q * Math.cos(a0 + sweep), ey = cy + q * Math.sin(a0 + sweep);
      star(ctx, ex, ey, 0.9, 0.75 * veil(words, ex, ey), r());
    }
    star(ctx, cx, cy, 1.5, 0.95 * veil(words, cx, cy), 0.5);
  }

  function clouds(ctx, w, h, p) {
    var r = rand(23);
    for (var i = 0; i < 16; i++) {
      var x = r(), y = r() * 0.9, s = (0.35 + r() * 0.5) * w, a = 0.075 * clamp(1.25 - p * 1.5 + r() * 0.2), d = (x - 0.5) * p * 1.6;
      if (a <= 0) continue;
      ctx.save(); ctx.translate((x + d) * w, y * h); ctx.scale(1, 0.3);
      var g = ctx.createRadialGradient(0, 0, 0, 0, 0, s);
      g.addColorStop(0, "rgba(16,20,26," + a * 2.4 + ")"); g.addColorStop(1, "rgba(16,20,26,0)");
      ctx.fillStyle = g; ctx.fillRect(-s, -s, s * 2, s * 2); ctx.restore();
    }
  }

  // lit: how much of the face is bright (0 to 1). side 1: the bright edge on the right (a new moon after sunset)
  function moon(ctx, x, y, r, lit, side, tilt) {
    var g = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 4);
    g.addColorStop(0, "rgba(255,244,214,0.2)"); g.addColorStop(1, "rgba(255,244,214,0)");
    ctx.fillStyle = g; ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(side, 1);
    ctx.fillStyle = "rgba(255,246,222,0.07)"; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.2832); ctx.fill();
    var k = 1 - 2 * lit;
    ctx.fillStyle = "#fff3d2"; ctx.beginPath(); ctx.arc(0, 0, r, -1.5708, 1.5708, false);
    ctx.ellipse(0, 0, Math.abs(k) * r, r, 0, 1.5708, -1.5708, k > 0); ctx.fill(); ctx.restore();
  }

  function hills(ctx, w, h, c, base, amp, seed, a) {
    ctx.fillStyle = css(c, a); ctx.beginPath(); ctx.moveTo(0, h);
    for (var x = 0; x <= w + 6; x += 6) {
      var u = x / Math.max(w, 1);
      ctx.lineTo(x, h * base - h * amp * (Math.sin(u * 3.1 + seed) * 0.6 + Math.sin(u * 7.3 + seed * 2.1) * 0.28 + Math.sin(u * 17 + seed) * 0.06));
    }
    ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  }

  function paint(ctx, w, h, id, p, opt) {
    var s = SKIES[id] || SKIES.kumayl, c = at(id, p), o = opt || {}, small = h < 200, i;
    p = clamp(p);
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, css(c.top)); g.addColorStop(0.5, css(c.mid)); g.addColorStop(1, css(c.low));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

    if (s.clouds) clouds(ctx, w, h, p);
    if (s.stars === "trails") trails(ctx, w, h, p, o.words);
    else if (s.stars === "one") star(ctx, w * 0.78, h * (small ? 0.3 : 0.05), small ? 1.2 : 1.7, clamp(p * 2 - 0.9), 0.5);
    else if (s.stars) {
      var many = dust(small ? 26 : 230), show = s.stars === "out" ? 0.12 + p * 0.88 : 1 - p * 1.15;
      for (i = 0; i < many.length; i++) {
        var d = many[i], a = clamp((show - d.on) * 6) * d.a;
        if (a > 0.01) a *= veil(o.words, d.x * w, d.y * h * 0.95);
        if (a > 0.01) star(ctx, d.x * w, d.y * h * 0.95, d.s, a, d.warm);
      }
      if (s.stars === "out" && o.parts) partStars(ctx, w, h, o.parts, o.lit, o.words);
    }

    // the light at the horizon: only in the band the words never reach
    var from = small ? 0.35 : 0.845;
    g = ctx.createLinearGradient(0, h * from, 0, h);
    g.addColorStop(0, css(c.glow, 0)); g.addColorStop(0.55, css(c.glow, c.gs * 0.55)); g.addColorStop(1, css(c.glow, c.gs));
    ctx.fillStyle = g; ctx.fillRect(0, h * from, w, h * (1 - from));
    if (s.sun) {
      var sy = s.day ? h * (small ? 0.62 - p * 0.2 : 0.915 - p * 0.025) : h * (1.03 - clamp((p - 0.8) / 0.2) * 0.085), sr = small ? h * 0.13 : 17, sa = s.day ? 1 : clamp((p - 0.8) * 8);
      if (sa) {
        g = ctx.createRadialGradient(w * 0.5, sy, sr * 0.5, w * 0.5, sy, sr * 3.4);
        g.addColorStop(0, "rgba(255,240,200," + 0.75 * sa + ")"); g.addColorStop(1, "rgba(255,226,160,0)");
        ctx.fillStyle = g; ctx.fillRect(w * 0.5 - sr * 3.4, sy - sr * 3.4, sr * 6.8, sr * 6.8);
        ctx.fillStyle = "rgba(255,247,222," + sa + ")"; ctx.beginPath(); ctx.arc(w * 0.5, sy, sr, 0, 6.2832); ctx.fill();
      }
    }
    if (s.moon) {
      var m = s.moon, lit = m.from + (m.to - m.from) * p;
      if (small) moon(ctx, w * 0.5, h * 0.46, h * 0.2, lit, m.side, m.side * 0.45);
      else moon(ctx, w * (m.side > 0 ? 0.7 : 0.32), h * (m.y0 + (m.y1 - m.y0) * p), 15, lit, m.side, m.side * 0.5);
    }
    hills(ctx, w, h, mix(c.ground, c.low, 0.35), small ? 0.86 : 0.965, small ? 0.05 : 0.012, 1.3, 1);
    hills(ctx, w, h, c.ground, small ? 0.93 : 0.985, small ? 0.05 : 0.01, 4.2, 1);
  }

  root.SahifaSky = { at: at, paint: paint, lines: lines, css: css, ids: Object.keys(SKIES), still: function (id) { return (SKIES[id] || SKIES.kumayl).still; } };
  if (typeof module !== "undefined") module.exports = root.SahifaSky;
})(typeof window !== "undefined" ? window : globalThis);
