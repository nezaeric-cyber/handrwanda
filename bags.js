// Hand Rwanda bags: one list for the shop (shop.js) and the homepage "All our bags" (index.html).
window.HR_BAGS = (function () {
  // 3 sizes for every bag: Gito / Hagati / Kinini (Small / Medium / Large), prices in RWF
  var SILVER = [1000, 1500, 2500], WOVEN = [5000, 10000, 15000];
  var SIZES = [{ rw: "Gito", en: "Small" }, { rw: "Hagati", en: "Medium" }, { rw: "Kinini", en: "Large" }];
  var CARTON = { rwText: "Gikozwe mu dupaki tw’amata twakoreshejwe, uruhande rwa feza inyuma.", enText: "Made from used milk cartons, silver side out." };
  var HAND = { rwText: "Kiboshywe n’intoki i Kigali.", enText: "Woven by hand in Kigali." };
  function bag(n, rw, en, prices, text) {
    var id = "b" + (n < 10 ? "0" : "") + n;
    return { id: id, photo: "photos/collection/bag-" + id.slice(1) + ".jpg", prices: prices, rw: rw, en: en, rwText: text.rwText, enText: text.enText };
  }
  var PRODUCTS = [
    bag(7, "Igikapu cyo guhahiramo kiboshye", "Woven grocery bag", WOVEN, HAND),
    bag(3, "Igikapu cya feza gifite igitenge cy’icyatsi n’umutuku", "Silver bag with green and red kitenge", SILVER, CARTON),
    bag(1, "Ibikapu bya feza bifite impande z’ubururu", "Silver bags with blue kitenge edges", SILVER, CARTON),
    bag(4, "Ibikapu bya feza bifite igitenge", "Silver bags with kitenge edges", SILVER, CARTON),
    bag(5, "Igikapu kinini cya feza", "Large silver tote", SILVER, CARTON),
    bag(6, "Agakapu gatukura kaboshywe n’intoki", "Red hand-woven handbag", WOVEN, HAND),
    bag(8, "Agakapu ko ku rutugu kaboshywe mu gitenge", "Woven kitenge shoulder bag", WOVEN, HAND),
    bag(9, "Igikapu cy’igitenge n’agasakoshi kacyo", "Kitenge tote with a matching pouch", WOVEN, { rwText: "Kidozwe mu gitenge, gifite agasakoshi gasa na cyo.", enText: "Sewn from kitenge, with a matching pouch." }),
    bag(11, "Igikapu kiboshye gifite imikondo y’umugozi", "Woven bag with rope handles", WOVEN, HAND),
    bag(12, "Agakapu k’intoki k’impapuro z’ibinyamakuru", "Woven newspaper clutch", WOVEN, { rwText: "Kiboshywe n’intoki mu mpapuro z’ibinyamakuru.", enText: "Hand-woven from newspaper and magazine paper." })
  ];

  // Real photos (white background): "code:kind". sk = silver carton bag, mc = milk-carton print bag (silver prices);
  // wc = woven carton bag, wk = kitenge bag, wp = woven paper bag (woven prices).
  var KINDS = {
    sk: { rw: "Igikapu cya feza", en: "Silver carton bag", prices: SILVER, text: CARTON, group: "silver" },
    mc: { rw: "Igikapu cy’udupaki tw’amata", en: "Milk carton bag", prices: SILVER, text: { rwText: "Gikozwe mu dupaki tw’amata, amabara yatwo agaragara inyuma.", enText: "Made from milk cartons, with their printed side out." }, group: "silver" },
    wc: { rw: "Igikapu kiboshye mu dupaki", en: "Woven carton bag", prices: WOVEN, text: HAND, group: "woven" },
    wk: { rw: "Igikapu cy’igitenge", en: "Kitenge bag", prices: WOVEN, text: { rwText: "Gikozwe mu gitenge n’intoki i Kigali.", enText: "Made with kitenge by hand in Kigali." }, group: "woven" },
    wp: { rw: "Igikapu cy’impapuro kiboshye", en: "Woven paper bag", prices: WOVEN, text: { rwText: "Kiboshywe n’intoki mu mpapuro z’ibinyamakuru.", enText: "Hand-woven from newspaper and magazine paper." }, group: "woven" }
  };
  ["034:sk","037+041+036:sk","042:sk","045+047+050+051:sk","072+074:sk","077:sk","093:sk","100+076:sk","205+204:wk","206:wk","207:wp","208:wp","209:wp","210:wp","211:wp","218:mc","227:wc","240:wp","243:mc","008:wc","027:wc","030:wp","245:wc"].forEach(function (s) {
    // "037+041" = one bag shown in several photos (arrows on the card switch between them)
    var cs = s.split(":")[0].split("+"), c = cs[0], k = KINDS[s.split(":")[1]], no = "Nº " + c.toUpperCase();
    PRODUCTS.push({ id: "p" + c, photo: "photos/shop/" + c + ".jpg", prices: k.prices, group: k.group,
      photos: cs.map(function (x) { return "photos/shop/" + x + ".jpg"; }),
      rw: k.rw + " · " + no, en: k.en + " · " + no, rwText: k.text.rwText, enText: k.text.enText });
  });
  // extra photos for the first 13 bags: { bag id: [shop photo codes] }
  // (a name with "/" is a full path; b02 is now part of b03, b13 part of b04, b10 part of p218)
  var MORE = { b03: ["photos/collection/bag-02.jpg"], b04: ["photos/collection/bag-13.jpg"], b05: ["001"], p218: ["photos/collection/bag-10.jpg"] };
  PRODUCTS.forEach(function (p) {
    if (MORE[p.id]) p.photos = [p.photo].concat(MORE[p.id].map(function (x) { return x.indexOf("/") > -1 ? x : "photos/shop/" + x + ".jpg"; }));
  });
  PRODUCTS.forEach(function (p) { if (!p.group) p.group = p.prices === WOVEN ? "woven" : "silver"; });
  // Nº 037: its third photo (036) shows first
  PRODUCTS.forEach(function (p) {
    if (p.id === "p037") { p.photos = ["photos/shop/036.jpg", "photos/shop/037.jpg", "photos/shop/041.jpg"]; p.photo = p.photos[0]; }
  });
  return { PRODUCTS: PRODUCTS, SIZES: SIZES, SILVER: SILVER, WOVEN: WOVEN };
})();

// Homepage "All our bags": every bag of the shop, with all its photos (they take turns on the card).
(function () {
  var grid = document.querySelector("#collection .show-grid");
  if (!grid) return;
  var lang = "rw";
  try { lang = localStorage.getItem("hr-lang") || "rw"; } catch (e) {}
  function money(n) { return n.toLocaleString("en-US"); }
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var turns = [];
  grid.innerHTML = "";
  window.HR_BAGS.PRODUCTS.forEach(function (p, n) {
    var list = p.photos || [p.photo];
    var f = document.createElement("figure");
    f.className = "show-item"; f.style.setProperty("--i", n % 6);
    var img = document.createElement("img");
    img.src = list[0]; img.alt = p.en; img.loading = "lazy"; img.width = 600; img.height = 600;
    var cap = document.createElement("figcaption");
    cap.setAttribute("data-rw", p.rw); cap.setAttribute("data-en", p.en); cap.textContent = lang === "en" ? p.en : p.rw;
    var price = document.createElement("span");
    price.className = "show-price"; price.textContent = money(p.prices[0]) + " – " + money(p.prices[2]) + " RWF";
    f.appendChild(img); f.appendChild(cap); f.appendChild(price);
    if (list.length > 1) {
      var count = document.createElement("span");
      count.className = "show-count"; count.textContent = "1 / " + list.length;
      f.appendChild(count);
      var at = 0;
      turns.push(function () {
        if (!f.classList.contains("in") || document.hidden || document.body.classList.contains("lb-on")) return;
        at = (at + 1) % list.length;
        img.classList.add("fade");
        setTimeout(function () { img.src = list[at]; count.textContent = (at + 1) + " / " + list.length; }, 300);
      });
      img.addEventListener("load", function () { img.classList.remove("fade"); });
    }
    grid.appendChild(f);
  });
  if (!still && turns.length) setInterval(function () { turns.forEach(function (t) { t(); }); }, 3500);
})();
