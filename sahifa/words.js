/*
  Every word of the pages that is not part of a dua, in one place, so that other languages can follow: add a block with
  the same keys. {x} is filled in by the page. What belongs to one dua (title, source, about) is in data/<id>.json.
*/
window.SAHIFA_WORDS = {
  en: {
    site: "Sahifa",
    tagline: "Seven duas of Imam Ali and Imam Zayn al-Abidin",
    home: "All duas",
    // short names, used until a dua's data file gives its own title
    names: {
      kumayl: "Dua Kumayl", sabah: "Dua as-Sabah", tahmid: "In praise of Allah", makarim: "Noble character",
      "ramadan-welcome": "Welcoming Ramadan", "ramadan-farewell": "Farewell to Ramadan", "fitr-jumua": "Fitr and Friday"
    },
    soon: "The text is on its way.",
    offlineMissing: "This text could not be opened. Please try again with internet.",

    // the one that fits now
    fits: {
      kumayl: "It is the night before Friday", shaban: "It is the night of 15 Shaban", sabah: "It is early morning", "ramadan-welcome": "Ramadan is beginning",
      "ramadan-farewell": "Ramadan is ending", fitr: "It is Eid al-Fitr", friday: "It is Friday"
    },
    open: "Open",
    hijri: "{d} {month} {y}",
    months: ["Muharram", "Safar", "Rabi al-Awwal", "Rabi al-Thani", "Jumada al-Ula", "Jumada al-Thani", "Rajab", "Shaban", "Ramadan", "Shawwal", "Dhu al-Qada", "Dhu al-Hijja"],
    moonDay: "Islamic date",
    moonHelp: "Worked out on this device. Where the moon was seen a day earlier or later, move it here.",
    dayLess: "One day earlier", dayMore: "One day later", dayOff: "as calculated", dayShift: "{n} day",

    // reading
    goOn: "Go on where you stopped",
    text: "Text",
    showArabic: "Arabic", showEnglish: "English", size: "Size", smaller: "Smaller", larger: "Larger",
    about: "About this dua",
    aboutFrom: "Who it comes from", aboutWhen: "When it is read", aboutSource: "Where this text is from",
    differ: "Other copies have it differently",
    englishNew: "The English is a new translation. It has not been checked by a scholar yet.",
    close: "Close",

    // the pencil margin
    margin: "Your margin",
    marginEmpty: "Nothing here yet",
    readIt: "I have read it",
    under: "It goes under",
    noOccasion: "no occasion chosen",
    noName: "read",
    change: "Change",
    written: "Written in your margin.",
    undo: "Undo",
    undone: "Taken out again.",
    addPast: "Add an earlier one",
    editMark: "Change this mark",
    occasion: "Occasion", occasionHint: "Ramadan, 30 days, Umrah …",
    year: "Year", day: "Day, if you know it",
    didRead: "Read", notSure: "Not sure", notRead: "Not read",
    save: "Save", remove: "Delete", leaveOut: "Leave it out here",
    yearNeeded: "Please write a year, for example 2024.",
    nameNeeded: "Please write a word for the occasion.",
    now: "Now",
    setNow: "Which occasion is it now?",
    setNowHelp: "Your own words. New ticks go under it until you change it.",
    useIt: "Use this",
    lastRead: "last: {when}",
    neverRead: "no mark yet",
    stillOpen: "still open",
    readNow: "read",
    tickLabel: "read", ringLabel: "not sure if read", noneLabel: "not read",
    noSpace: "This browser does not let the page keep anything. The mark was not saved.",

    // keeping the marks
    keep: "Keep my marks",
    keepOnce: "Your marks are only on this device now. A browser can delete them when the page isn’t opened for a while. Two ways to keep them:",
    keepCode: "Family code", keepFile: "Save a copy",
    codeOn: "Your marks are kept with your family code. They are locked on this device first, so nobody else can read them.",
    codeYour: "Your family code. Write it down: it is the only way back.",
    codeOff: "With an Asmau family code your marks are also kept online, locked on this device first. Everyone who uses the same code sees the same marks.",
    codeHave: "I have a code", codeNew: "Make a new code", codeUse: "Use this code", codeBad: "That doesn’t look like a family code. It has 16 letters and numbers.",
    codeIn: "Family code", codeCopy: "Copy the code", codeCopied: "Copied.",
    codeYear: "A code nobody uses for a year is deleted online. Opening Sahifa counts as use.",
    stopped: "The online copy of your marks was deleted. The marks on your devices stay, and they don’t go online again by themselves.",
    stoppedAll: "The button is for all devices with your family code.",
    keepAgain: "Keep them online again", keepAgainLater: "That needs internet. Please try again later.",
    fileHelp: "A copy is a small file. Keep it in your files or send it to yourself. Loading a copy only adds marks, it never deletes any.",
    fileSave: "Save a copy", fileLoad: "Load a copy",
    fileLeft1: "1 line was left out, because it can’t be understood:", fileLeft: "{n} lines were left out, because they can’t be understood:",
    fileLine: "Line {n}",
    fileWrong: {
      dua: "there is no dua called “{word}”.", s: "“{word}” is not a word for a mark. It must be tick, ring or none.", year: "“{word}” is not a year.", day: "“{word}” is not a day.",
      id: "“{word}” can’t be its id.", twice: "the id “{word}” is there twice.", k: "“{word}” is not a kind of line.", line: "it is not a mark."
    },
    fileEmpty: { dua: "the dua is missing.", s: "the word for the mark is missing.", year: "the year is missing.", day: "the day is empty.", id: "its id is missing.", twice: "its id is there twice.", k: "its kind (k) is missing.", line: "it is not a mark." },
    fileAdded: "{n} added.", fileBad: "This is not a copy from this page.", fileDone: "The copy is made.",
    sync: { off: "", stopped: "", busy: "Checking …", ok: "Everything is kept online.", later: "Not online right now. It will go by itself later.", full: "The online space of this family code is full. Your marks are still on this device." }
  }
};
(function () {
  var W = window.SAHIFA_WORDS.en;
  function get(key) { return key.split(".").reduce(function (o, k) { return o == null ? o : o[k]; }, W); }
  window.SahifaT = function (key, v) {
    var s = get(key);
    if (typeof s === "string" && v) s = s.replace(/\{(\w+)\}/g, function (m, k) { return v[k] == null ? "" : v[k]; });
    return s == null ? key : s;
  };
})();
