// Hand Rwanda shop: choose bags, send the order (saved for the members + opened in WhatsApp).
(function () {
  var H = window.HR, el = H.el;

  // the bags, their photos and prices are in bags.js (the homepage uses the same list)
  var B = window.HR_BAGS, SIZES = B.SIZES, PRODUCTS = B.PRODUCTS;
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
