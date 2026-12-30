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

// Language switch: two buttons show at a time and the next language slides in every 2 seconds.
// It waits while someone touches it, and shows all buttons at once for keyboard users or when the phone asks for less motion.
(function () {
  var EVERY = 2000, SLIDE = 400, AFTER_CHOICE = 6000;
  var box = document.querySelector(".lang");
  if (!box) return;
  var now = "rw";
  try { now = localStorage.getItem("hr-lang") || "rw"; } catch (e) {}

  // small line under the switch: "Choose language", in the language at the front
  var HINT = { rw: "Hitamo ururimi", en: "Choose language", fr: "Choisir la langue", sw: "Chagua lugha" };
  var wrap = document.createElement("div"), hint = document.createElement("small");
  wrap.className = "lang-wrap"; hint.className = "lang-hint"; hint.setAttribute("aria-hidden", "true");
  box.parentNode.insertBefore(wrap, box); wrap.appendChild(box); wrap.appendChild(hint);
  function tell(l) {
    if (hint.lang === l) return;
    hint.lang = l; hint.textContent = HINT[l] || HINT.en;
    hint.classList.remove("in"); void hint.offsetWidth; hint.classList.add("in");
  }
  tell(now);
  box.addEventListener("click", function (ev) { var b = ev.target.closest("button"); if (b) tell(b.dataset.lang); });
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var track = document.createElement("div"), timer = null, held = false, sliding = false;
  track.className = "lang-track";
  while (box.firstElementChild) track.appendChild(box.firstElementChild);
  box.appendChild(track);
  box.classList.add("turning");

  function first(l) {   // bring this language to the front
    for (var n = 0; n < track.children.length && track.firstElementChild.dataset.lang !== l; n++) track.appendChild(track.firstElementChild);
  }
  function wait(ms) { clearTimeout(timer); timer = setTimeout(next, ms); }
  function settle() {
    if (!sliding) return;
    sliding = false;
    track.style.transition = "none"; track.style.transform = "";
    track.appendChild(track.firstElementChild);
    tell(track.firstElementChild.dataset.lang);
  }
  function next() {
    if (held || document.hidden || box.classList.contains("all")) { wait(EVERY); return; }
    sliding = true;
    track.style.transition = "transform " + SLIDE + "ms ease-in-out";
    track.style.transform = "translateX(-" + track.firstElementChild.offsetWidth + "px)";
    timer = setTimeout(function () {
      if (held) { timer = setTimeout(function () { settle(); wait(EVERY); }, SLIDE); return; }   // a finger is on it: do not move the button away
      settle(); wait(EVERY);
    }, SLIDE + 20);
  }
  box.addEventListener("pointerenter", function () { held = true; });
  box.addEventListener("pointerdown", function () { held = true; });
  ["pointerleave", "pointercancel"].forEach(function (e) { box.addEventListener(e, function () { held = false; }); });
  box.addEventListener("click", function (ev) {
    var b = ev.target.closest("button");
    if (!b) return;
    sliding = false; track.style.transition = "none"; track.style.transform = "";
    if (!box.classList.contains("all")) first(b.dataset.lang);   // the chosen language stays in view for a while
    wait(AFTER_CHOICE);
  });
  box.addEventListener("focusin", function (ev) {
    if (!ev.target.matches(":focus-visible")) return;
    settle(); box.classList.add("all"); box.scrollLeft = 0;
  });
  box.addEventListener("focusout", function (ev) { if (!box.contains(ev.relatedTarget)) box.classList.remove("all"); });

  first(now);
  wait(EVERY);
})();
