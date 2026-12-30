// RwandaBag – language switch (Kinyarwanda first), menu, orders by WhatsApp.
(function () {
  var WHATSAPP = "250791209808";
  var lang = "rw";
  try { lang = localStorage.getItem("hr-lang") || "rw"; } catch (e) {}

  function setLang(l) {
    lang = l;
    window.HR_TR.fill(l);
    document.documentElement.lang = l;
    document.querySelectorAll("[data-" + l + "]").forEach(function (el) {
      el.textContent = el.getAttribute("data-" + l);
    });
    document.querySelectorAll(".lang button").forEach(function (b) {
      b.classList.toggle("on", b.dataset.lang === l);
    });
    try { localStorage.setItem("hr-lang", l); } catch (e) {}
  }

  document.querySelectorAll(".lang button").forEach(function (b) {
    b.addEventListener("click", function () { setLang(b.dataset.lang); });
  });

  // phone menu
  var nav = document.getElementById("menu");
  document.getElementById("burger").addEventListener("click", function () { nav.classList.toggle("open"); });
  nav.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { nav.classList.remove("open"); }); });

  function openWhatsApp(text) {
    window.open("https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(text), "_blank", "noopener");
  }

  // "Order" buttons
  document.querySelectorAll(".order").forEach(function (b) {
    b.href = "#";
    b.addEventListener("click", function (ev) {
      ev.preventDefault();
      var item = b.getAttribute("data-item-" + lang) || b.getAttribute("data-item-en");
      var priced = /RWF/.test(item);   // the bag cards already name the size and its price
      openWhatsApp(lang === "rw"
        ? "Muraho RwandaBag! Ndifuza gutumiza: " + item + "." + (priced ? "" : " Igiciro ni angahe?")
        : lang === "fr"
        ? "Bonjour RwandaBag ! Je voudrais commander : " + item + "." + (priced ? "" : " Quel est le prix ?")
        : lang === "sw"
        ? "Habari RwandaBag! Ningependa kuagiza: " + item + "." + (priced ? "" : " Bei ni kiasi gani?")
        : "Hello RwandaBag! I would like to order: " + item + "." + (priced ? "" : " What is the price?"));
    });
  });

  // contact form -> WhatsApp (the visitor presses send there)
  document.getElementById("form").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var f = ev.target;
    openWhatsApp((lang === "rw" ? "Muraho, ndi " : lang === "fr" ? "Bonjour, je suis " : lang === "sw" ? "Habari, mimi ni " : "Hello, I am ") + f.name.value.trim() + ".\n" + f.msg.value.trim());
  });

  // sections slide up when they come on screen (sectionFade of the old index pages)
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (list) {
      list.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("seen"); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    document.querySelectorAll("section:not(#home) h2, .card, .svc, .gallery figure, .stat, .video, .manager").forEach(function (el, i) {
      el.classList.add("reveal");
      el.style.transitionDelay = (i % 3) * 0.12 + "s";
      io.observe(el);
    });
  }

  // ---------- photo preview ----------
  var WORDS = {
    rw: { close: "Funga", prev: "Ifoto ibanza", next: "Ifoto ikurikira", of: "kuri" },
    en: { close: "Close", prev: "Previous photo", next: "Next photo", of: "of" },
    fr: { close: "Fermer", prev: "Photo précédente", next: "Photo suivante", of: "sur" },
    sw: { close: "Funga", prev: "Picha iliyotangulia", next: "Picha inayofuata", of: "kati ya" }
  };
  var items = [];
  document.querySelectorAll(".proj-img, .product img, .show-item img, .gallery img, .manager img, .camp-poster img").forEach(function (el) {
    var src = el.dataset.full || el.getAttribute("src");
    if (!src) return;
    var box = el.closest(".card, figure");
    var capEl = box && (box.querySelector("h3, figcaption span, figcaption b") || box.querySelector("figcaption"));
    items.push({ el: el, src: src, cap: capEl });
    el.classList.add("zoomable");
    el.setAttribute("tabindex", "0");
    el.setAttribute("role", "button");
  });

  var lb = document.createElement("div");
  lb.className = "lb";
  lb.setAttribute("role", "dialog");
  lb.setAttribute("aria-modal", "true");
  lb.innerHTML = '<button class="lb-close">\u2715</button><button class="lb-prev">\u2039</button>' +
    '<img alt=""><p></p><button class="lb-next">\u203A</button>';
  document.body.appendChild(lb);
  var lbImg = lb.querySelector("img"), lbCap = lb.querySelector("p"), at = 0, lastFocus = null;

  function show(i) {
    at = (i + items.length) % items.length;
    var it = items[at], w = WORDS[lang];
    lbImg.src = it.el.dataset.full || it.el.getAttribute("src") || it.src;   // the photo the card shows now
    lbImg.style.animation = "none"; void lbImg.offsetWidth; lbImg.style.animation = "";
    var cap = it.cap ? it.cap.textContent : "";
    lbImg.alt = cap;
    lbCap.textContent = cap;
    var n = document.createElement("small");
    n.textContent = (at + 1) + " " + w.of + " " + items.length;
    lbCap.appendChild(n);
    lb.querySelector(".lb-close").setAttribute("aria-label", w.close);
    lb.querySelector(".lb-prev").setAttribute("aria-label", w.prev);
    lb.querySelector(".lb-next").setAttribute("aria-label", w.next);
  }
  function openLb(i) { lastFocus = document.activeElement; show(i); lb.classList.add("open"); document.body.classList.add("lb-on"); lb.querySelector(".lb-close").focus(); }
  function closeLb() { lb.classList.remove("open"); document.body.classList.remove("lb-on"); if (lastFocus) lastFocus.focus(); }

  items.forEach(function (it, i) {
    it.el.addEventListener("click", function () { openLb(i); });
    it.el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLb(i); } });
  });
  lb.querySelector(".lb-close").addEventListener("click", closeLb);
  lb.querySelector(".lb-prev").addEventListener("click", function () { show(at - 1); });
  lb.querySelector(".lb-next").addEventListener("click", function () { show(at + 1); });
  lb.addEventListener("click", function (e) { if (e.target === lb) closeLb(); });
  document.addEventListener("keydown", function (e) {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") closeLb();
    else if (e.key === "ArrowLeft") show(at - 1);
    else if (e.key === "ArrowRight") show(at + 1);
  });
  // swipe on phones
  var x0 = null;
  lb.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) show(dx < 0 ? at + 1 : at - 1);
  });

  // all our bags: each card pops in when it comes on screen
  var showIo = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); showIo.unobserve(e.target); } });
  }, { threshold: 0.15 }) : null;
  document.querySelectorAll(".show-item").forEach(function (f) { showIo ? showIo.observe(f) : f.classList.add("in"); });

  document.getElementById("year").textContent = new Date().getFullYear();
  setLang(lang);
})();
