// RwandaBag – shared by shop.html and members.html: language (Kinyarwanda first), menu, Supabase.
window.HR = (function () {
  var lang = "rw";
  try { lang = localStorage.getItem("hr-lang") || "rw"; } catch (e) {}

  function setLang(l) {
    lang = l;
    window.HR_TR.fill(l);
    document.documentElement.lang = l;
    document.querySelectorAll("[data-" + l + "]").forEach(function (el) {
      el.textContent = el.getAttribute("data-" + l);
    });
    document.querySelectorAll("[data-ph-" + l + "]").forEach(function (el) {
      el.placeholder = el.getAttribute("data-ph-" + l);
    });
    document.querySelectorAll(".lang button").forEach(function (b) {
      b.classList.toggle("on", b.dataset.lang === l);
    });
    try { localStorage.setItem("hr-lang", l); } catch (e) {}
    document.dispatchEvent(new CustomEvent("hr-lang"));
  }

  document.querySelectorAll(".lang button").forEach(function (b) {
    b.addEventListener("click", function () { setLang(b.dataset.lang); });
  });
  var burger = document.getElementById("burger"), nav = document.getElementById("menu");
  if (burger && nav) burger.addEventListener("click", function () { nav.classList.toggle("open"); });

  var cfg = window.HR_CONFIG || {}, db = null;
  if (cfg.url && cfg.anonKey && window.supabase) {
    db = window.supabase.createClient(cfg.url, cfg.anonKey, { auth: { persistSession: true, autoRefreshToken: true } });
  }

  // safe way to build page parts (never puts outside text in as HTML)
  function el(tag, props, kids) {
    var e = document.createElement(tag);
    if (props) Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (v == null || v === false) return;
      if (k === "text") e.textContent = v;
      else if (k === "class") e.className = v;
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? "" : v);
    });
    (kids || []).forEach(function (c) {
      if (c == null || c === false) return;
      e.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return e;
  }

  var api = {
    WHATSAPP: "250791209808",
    db: db,
    el: el,
    t: function (rw, en) { return lang === "rw" ? rw : window.HR_TR(lang, en); },
    get lang() { return lang; },
    setLang: setLang,
    whatsapp: function (text) {
      window.open("https://wa.me/" + api.WHATSAPP + "?text=" + encodeURIComponent(text), "_blank", "noopener");
    },
    date: function (d) {
      return new Date(d).toLocaleString(lang === "rw" ? "rw-RW" : lang === "fr" ? "fr-FR" : lang === "sw" ? "sw" : "en-GB",
        { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
    }
  };
  setTimeout(function () { setLang(lang); }, 0);
  return api;
})();
