// RwandaBag – languages beyond Kinyarwanda and English. The words are in fr.js and sw.js, by their English text.
// To add a language: a new words file like fr.js, a button data-lang in the 3 pages, and its lines in app.js.
window.HR_TR = function (l, en) {
  var L = (window.HR_WORDS || {})[l], m;
  if (!L || en == null) return en;
  if (Object.prototype.hasOwnProperty.call(L.words, en)) return L.words[en];
  // texts with numbers that change (app versions, prices, bag numbers)
  if ((m = /^Version ([\d.]+) · Android ([\d.]+) or newer · ([\d.]+) MB$/.exec(en))) return L.version.replace("{v}", m[1]).replace("{a}", m[2]).replace("{m}", m[3]);
  if ((m = /^([\d,]+) RWF per month$/.exec(en))) return L.month.replace("{p}", m[1]);
  if ((m = /^Open the (\S+\.apk) file once it has downloaded\.$/.exec(en))) return L.apk.replace("{f}", m[1]);
  if ((m = /^(.+) · (Nº .+)$/.exec(en))) return window.HR_TR(l, m[1]) + " · " + m[2];
  return en;   // not translated yet: English
};
// give every English text on the page its translation (called on each language change)
window.HR_TR.fill = function (l) {
  if (!(window.HR_WORDS || {})[l]) return;
  document.querySelectorAll("[data-en]").forEach(function (e) { e.setAttribute("data-" + l, window.HR_TR(l, e.getAttribute("data-en"))); });
  document.querySelectorAll("[data-ph-en]").forEach(function (e) { e.setAttribute("data-ph-" + l, window.HR_TR(l, e.getAttribute("data-ph-en"))); });
};
