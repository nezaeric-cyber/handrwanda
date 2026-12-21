// Hand Rwanda shop: choose bags, send the order (saved for the members + opened in WhatsApp).
(function () {
  var H = window.HR, el = H.el;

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
  var FILTERS = [{ id: "all", rw: "Byose", en: "All" }, { id: "silver", rw: "Bya feza · 1,000+", en: "Silver · 1,000+" }, { id: "woven", rw: "Biboshye n’igitenge · 5,000+", en: "Woven & kitenge · 5,000+" }];
  var filter = "all";
  var cart = {};
  try { cart = JSON.parse(localStorage.getItem("hr-cart") || "{}") || {}; } catch (e) { cart = {}; }

  var view = {};     // bag id -> photo index shown on its card
  var chosen = {};   // bag id -> size index shown on its card
  function money(n) { return n.toLocaleString("en-US") + " RWF"; }
  function find(id) { return PRODUCTS.filter(function (x) { return x.id === id; })[0]; }
  function parts(key) { var k = key.split(":"); return { p: find(k[0]), s: +k[1] }; }
  Object.keys(cart).forEach(function (k) { var x = parts(k); if (!x.p || !(x.s >= 0 && x.s < 3)) delete cart[k]; });

  function save() { try { localStorage.setItem("hr-cart", JSON.stringify(cart)); } catch (e) {} }
  function name(p) { return H.lang === "rw" ? p.rw : p.en; }

  function setQty(key, n) {
    n = Math.max(0, Math.min(99, n | 0));
    if (n) cart[key] = n; else delete cart[key];
    save(); render();
  }


  var loaded = {};   // photos already shown once: no lazy loading for them after a re-render
  function photo(src, alt) {
    var img = el("img", { src: src, alt: alt, width: "600", height: "600", loading: loaded[src] ? null : "lazy" });
    img.addEventListener("load", function () { loaded[src] = true; });
    return img;
  }
  function pics(p) {
    var list = p.photos || [p.photo], i = (view[p.id] || 0) % list.length;
    var img = photo(list[i], name(p));
    if (list.length < 2) return img;
    var count = el("span", { class: "pic-count", text: (i + 1) + " / " + list.length });
    // arrows change only this card's photo (no re-render of the whole shop, so the photo never goes blank)
    function go(d) {
      i = (i + d + list.length) % list.length; view[p.id] = i;
      img.removeAttribute("loading"); img.src = list[i];
      count.textContent = (i + 1) + " / " + list.length;
    }
    // fetch the card's other photos in advance so they appear at once
    img.addEventListener("load", function () {
      list.forEach(function (src) { if (!loaded[src]) { var pre = new Image(); pre.onload = function () { loaded[src] = true; }; pre.src = src; } });
    }, { once: true });
    return el("div", { class: "pics" }, [img,
      el("button", { type: "button", class: "pic-prev", "aria-label": H.t("Ifoto ibanza", "Previous photo"), text: "‹", onclick: function () { go(-1); } }),
      el("button", { type: "button", class: "pic-next", "aria-label": H.t("Ifoto ikurikira", "Next photo"), text: "›", onclick: function () { go(1); } }),
      count
    ]);
  }
  function render() {
    var grid = document.getElementById("products");
    grid.textContent = "";
    var bar = document.getElementById("shop-filter");
    if (bar) {
      bar.textContent = "";
      FILTERS.forEach(function (f) {
        var n = PRODUCTS.filter(function (p) { return f.id === "all" || p.group === f.id; }).length;
        bar.appendChild(el("button", { type: "button", "aria-pressed": String(filter === f.id), onclick: function () { filter = f.id; render(); } },
          [el("span", { text: (H.lang === "rw" ? f.rw : f.en) + " (" + n + ")" })]));
      });
    }
    PRODUCTS.filter(function (p) { return filter === "all" || p.group === filter; }).forEach(function (p) {
      var si = chosen[p.id] || 0, key = p.id + ":" + si, q = cart[key] || 0;
      grid.appendChild(el("article", { class: "card product" }, [
        pics(p),
        el("h3", { text: name(p) }),
        el("p", { text: H.lang === "rw" ? p.rwText : p.enText }),
        el("div", { class: "size-pick", role: "group", "aria-label": H.t("Ingano", "Size") }, SIZES.map(function (z, i) {
          return el("button", { type: "button", "aria-pressed": String(i === si), onclick: function () { chosen[p.id] = i; render(); } }, [
            el("b", { text: H.lang === "rw" ? z.rw : z.en }), el("span", { text: money(p.prices[i]) })
          ]);
        })),
        el("div", { class: "row" }, [
          el("span", { class: "price", text: money(p.prices[si]) }),
          el("div", { class: "qty" }, [
            el("button", { type: "button", "aria-label": H.t("Gabanya", "Less"), text: "−", onclick: function () { setQty(key, q - 1); } }),
            el("output", { text: String(q) }),
            el("button", { type: "button", "aria-label": H.t("Ongeraho", "More"), text: "+", onclick: function () { setQty(key, q + 1); } })
          ])
        ])
      ]));
    });

    var list = document.getElementById("cart-list"), total = 0;
    list.textContent = "";
    Object.keys(cart).forEach(function (key) {
      var x = parts(key), sum = x.p.prices[x.s] * cart[key];
      total += sum;
      list.appendChild(el("li", null, [
        el("span", null, [
          el("span", { text: cart[key] + " × " + name(x.p) }),
          el("small", { text: (H.lang === "rw" ? SIZES[x.s].rw : SIZES[x.s].en) + " · " + money(sum) })
        ]),
        el("button", { type: "button", class: "link", text: H.t("Kuramo", "Remove"), onclick: function () { setQty(key, 0); } })
      ]));
    });
    var tot = document.getElementById("cart-total");
    tot.textContent = "";
    tot.appendChild(el("span", { text: H.t("Igiteranyo", "Total") }));
    tot.appendChild(el("span", { text: money(total) }));
    tot.hidden = !total;
    var has = Object.keys(cart).length > 0;
    document.getElementById("cart-empty").hidden = has;
    document.getElementById("order").hidden = !has;
  }

  document.getElementById("order").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var f = ev.target, btn = f.querySelector("button[type=submit]");
    var total = 0;
    var items = Object.keys(cart).map(function (key) {
      var x = parts(key), z = SIZES[x.s], price = x.p.prices[x.s];
      total += price * cart[key];
      return { id: x.p.id, size: z.en, price: price, qty: cart[key],
               name: x.p.rw + " (" + z.rw + ") / " + x.p.en + " (" + z.en + ")" };
    });
    var order = {
      customer_name: f.name.value.trim().slice(0, 100),
      phone: f.phone.value.replace(/[^\d+ ]/g, "").trim().slice(0, 20),
      place: f.place.value.trim().slice(0, 200),
      note: f.note.value.trim().slice(0, 1000),
      items: items
    };
    var msg = document.getElementById("order-msg");
    if (order.phone.replace(/\D/g, "").length < 9) {
      msg.textContent = H.t("Andika nimero ya telefone yuzuye.", "Please write a full phone number.");
      msg.className = "msg err"; msg.hidden = false; return;
    }

    var text = H.t("Muraho Hand Rwanda! Ndatumiza:", "Hello Hand Rwanda! My order:") + "\n" +
      items.map(function (i) { return "• " + i.qty + " × " + (H.lang === "rw" ? i.name.split(" / ")[0] : i.name.split(" / ")[1]) + " – " + money(i.price * i.qty); }).join("\n") +
      "\n" + H.t("Igiteranyo", "Total") + ": " + money(total) +
      "\n" + H.t("Izina", "Name") + ": " + order.customer_name +
      "\n" + H.t("Telefone", "Phone") + ": " + order.phone +
      (order.place ? "\n" + H.t("Aho ndi", "Place") + ": " + order.place : "") +
      (order.note ? "\n" + order.note : "");

    function done(saved) {
      msg.textContent = saved
        ? H.t("Murakoze! Itumiza ryanyu ryakiriwe. Tuzabahamagara vuba.", "Thank you! Your order was received. We will call you soon.")
        : H.t("Ohereza ubutumwa bwafunguwe muri WhatsApp kugira ngo itumiza ritugereho.", "Send the message that opened in WhatsApp so your order reaches us.");
      msg.className = "msg ok"; msg.hidden = false;
      cart = {}; save(); f.reset(); render(); btn.disabled = false;
    }

    btn.disabled = true;
    H.whatsapp(text);
    if (!H.db) { done(false); return; }
    H.db.from("orders").insert(order).then(function (r) { done(!r.error); }, function () { done(false); });
  });

  document.getElementById("year").textContent = new Date().getFullYear();
  document.addEventListener("hr-lang", render);
  render();
})();
