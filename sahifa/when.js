/*
  Which dua fits now. Only a suggestion. The Islamic date is worked out on the device (the Umm al-Qura calendar every
  browser knows), moved by a day either way if the reader says so. The Islamic day begins at sunset; without asking where
  the reader is, 18:00 stands for it.
*/
(function (root) {
  "use strict";
  var fmt = null;
  function hijri(d, shift) {
    var e = new Date(d.getTime() + ((shift || 0) + (d.getHours() >= 18 ? 1 : 0)) * 864e5), o = {};
    e.setHours(12, 0, 0, 0);
    try {
      fmt = fmt || new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric", year: "numeric" });
      fmt.formatToParts(e).forEach(function (p) { o[p.type] = parseInt(p.value, 10); });
    } catch (err) { return null; }
    return o.day && o.month && o.year > 1300 && o.year < 1700 ? { d: o.day, m: o.month, y: o.year } : null;
  }
  // → { id, why } (why: a key of words.js "fits"), or null when nothing in particular fits
  function fits(d, shift) {
    var h = hijri(d, shift), hour = d.getHours(), wd = d.getDay();
    if (h && ((h.m === 8 && h.d === 30) || (h.m === 9 && h.d <= 2))) return { id: "ramadan-welcome", why: "ramadan-welcome" };
    if (h && h.m === 9 && h.d >= 28) return { id: "ramadan-farewell", why: "ramadan-farewell" };
    if (h && h.m === 10 && h.d === 1) return { id: "fitr-jumua", why: "fitr" };
    if (h && h.m === 8 && h.d === 15 && (hour >= 18 || hour < 4)) return { id: "kumayl", why: "shaban" };
    if ((wd === 4 && hour >= 17) || (wd === 5 && hour < 4)) return { id: "kumayl", why: "kumayl" };
    if (wd === 5 && hour >= 7 && hour < 17) return { id: "fitr-jumua", why: "friday" };
    if (hour >= 4 && hour < 10) return { id: "sabah", why: "sabah" };
    return null;
  }
  root.SahifaWhen = { hijri: hijri, fits: fits };
  if (typeof module !== "undefined") module.exports = root.SahifaWhen;
})(typeof window !== "undefined" ? window : globalThis);
