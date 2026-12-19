// Hand Rwanda members area: accounts (Supabase), profile, marketing kit, orders, stock book, members.
(function () {
  var H = window.HR, db = H.db, el = H.el, T = H.t;
  var me = null, people = {}, tab = "profile", recovering = false;
  var $ = function (s) { return document.querySelector(s); };
  document.getElementById("year").textContent = new Date().getFullYear();

  function view(name) {
    document.querySelectorAll("[data-view]").forEach(function (v) { v.hidden = v.dataset.view !== name; });
  }
  function say(box, text, ok) {
    box = typeof box === "string" ? $(box) : box;
    box.textContent = text; box.className = "msg " + (ok ? "ok" : "err"); box.hidden = !text;
  }
  function errText(e) {
    var m = (e && e.message) || String(e || "");
    if (/Invalid login credentials/i.test(m)) return T("Email cyangwa ijambobanga si byo.", "Wrong email or password.");
    if (/Email not confirmed/i.test(m)) return T("Banza wemeze email yawe: reba ubutumwa twakoherereje.", "Confirm your email first: look for the message we sent you.");
    if (/already registered|already been registered/i.test(m)) return T("Iyi email isanzwe ifite konti. Injira.", "This email already has an account. Log in.");
    if (/rate limit|too many/i.test(m)) return T("Mwagerageje kenshi. Mutegereze gato.", "Too many tries. Please wait a little.");
    if (/Failed to fetch|NetworkError/i.test(m)) return T("Nta internet. Ongera ugerageze.", "No internet. Please try again.");
    return T("Habaye ikibazo: ", "Something went wrong: ") + m;
  }
  function busy(form, on) { form.querySelectorAll("button, input, select").forEach(function (x) { x.disabled = on; }); }
  function here() { return /^https?:/.test(location.protocol) ? location.origin + location.pathname : undefined; }
  function waNumber(p) { var d = String(p || "").replace(/\D/g, ""); if (d.charAt(0) === "0") d = "250" + d.slice(1); return d; }

  if (!db) { view("setup"); return; }

  // ---------- log in / register / password ----------
  function authPane(name) {
    document.querySelectorAll("[data-pane]").forEach(function (f) { f.hidden = f.dataset.pane !== name; });
    document.querySelectorAll("[data-auth]").forEach(function (b) { b.classList.toggle("on", b.dataset.auth === name); });
    say("#auth-msg", "");
  }
  document.querySelectorAll("[data-auth]").forEach(function (b) {
    b.addEventListener("click", function () { authPane(b.dataset.auth); });
  });

  $("#login").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var f = ev.target; busy(f, true);
    db.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value }).then(function (r) {
      busy(f, false);
      if (r.error) say("#auth-msg", errText(r.error)); else f.reset();
    });
  });

  $("#register").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var f = ev.target;
    if (f.password.value !== f.password2.value) { say("#auth-msg", T("Amagambobanga yombi ntabwo ahura.", "The two passwords are not the same.")); return; }
    busy(f, true);
    db.auth.signUp({
      email: f.email.value.trim(), password: f.password.value,
      options: { emailRedirectTo: here(), data: { full_name: f.full_name.value.trim(), phone: f.phone.value.trim() } }
    }).then(function (r) {
      busy(f, false);
      if (r.error) { say("#auth-msg", errText(r.error)); return; }
      f.reset();
      if (!r.data.session) say("#auth-msg", T(
        "Konti yafunguwe! Reba email yawe ukande ku murongo wo kuyemeza. Hanyuma umuyobozi azayemeza.",
        "Account created! Open your email and press the link to confirm it. Then the manager will approve it."), true);
    });
  });

  $("#forgot").addEventListener("click", function () {
    var email = $("#login").email.value.trim();
    if (!email) { say("#auth-msg", T("Banza wandike email yawe hejuru.", "First write your email above.")); return; }
    db.auth.resetPasswordForEmail(email, { redirectTo: here() }).then(function (r) {
      say("#auth-msg", r.error ? errText(r.error) : T(
        "Twakoherereje email irimo umurongo wo guhindura ijambobanga.",
        "We sent you an email with a link to change your password."), !r.error);
    });
  });

  $("#newpass").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var f = ev.target; busy(f, true);
    db.auth.updateUser({ password: f.password.value }).then(function (r) {
      busy(f, false);
      if (r.error) { say("#auth-msg", errText(r.error)); return; }
      recovering = false; f.reset();
      db.auth.getSession().then(function (s) { route(s.data.session); });
    });
  });

  document.querySelectorAll(".logout").forEach(function (b) {
    b.addEventListener("click", function () { db.auth.signOut(); });
  });

  // ---------- who is logged in ----------
  function route(session) {
    if (recovering) { view("auth"); authPane("newpass"); return; }
    if (!session) { me = null; view("auth"); return; }
    db.from("profiles").select("*").eq("id", session.user.id).maybeSingle().then(function (r) {
      if (r.error || !r.data) { view("auth"); say("#auth-msg", r.error ? errText(r.error) : T("Umwirondoro ntubonetse.", "Profile not found.")); return; }
      me = r.data;
      if (!me.approved) { view("waiting"); return; }
      view("app");
      $("#me-name").textContent = me.full_name || me.email;
      $("#me-role").textContent = me.role === "manager" ? T("Umuyobozi", "Manager") : T("Umunyamuryango", "Member");
      showTab(tab);
    });
  }
  db.auth.onAuthStateChange(function (event, session) {
    if (event === "PASSWORD_RECOVERY") recovering = true;
    setTimeout(function () { route(session); }, 0);   // never call Supabase inside this callback
  });

  // ---------- tabs ----------
  function showTab(name) {
    tab = name;
    document.querySelectorAll("[data-tab]").forEach(function (b) { b.classList.toggle("on", b.dataset.tab === name); });
    document.querySelectorAll("[data-pane-tab]").forEach(function (p) { p.hidden = p.dataset.paneTab !== name; });
    ({ profile: renderProfile, marketing: renderMarketing, orders: loadOrders, stock: loadStock, people: loadPeople })[name]();
  }
  document.querySelectorAll("[data-tab]").forEach(function (b) {
    b.addEventListener("click", function () { showTab(b.dataset.tab); });
  });
  document.addEventListener("hr-lang", function () {
    if (me && me.approved) { $("#me-role").textContent = me.role === "manager" ? T("Umuyobozi", "Manager") : T("Umunyamuryango", "Member"); showTab(tab); }
  });

  // ---------- PROFILE ----------
  function renderProfile() {
    var f = $("#profile");
    f.full_name.value = me.full_name || ""; f.phone.value = me.phone || ""; f.job.value = me.job || ""; f.email.value = me.email || "";
  }
  $("#profile").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var f = ev.target, change = { full_name: f.full_name.value.trim(), phone: f.phone.value.trim(), job: f.job.value.trim() };
    busy(f, true);
    db.from("profiles").update(change).eq("id", me.id).then(function (r) {
      busy(f, false); f.email.disabled = true;
      if (r.error) { say("#profile-msg", errText(r.error)); return; }
      Object.assign(me, change); $("#me-name").textContent = me.full_name;
      say("#profile-msg", T("Byabitswe.", "Saved."), true);
    });
  });

  // ---------- MARKETING ----------
  function copy(text, btn) {
    function ok() { var old = btn.textContent; btn.textContent = T("Byakoporowe ✓", "Copied ✓"); setTimeout(function () { btn.textContent = old; }, 1500); }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(ok);
    else { var t = el("textarea", { text: text }); document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); ok(); }
  }
  function renderMarketing() {
    var shop = new URL("shop.html", location.href).href;
    var vids = [
      ["https://youtu.be/xA1Fn0NKSyA", T("Uko imifuka yacu ikorwa", "How our bags are made")],
      ["https://youtu.be/LxMl_nxFA3g", T("Filime mbarankuru ya Hand Rwanda Ecobag", "Hand Rwanda Ecobag documentary")],
      ["https://youtu.be/hyadtHXWSvI", T("Imyanda ihinduka amafaranga", "Waste to money")],
      ["https://www.youtube.com/@handrwanda", T("Umuyoboro wacu wa YouTube", "Our YouTube channel")]
    ];
    var ul = $("#videos-list"); ul.textContent = "";
    vids.forEach(function (v) {
      var b = el("button", { type: "button", class: "btn small", text: T("Koporora", "Copy") });
      b.addEventListener("click", function () { copy(v[0], b); });
      ul.appendChild(el("li", null, [el("a", { href: v[0], target: "_blank", rel: "noopener", text: v[1] }), b]));
    });

    var texts = [
      [T("Bio ngufi (Instagram, TikTok, X)", "Short bio (Instagram, TikTok, X)"),
        "♻️ Imifuka ikoze n'intoki mu Rwanda 🇷🇼\nHandmade eco-bags from recycled cartons\nNo waste is Wasted 🌿\n▶️ youtube.com/@handrwanda"],
      [T("Bio ndende (Facebook, YouTube)", "Long bio (Facebook, YouTube)"),
        "Hand Rwanda Ecobag Cooperative ikora imifuka n'ibikapu bikoze n'intoki, bikozwe mu dukarito tw'amata n'ibindi bisigazwa, kugira ngo turengere ibidukikije kandi duhe akazi urubyiruko.\nHand Rwanda Ecobag Cooperative makes handmade bags from recycled milk cartons and other waste in Rwanda – protecting the environment and creating jobs. No waste is Wasted."],
      [T("Ubutumwa bwa WhatsApp (Ikinyarwanda)", "WhatsApp message (Kinyarwanda)"),
        "♻️ Hand Rwanda Ecobag\nIbikapu bikozwe n'intoki mu dupaki tw'amata twakoreshejwe: bikomeye, byiza, bikoreshwa kenshi.\n📞 Tumiza: 0791 209 808 (WhatsApp)\n🛍️ Iduka: " + shop + "\nNta myanda ipfa ubusa! 🌿"],
      [T("Ubutumwa bwa WhatsApp (Icyongereza)", "WhatsApp message (English)"),
        "♻️ Hand Rwanda Ecobag\nHandmade bags woven from used milk cartons: strong, beautiful and reusable.\n📞 Order: +250 791 209 808 (WhatsApp)\n🛍️ Shop: " + shop + "\nNo waste is wasted! 🌿"],
      ["Hashtags", "#HandRwanda #Ecobag #MadeInRwanda #NoPlastic #Recycling #VisitRwanda #Kigali"]
    ];
    var box = $("#texts"); box.textContent = "";
    texts.forEach(function (t) {
      var b = el("button", { type: "button", class: "btn small sky", text: T("Koporora", "Copy") });
      b.addEventListener("click", function () { copy(t[1], b); });
      box.appendChild(el("div", { class: "card text-card" }, [el("div", { class: "bar" }, [el("b", { text: t[0] }), b]), el("pre", { text: t[1] })]));
    });
  }

  // ---------- ORDERS ----------
  var STATUS = {
    "new": ["Gishya", "New"], called: ["Yahamagawe", "Called"], done: ["Byarangiye", "Done"], cancelled: ["Byahagaritswe", "Cancelled"]
  };
  var filter = $("#order-filter");
  filter.addEventListener("change", loadOrders);
  function loadOrders() {
    var keep = filter.value || "open";
    filter.textContent = "";
    [["open", T("Ibitararangira", "Not finished")], ["all", T("Byose", "All")]].concat(
      Object.keys(STATUS).map(function (k) { return [k, T(STATUS[k][0], STATUS[k][1])]; })
    ).forEach(function (o) { filter.appendChild(el("option", { value: o[0], text: o[1], selected: o[0] === keep })); });

    var list = $("#orders-list"); list.textContent = T("Biraza…", "Loading…");
    var q = db.from("orders").select("*").order("created_at", { ascending: false }).limit(300);
    if (keep === "open") q = q.in("status", ["new", "called"]); else if (keep !== "all") q = q.eq("status", keep);
    q.then(function (r) {
      list.textContent = "";
      if (r.error) { list.textContent = errText(r.error); return; }
      if (!r.data.length) { list.appendChild(el("p", { class: "muted", text: T("Nta byatumijwe.", "No orders.") })); return; }
      r.data.forEach(function (o) {
        var sel = el("select", { "aria-label": T("Uko bihagaze", "Status") });
        Object.keys(STATUS).forEach(function (k) { sel.appendChild(el("option", { value: k, text: T(STATUS[k][0], STATUS[k][1]), selected: k === o.status })); });
        sel.addEventListener("change", function () {
          db.from("orders").update({ status: sel.value, handled_by: me.id }).eq("id", o.id).then(function (u) {
            if (u.error) alert(errText(u.error)); else loadOrders();
          });
        });
        var items = Array.isArray(o.items) ? o.items : [];
        list.appendChild(el("article", { class: "card row-card st-" + o.status }, [
          el("div", { class: "bar" }, [el("b", { text: o.customer_name }), el("span", { class: "muted", text: H.date(o.created_at) })]),
          el("ul", { class: "items" }, items.map(function (i) {
            var n = String(i.name || "").split(" / ");
            var cost = typeof i.price === "number" ? " – " + (i.price * (i.qty | 0)).toLocaleString("en-US") + " RWF" : "";
            return el("li", { text: (i.qty | 0) + " × " + (H.lang === "rw" ? n[0] : (n[1] || n[0])) + cost });
          })),
          o.place ? el("p", { text: "📍 " + o.place }) : null,
          o.note ? el("p", { class: "note", text: o.note }) : null,
          el("div", { class: "bar" }, [
            el("span", null, [
              el("a", { href: "tel:" + o.phone, text: "📞 " + o.phone }), " · ",
              el("a", { href: "https://wa.me/" + waNumber(o.phone), target: "_blank", rel: "noopener", text: "WhatsApp" })
            ]),
            sel
          ])
        ]));
      });
    });
  }

  // ---------- STOCK ----------
  var KINDS = { collected: ["Udupaki twakusanyijwe", "Cartons collected"], made: ["Ibikapu byakozwe", "Bags made"], sold: ["Ibikapu byagurishijwe", "Bags sold"] };
  var ITEMS = {
    cartons: ["Udupaki tw’amata", "Milk cartons"], grocery: ["Igikapu cyo guhahiramo", "Grocery bag"],
    silver: ["Igikapu cya feza", "Silver bag"], kitenge: ["Igikapu cy’igitenge", "Kitenge bag"], other: ["Ikindi", "Other"]
  };
  function itemName(k) { return ITEMS[k] ? T(ITEMS[k][0], ITEMS[k][1]) : k; }
  var sf = $("#stock-form");
  function fillItems() {
    var kind = sf.kind.value, keep = sf.item.value;
    sf.item.textContent = "";
    (kind === "collected" ? ["cartons"] : ["grocery", "silver", "kitenge", "other"]).forEach(function (k) {
      sf.item.appendChild(el("option", { value: k, text: itemName(k), selected: k === keep }));
    });
    sf.querySelector(".amount").hidden = kind !== "sold";
  }
  sf.kind.addEventListener("change", fillItems);
  sf.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var line = { day: sf.day.value, kind: sf.kind.value, item: sf.item.value, qty: parseInt(sf.qty.value, 10),
      amount: sf.kind.value === "sold" && sf.amount.value !== "" ? parseInt(sf.amount.value, 10) : null, note: sf.note.value.trim() };
    busy(sf, true);
    db.from("stock").insert(line).then(function (r) {
      busy(sf, false);
      if (r.error) { say("#stock-msg", errText(r.error)); return; }
      say("#stock-msg", T("Byanditswe.", "Recorded."), true);
      sf.qty.value = ""; sf.amount.value = ""; sf.note.value = "";
      loadStock();
    });
  });

  function loadPeopleMap() {
    return db.from("profiles").select("id, full_name, email, phone, job, role, approved, created_at").order("created_at").then(function (r) {
      people = {}; (r.data || []).forEach(function (p) { people[p.id] = p; }); return r;
    });
  }

  function loadStock() {
    var keepKind = sf.kind.value || "collected";
    sf.kind.textContent = "";
    Object.keys(KINDS).forEach(function (k) { sf.kind.appendChild(el("option", { value: k, text: T(KINDS[k][0], KINDS[k][1]), selected: k === keepKind })); });
    if (!sf.day.value) sf.day.value = new Date().toISOString().slice(0, 10);
    fillItems();

    var list = $("#stock-list"); list.textContent = T("Biraza…", "Loading…");
    Promise.all([loadPeopleMap(), db.from("stock").select("*").order("day", { ascending: false }).order("created_at", { ascending: false }).limit(1000)]).then(function (res) {
      var r = res[1]; list.textContent = "";
      if (r.error) { list.textContent = errText(r.error); return; }
      var sum = { collected: 0, made: 0, sold: 0, money: 0 };
      r.data.forEach(function (s) { sum[s.kind] += s.qty; if (s.kind === "sold") sum.money += s.amount || 0; });
      var tot = $("#stock-totals"); tot.textContent = "";
      [[sum.collected, T("Udupaki twakusanyijwe", "Cartons collected")],
       [sum.made, T("Ibikapu byakozwe", "Bags made")],
       [sum.sold, T("Ibikapu byagurishijwe", "Bags sold"), sum.money.toLocaleString() + " RWF"],
       [sum.made - sum.sold, T("Ibikapu biri mu bubiko", "Bags in stock")]
      ].forEach(function (t) { tot.appendChild(el("div", { class: "stat mini" }, [el("b", { text: String(t[0]) }), el("span", { text: t[1] }), t[2] ? el("small", { text: t[2] }) : null])); });

      if (!r.data.length) { list.appendChild(el("p", { class: "muted", text: T("Nta kirandikwa.", "Nothing recorded yet.") })); return; }
      var table = el("table", { class: "table" }, [el("thead", null, [el("tr", null, [
        T("Itariki", "Date"), T("Icyakozwe", "What"), T("Ikintu", "Item"), T("Umubare", "Qty"), "RWF", T("Icyitonderwa", "Note"), T("Uwanditse", "By"), ""
      ].map(function (h) { return el("th", { text: h }); }))])]);
      var body = el("tbody");
      r.data.forEach(function (s) {
        var mine = s.created_by === me.id || me.role === "manager", del = null;
        if (mine) {
          del = el("button", { type: "button", class: "link danger", text: T("Siba", "Delete") });
          del.addEventListener("click", function () {
            if (!confirm(T("Gusiba uyu murongo?", "Delete this line?"))) return;
            db.from("stock").delete().eq("id", s.id).then(function (d) { if (d.error) alert(errText(d.error)); else loadStock(); });
          });
        }
        var who = people[s.created_by];
        body.appendChild(el("tr", null, [
          el("td", { text: s.day }), el("td", { text: T(KINDS[s.kind][0], KINDS[s.kind][1]) }), el("td", { text: itemName(s.item) }),
          el("td", { text: String(s.qty) }), el("td", { text: s.amount != null ? s.amount.toLocaleString() : "" }),
          el("td", { text: s.note || "" }), el("td", { text: who ? (who.full_name || who.email) : "" }), el("td", null, [del])
        ]));
      });
      table.appendChild(body);
      list.appendChild(el("div", { class: "table-wrap" }, [table]));
    });
  }

  // ---------- MEMBERS ----------
  function loadPeople() {
    var list = $("#people-list"); list.textContent = T("Biraza…", "Loading…");
    loadPeopleMap().then(function (r) {
      list.textContent = "";
      if (r.error) { list.textContent = errText(r.error); return; }
      var all = r.data.slice().sort(function (a, b) { return (a.approved === b.approved) ? 0 : a.approved ? 1 : -1; });
      all.forEach(function (p) {
        var actions = null;
        if (me.role === "manager" && p.id !== me.id) {
          actions = el("button", { type: "button", class: "btn small " + (p.approved ? "ghost-dark" : "sky"),
            text: p.approved ? T("Hagarika", "Remove access") : T("Emeza", "Approve") });
          actions.addEventListener("click", function () {
            if (p.approved && !confirm(T("Guhagarika uburenganzira bwa ", "Remove the access of ") + (p.full_name || p.email) + "?")) return;
            db.from("profiles").update({ approved: !p.approved }).eq("id", p.id).then(function (u) {
              if (u.error) alert(errText(u.error)); else loadPeople();
            });
          });
        }
        var badge = !p.approved ? el("span", { class: "badge wait", text: T("Itegereje kwemezwa", "Waiting for approval") })
          : el("span", { class: "badge", text: p.role === "manager" ? T("Umuyobozi", "Manager") : T("Umunyamuryango", "Member") });
        list.appendChild(el("article", { class: "card row-card person" }, [
          el("div", { class: "avatar", text: (p.full_name || p.email || "?").trim().charAt(0).toUpperCase() }),
          el("div", { class: "grow" }, [
            el("div", null, [el("b", { text: p.full_name || "—" }), " ", badge]),
            p.job ? el("div", { class: "muted", text: p.job }) : null,
            el("div", { class: "muted small" }, [
              p.phone ? el("a", { href: "tel:" + p.phone, text: p.phone }) : null, p.phone ? " · " : null, p.email || ""
            ])
          ]),
          actions
        ]));
      });
    });
  }
})();
