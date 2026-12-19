// Hand Rwanda shop: choose bags, send the order (saved for the members + opened in WhatsApp).
(function () {
  var H = window.HR, el = H.el;

  // price: null = "Ask the price" (prices are not decided yet)
  var PRODUCTS = [
    { id: "grocery", photo: "photos/collection/bag-07.jpg", price: null,
      rw: "Igikapu cyo guhahiramo", en: "Grocery bag",
      rwText: "Kiboshye mu dupaki tw’amata twakoreshejwe.", enText: "Woven from used milk cartons." },
    { id: "silver", photo: "photos/collection/bag-03.jpg", price: null,
      rw: "Igikapu cya feza gifite igitenge", en: "Silver bag with kitenge edges",
      rwText: "Uruhande rwa feza inyuma, impande z’igitenge.", enText: "Silver side out, kitenge edges." },
    { id: "kitenge", photo: "photos/collection/bag-13.jpg", price: null,
      rw: "Igikapu gifite aho bafata h’igitenge", en: "Bag with kitenge handles",
      rwText: "Aho bafata n’inkombe bidozwe mu gitenge.", enText: "Handles and edges sewn from kitenge." }
  ];
  var cart = {};
  try { cart = JSON.parse(localStorage.getItem("hr-cart") || "{}") || {}; } catch (e) { cart = {}; }

  function save() { try { localStorage.setItem("hr-cart", JSON.stringify(cart)); } catch (e) {} }
  function name(p) { return H.lang === "rw" ? p.rw : p.en; }
  function priceText(p) { return p.price ? p.price.toLocaleString() + " RWF" : H.t("Baza igiciro", "Ask the price"); }

  function setQty(id, n) {
    n = Math.max(0, Math.min(99, n | 0));
    if (n) cart[id] = n; else delete cart[id];
    save(); render();
  }

  function render() {
    var grid = document.getElementById("products");
    grid.textContent = "";
    PRODUCTS.forEach(function (p) {
      var q = cart[p.id] || 0;
      grid.appendChild(el("article", { class: "card product" }, [
        el("img", { src: p.photo, alt: name(p) }),
        el("h3", { text: name(p) }),
        el("p", { text: H.lang === "rw" ? p.rwText : p.enText }),
        el("div", { class: "row" }, [
          el("span", { class: "price", text: priceText(p) }),
          el("div", { class: "qty" }, [
            el("button", { type: "button", "aria-label": H.t("Gabanya", "Less"), text: "−", onclick: function () { setQty(p.id, q - 1); } }),
            el("output", { text: String(q) }),
            el("button", { type: "button", "aria-label": H.t("Ongeraho", "More"), text: "+", onclick: function () { setQty(p.id, q + 1); } })
          ])
        ])
      ]));
    });

    var list = document.getElementById("cart-list"), ids = Object.keys(cart);
    list.textContent = "";
    ids.forEach(function (id) {
      var p = PRODUCTS.filter(function (x) { return x.id === id; })[0];
      if (!p) { delete cart[id]; return; }
      list.appendChild(el("li", null, [
        el("span", { text: cart[id] + " × " + name(p) }),
        el("button", { type: "button", class: "link", text: H.t("Kuramo", "Remove"), onclick: function () { setQty(id, 0); } })
      ]));
    });
    var has = Object.keys(cart).length > 0;
    document.getElementById("cart-empty").hidden = has;
    document.getElementById("order").hidden = !has;
  }

  document.getElementById("order").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var f = ev.target, btn = f.querySelector("button[type=submit]");
    var items = Object.keys(cart).map(function (id) {
      var p = PRODUCTS.filter(function (x) { return x.id === id; })[0];
      return { id: id, name: p.rw + " / " + p.en, qty: cart[id] };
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
      items.map(function (i) { return "• " + i.qty + " × " + (H.lang === "rw" ? i.name.split(" / ")[0] : i.name.split(" / ")[1]); }).join("\n") +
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
