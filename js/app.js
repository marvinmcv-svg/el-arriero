/* El Arriero · sitio: render, carrusel, carta, pedido, embudo de WhatsApp, horarios en vivo, ArrierIA (texto + voz). */
(function () {
  "use strict";
  const D = window.ARRIERO, H = window.ARRIERO_HOURS, CFG = window.ARRIERO_CONFIG || {};
  const CAT = D.catalog();
  const BR = D.branches;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => "Bs " + Number(n).toLocaleString("es-BO", { maximumFractionDigits: 2 });
  const icon = (id) => `<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const store = {
    get(k, d, s) { try { const v = (s ? sessionStorage : localStorage).getItem(k); return v ? JSON.parse(v) : d; } catch (_) { return d; } },
    set(k, v, s) { try { (s ? sessionStorage : localStorage).setItem(k, JSON.stringify(v)); } catch (_) {} },
  };
  const waLink = (num, text) => "https://wa.me/" + num + "?text=" + encodeURIComponent(text);
  const mapsLink = (b) => b && b.maps ? b.maps : b && b.plus ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(b.plus)
    : "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("El Arriero parrilla Santa Cruz de la Sierra");
  const svc = D.config.services;
  const ORDER_WA = D.config.ordersWhatsapp || BR[0].whatsapp, RES_WA = D.config.callCenter;
  const fmtPhone = (n) => { const d = String(n).replace(/\D/g, "").replace(/^591/, ""); return "+591 " + (d.length === 8 ? d.slice(0, 4) + " " + d.slice(4) : d.length === 7 ? d.slice(0, 1) + " " + d.slice(1, 4) + " " + d.slice(4) : d); };
  const unit = (it) => (it.orderPrice != null ? it.orderPrice : it.price);

  /* ---------------- toast ---------------- */
  let toastT;
  function toast(html) {
    const t = $("#toast"); t.innerHTML = "<span>" + html + "</span>"; t.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2600);
  }

  /* ---------------- status helpers ---------------- */
  function statusText(b, st) {
    st = st || H.status(b);
    if (st.state === "open") return "Abierto · hasta las " + st.until;
    if (st.state === "closing") return "Cierra pronto · " + st.until;
    if (st.state === "opens_later") return "Abre hoy a las " + st.opensAt;
    return st.opensAt ? "Cerrado · abre " + st.opensDay + " " + st.opensAt : "Cerrado";
  }
  const openCount = () => BR.filter((b) => H.status(b).open).length;

  /* ---------------- ticker ---------------- */
  function buildTicker() {
    const b = BR[0], st = H.status(b);
    const tira = CAT["asado-tira"];
    const items = [
      `SUMMUM 2026 · <b>Nº1 en Carnes y Parrillas</b> de Bolivia`,
      st.open ? `Hoy abiertos hasta las <b>${esc(st.until)}</b>` : `${esc(statusText(b, st))}`,
      `Todos los días: <b>${esc(tira.name)}</b> · ${money(tira.price)}`,
      `1er lugar <b>Mejor Servicio</b> · SUMMUM 2026`,
      `Reservas <b>${fmtPhone(RES_WA)}</b> · Delivery y para llevar <b>${fmtPhone(ORDER_WA)}</b>`,
      `Parrilla desde <b>1989</b>`,
    ].map((t) => `<span class="ticker__item">${icon("flame")}<span>${t}</span></span>`).join("");
    $("#ticker").innerHTML = items + items.replace(/<span class="ticker__item">/g, '<span class="ticker__item" aria-hidden="true">');
  }

  /* ---------------- header ---------------- */
  const hdr = $("#hdr");
  function onScroll() {
    const tick = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--tick"), 10) || 48;
    hdr.classList.toggle("solid", scrollY > tick);
    document.body.classList.toggle("scrolled", scrollY > tick);
    updateMbar();
  }
  addEventListener("scroll", onScroll, { passive: true });
  function setLive() {
    const b = BR[0], st = H.status(b);
    $("#livedot").className = "dot" + (st.open ? (st.state === "closing" ? " dot--warn" : "") : " dot--off");
    $("#livetxt").textContent = st.open ? (BR.length > 1 ? openCount() + " de " + BR.length + " abiertas" : "Abierto ahora") : "Cerrado ahora";
  }
  const mnav = $("#mnav");
  function setMnav(open) {
    if (open) { mnav.hidden = false; requestAnimationFrame(() => mnav.classList.add("open")); }
    else { mnav.classList.remove("open"); setTimeout(() => { if (!mnav.classList.contains("open")) mnav.hidden = true; }, 450); }
    $("#burger").setAttribute("aria-expanded", String(open));
    if (open) $("#mnavclose").focus();
  }
  $("#burger").addEventListener("click", () => setMnav(true));
  $("#mnavclose").addEventListener("click", () => setMnav(false));
  mnav.addEventListener("click", (e) => { if (e.target.closest("a,button[data-open-chat]")) setMnav(false); });

  /* ---------------- hero carousel ---------------- */
  const hero = $(".hero"), slides = $$(".slide", hero), dots = $("#dots");
  let cur = 0, timer = null, paused = false, heroVisible = true;
  slides.forEach((s, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-label", s.getAttribute("aria-label"));
    b.setAttribute("aria-selected", i === 0 ? "true" : "false"); b.tabIndex = i === 0 ? 0 : -1;
    b.addEventListener("click", () => { go(i); restart(); });
    dots.appendChild(b);
  });
  function go(i) {
    cur = (i + slides.length) % slides.length;
    slides.forEach((s, j) => {
      const on = j === cur;
      s.classList.toggle("is-active", on);
      if (on) s.removeAttribute("inert"); else s.setAttribute("inert", "");
      s.querySelectorAll("video").forEach((v) => {
        if (on && heroVisible && !reduced) { if (v.ended) v.currentTime = 0; v.preload = "auto"; v.play().catch(() => {}); }
        else { v.pause(); if (!on) v.currentTime = 0; }
      });
    });
    $$("button", dots).forEach((b, j) => { b.setAttribute("aria-selected", String(j === cur)); b.tabIndex = j === cur ? 0 : -1; });
    const hc = $("#herocount"); if (hc) hc.textContent = String(cur + 1).padStart(2, "0") + " / " + String(slides.length).padStart(2, "0");
    const light = slides[cur].dataset.tone === "light";
    hero.classList.toggle("on-light", light);
    hdr.classList.toggle("on-light", light);
  }
  function restart() { clearInterval(timer); if (!reduced) timer = setInterval(() => { if (!paused && !document.hidden) go(cur + 1); }, 6500); }
  hero.addEventListener("mouseenter", () => (paused = true));
  hero.addEventListener("mouseleave", () => (paused = false));
  hero.addEventListener("focusin", () => (paused = true));
  hero.addEventListener("focusout", () => (paused = false));
  dots.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") { go(cur + (e.key === "ArrowRight" ? 1 : -1)); $$("button", dots)[cur].focus(); restart(); }
  });
  let sx = null;
  hero.addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), { passive: true });
  hero.addEventListener("touchend", (e) => {
    if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 50) { go(cur + (dx < 0 ? 1 : -1)); restart(); }
  });
  new IntersectionObserver((en) => { heroVisible = en[0].isIntersecting; go(cur); }, { threshold: .2 }).observe(hero);
  go(0); restart();
  try { if (sessionStorage.getItem("qrHidden")) $("#qrcard").hidden = true; } catch (_) {}
  $("#qrclose").addEventListener("click", () => { $("#qrcard").hidden = true; try { sessionStorage.setItem("qrHidden", "1"); } catch (_) {} });

  /* ---------------- order box ---------------- */
  let obIntent = "reserva";
  function fillBranchSelect(sel, withCall) {
    sel.innerHTML = BR.map((b) => `<option value="${esc(b.id)}">${esc(b.short || b.name)} · ${esc(statusText(b))}</option>`).join("")
      + (withCall ? `<option value="__call">Reservas · consultas generales</option>` : "");
  }
  function renderOB() {
    fillBranchSelect($("#ob-branch"));
    $("#ob-branch").hidden = BR.length < 2; // con una sola sucursal el select no aporta (y se truncaba)
    if (!svc.pickup) $('[data-ob="pickup"]').hidden = true;
    if (!svc.delivery && $('[data-ob="delivery"]')) $('[data-ob="delivery"]').hidden = true;
    const b = BR[0], st = H.status(b);
    $("#ob-status").innerHTML = st.open
      ? `<span class="dot"></span><span><b>Abierto ahora</b> · hasta las ${esc(st.until)}</span>`
      : `<span class="dot dot--off"></span><span>${st.state === "opens_later" ? "Abrimos hoy a las " + esc(st.opensAt) : "Volvemos " + esc(st.opensDay || "") + " desde las " + esc(st.opensAt || "")}</span>`;
  }
  $$("[data-ob]").forEach((b) => b.addEventListener("click", () => {
    obIntent = b.dataset.ob; $$("[data-ob]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  }));
  $("#orderbox").addEventListener("submit", (e) => {
    e.preventDefault();
    startFunnel(obIntent, { branch: $("#ob-branch").value });
  });

  /* ---------------- premios ---------------- */
  function renderDiscover() {
    const sm = D.summum;
    $("#awards-list").innerHTML = sm.items.map((a) => `<li class="award"><span class="award__rank">${esc(a.rank)}</span>
      <span class="award__t">${esc(a.title)}<small>SUMMUM Bolivia ${esc(sm.year)}</small></span></li>`).join("");
    $("#award-strip").innerHTML = D.awards.filter((a) => !/SUMMUM/.test(a.name)).map((a) => {
      const inner = `${a.img ? `<img src="/${esc(a.img)}" width="38" height="38" alt="" loading="lazy">` : ""}<span><span class="yr">${esc(a.year)}</span> · ${esc(a.name)}</span>`;
      return a.url ? `<a href="${esc(a.url)}" target="_blank" rel="noopener">${inner}</a>` : `<a href="#historia">${inner}</a>`;
    }).join("");
  }
  function railButtons() {
    $$(".rail-btn").forEach((btn) => {
      const rail = document.getElementById(btn.dataset.rail); if (!rail) return;
      const upd = () => {
        const max = rail.scrollWidth - rail.clientWidth - 4;
        $$(`.rail-btn[data-rail="${btn.dataset.rail}"]`).forEach((b) => (b.disabled = b.dataset.dir === "-1" ? rail.scrollLeft <= 4 : rail.scrollLeft >= max));
      };
      btn.addEventListener("click", () => rail.scrollBy({ left: +btn.dataset.dir * rail.clientWidth * .8, behavior: reduced ? "auto" : "smooth" }));
      rail.addEventListener("scroll", upd, { passive: true }); addEventListener("resize", upd); upd();
    });
  }

  /* ---------------- reservas facts ---------------- */
  function renderResFacts() {
    const w = H.weekLabel(BR[0]);
    $("#res-facts").innerHTML = w.map(([d, h]) => `<li><span>${esc(d)}</span>${esc(h)}</li>`).join("") + `<li><span>Reservas</span>${fmtPhone(RES_WA)}</li><li><span>Delivery</span>${fmtPhone(ORDER_WA)}</li>`;
  }

  /* ---------------- carta ---------------- */
  let activeTab = D.menu[0].id;
  function tagHTML(it) {
    let t = "";
    if (it.star) t += `<span class="tag tag--star">De la casa</span>`;
    if (it.hot) t += `<span class="tag">Favorito</span>`;
    if (it.veg) t += `<span class="tag tag--veg">Sin carne</span>`;
    if (it.occasional) t += `<span class="tag tag--occ">Ocasional</span>`;
    return t;
  }
  function renderTabs() {
    $("#tabs").innerHTML = D.menu.map((c) => `<button class="tab" role="tab" data-cat="${esc(c.id)}" aria-selected="${c.id === activeTab}">${esc(c.name)}</button>`).join("")
      + D.addons.map((g) => `<button class="tab" role="tab" data-cat="${esc(g.id)}" aria-selected="${g.id === activeTab}">${esc(g.name)}</button>`).join("");
  }
  const CAT_ICON = { entradas: "entradas", ensaladas: "ensaladas", parrilla: "parrilla", milanesas: "milanesas", otras: "otras", pescados: "pescados", postres: "postres", guarniciones: "guarniciones" };
  function bubble(it) {
    const c = CAT[it.id] || it;
    return c.photo ? `<img class="mi__thumb" src="/${esc(c.photo)}.webp" width="62" height="62" alt="" loading="lazy">`
      : `<span class="mi__icon" aria-hidden="true"><svg><use href="#c-${CAT_ICON[c.cat] || "parrilla"}"/></svg></span>`;
  }
  function addBtn(it) {
    const c = CAT[it.id] || it;
    return c.dineInOnly ? `<a class="salon" href="#pedir" data-intent="reserva" title="Este plato se sirve solo en el salón">Solo en el salón</a>`
      : `<button class="plus" data-add="${esc(c.id)}" aria-label="Agregar ${esc(c.name)}">${icon("plus")}</button>`;
  }
  function renderMenu() {
    renderTabs();
    const cat = D.menu.find((c) => c.id === activeTab) || D.addons.find((g) => g.id === activeTab);
    const list = $("#menulist");
    list.innerHTML = cat.items.map((it) => `<li class="mi">
        ${bubble(it)}
        <div class="mi__body"><h3 class="mi__name">${esc(it.name)} ${tagHTML(it)}</h3>${it.desc ? `<p class="mi__desc">${esc(it.desc)}</p>` : ""}${CAT[it.id].deliveryOnly ? `<p class="mi__desc mi__note">Solo para llevar y delivery</p>` : !CAT[it.id].dineInOnly && CAT[it.id].orderPrice !== it.price ? `<p class="mi__desc mi__note">Para llevar ${money(CAT[it.id].orderPrice)}</p>` : ""}</div>
        <span class="mi__price"><small>Bs</small>${esc(it.price)}</span>
        ${addBtn(it)}</li>`).join("");
    list.classList.toggle("clip", cat.items.length > 6);
    $("#menumore").textContent = "Ver los " + cat.items.length + " ↓";
  }
  $("#tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-cat]"); if (b) { activeTab = b.dataset.cat; renderMenu(); } });
  $("#menumore").addEventListener("click", () => $("#menulist").classList.remove("clip"));
  function renderAddons() {
    const blocks = D.addons.map((g) => `<div class="addon-card"><h3>${esc(g.name)}</h3><p>Sumale guarnición a tu corte.</p>
      <div class="chips">${g.items.map((it) => `<button class="chip" data-add="${esc(it.id)}">${icon("plus")}${esc(it.name)} <b>${money(it.price)}</b></button>`).join("")}</div></div>`);
    blocks.push(`<div class="addon-card"><h3>Bodega &amp; barra</h3><p>Vinos nacionales e internacionales y coctelería con productos nacionales, como nuestro singani sour.</p>
      <div class="chips"><a class="chip" href="#bodega">${icon("wine")}Ver la bodega</a><a class="chip" href="#pedir" data-intent="consulta">Consultar la carta de vinos</a></div></div>`);
    $("#addons").innerHTML = blocks.join("");
  }
  function gotoTab(id) { if (CAT && (D.menu.some((c) => c.id === id) || D.addons.some((g) => g.id === id))) { activeTab = id; renderMenu(); } }

  /* ---------------- featured ---------------- */
  function renderFeatured() {
    $("#featured").innerHTML = D.featured.map((f) => {
      const it = CAT[f.ref];
      return `<article class="fcard reveal">
        <div class="fcard__art"><img src="/${esc(f.img)}.webp" width="1000" height="1250" alt="${esc(it.name)} de El Arriero" loading="lazy"><span class="fcard__tag">${esc(f.tag)}</span></div>
        <div class="fcard__body"><h3>${esc(it.name)}</h3><p>${esc(f.desc)}</p>
          <div class="fcard__foot"><span class="fcard__price"><small>Bs</small>${esc(it.price)}</span>${addBtn(it)}</div></div>
      </article>`;
    }).join("");
  }

  /* ---------------- bodega, galería, reels, vacada ---------------- */
  function renderBar() {
    $("#bar-quote").textContent = "“" + D.bar.quote + "”";
    $("#bar-lede").textContent = D.bar.lede;
    const vino = D.reels.find((r) => /vino/.test(r.src));
    $("#drinks").innerHTML = (vino ? `<figure class="drink drink--wine reveal"><div class="drink__img"><video muted playsinline loop preload="none" poster="/${esc(vino.src)}.webp" data-inview aria-label="Una copa de vino servida en El Arriero"><source src="/${esc(vino.src)}.mp4" type="video/mp4"></video></div>
        <figcaption><b>La bodega</b><span>Vinos nacionales e internacionales para cada corte. Pedí la carta de vinos en la mesa.</span></figcaption></figure>` : "")
      + D.bar.items.map((d) => `<figure class="drink reveal"><a class="drink__img" href="${esc(d.src)}" target="_blank" rel="noopener" aria-label="Ver ${esc(d.title)} en Instagram"><img src="/${esc(d.img)}-sm.webp" width="420" height="525" alt="${esc(d.title)} en la barra de El Arriero" loading="lazy"></a>
        <figcaption><b>${esc(d.title)}</b><span>${esc(d.text)}</span></figcaption></figure>`).join("");
  }
  function renderGallery() {
    $("#gallery").innerHTML = D.gallery.map((g) => `<figure class="reveal"><img src="/${esc(g.img)}.webp" width="1000" height="${g.tall ? 1250 : 1000}" alt="${esc(g.alt)}" loading="lazy"><figcaption>${esc(g.alt)}</figcaption></figure>`).join("");
  }
  function renderReels() {
    if (!D.reels.length) { $("#reels").hidden = true; return; }
    $("#reel-rail").innerHTML = D.reels.filter((r) => !/vino/.test(r.src)).map((r) => `<a class="reel" href="${esc(r.url)}" target="_blank" rel="noopener" aria-label="Ver en Instagram: ${esc(r.caption)}">
      <div class="reelcard"><video muted playsinline loop preload="none" poster="/${esc(r.src)}.webp" data-inview><source src="/${esc(r.src)}.mp4" type="video/mp4"></video><span class="reelcard__tag">${icon("ig")}Ver en Instagram</span></div>
      <p>${esc(r.caption)}</p></a>`).join("");
  }
  function renderVacada() {
    const v = D.vacada; if (!v) { $("#vacada").hidden = true; return; }
    $("#vacada-body").innerHTML = `<div class="vacada__art reveal"><img src="/${esc(v.img)}.webp" width="648" height="810" alt="Pieza de la colección Vacada III" loading="lazy">
        <img class="vacada__cow" src="/assets/brand/cow.webp" width="400" height="260" alt="La vaca de colores de El Arriero" loading="lazy"></div>
      <div class="reveal"><p class="eyebrow">Colección de arte</p><h2 class="display" id="vac-t">${esc(v.title)} <em>cada una con su historia.</em></h2>
        <div class="vacada__names">${v.names.map((n) => `<span>${esc(n)}</span>`).join("")}</div>
        <p class="subline" style="margin-top:0">${esc(v.text)}</p>
        <div class="ctas" style="margin-top:30px"><a class="btn btn--dark" href="#pedir" data-intent="consulta">Pedir el catálogo</a><a class="btn btn--outline" href="${esc(v.url)}" target="_blank" rel="noopener">Ver en Instagram</a></div></div>`;
  }
  // videos: se reproducen solo mientras están ≥35 % en pantalla
  function inviewVideos() {
    const vids = $$("video[data-inview]");
    if (reduced || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((en) => en.forEach((x) => { if (x.isIntersecting) x.target.play().catch(() => {}); else x.target.pause(); }), { threshold: .35 });
    vids.forEach((v) => io.observe(v));
  }

  /* ---------------- cart ---------------- */
  let cart = store.get("arriero_cart", {});
  for (const k of Object.keys(cart)) if (!CAT[k] || CAT[k].dineInOnly) delete cart[k];
  const cartLines = () => Object.entries(cart).filter(([id, q]) => CAT[id] && q > 0).map(([id, q]) => ({ ...CAT[id], price: unit(CAT[id]), qty: q, line: unit(CAT[id]) * q }));
  const cartTotal = () => cartLines().reduce((s, l) => s + l.line, 0);
  const cartCount = () => cartLines().reduce((s, l) => s + l.qty, 0);
  function saveCart() { store.set("arriero_cart", cart); renderCart(); }
  function addToCart(id, qty) {
    if (!CAT[id]) return;
    if (CAT[id].dineInOnly) { toast(`<b>${esc(CAT[id].name)}</b> se sirve solo en el salón. ¡Reservá tu mesa!`); return; }
    cart[id] = Math.min(50, (cart[id] || 0) + (qty || 1)); saveCart();
    const c = $("#cartcount"); c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump");
    toast(`Agregado: <b>${esc(CAT[id].name)}</b> · ${money(unit(CAT[id]))}`);
  }
  function setQty(id, q) { if (q <= 0) delete cart[id]; else cart[id] = Math.min(50, q); saveCart(); }
  function renderCart() {
    const lines = cartLines(), n = cartCount();
    const cc = $("#cartcount"); cc.textContent = n; cc.hidden = n === 0;
    $("#carttotal").textContent = money(cartTotal());
    $("#cartbody").innerHTML = lines.length ? lines.map((l) => `<div class="cline">
        <div class="cline__name">${esc(l.name)}<small>${money(l.price)} c/u</small></div>
        <div class="qty"><button data-q="${esc(l.id)}" data-d="-1" aria-label="Quitar uno">−</button><span>${l.qty}</span><button data-q="${esc(l.id)}" data-d="1" aria-label="Agregar uno">+</button></div>
        <b>${money(l.line)}</b></div>`).join("")
      : `<div class="empty"><img src="/assets/ig/mesa-reservada-sm.webp" width="420" height="525" alt="" loading="lazy"><p><b>Tu pedido está vacío.</b><br>Tocá + en la carta para empezar.</p><a class="btn btn--primary" href="#carta" data-close-cart>Ver la carta</a></div>`;
    $("#cartgo").hidden = !lines.length;
    $("#mbarcart").hidden = !n; $("#mbarcarttxt").textContent = n ? n + " · " + money(cartTotal()) : "";
    if (F.step === 2 && isOrder()) renderFunnel();
    updatePreview();
  }
  $("#cartbody").addEventListener("click", (e) => { const b = e.target.closest("[data-q]"); if (b) setQty(b.dataset.q, (cart[b.dataset.q] || 0) + +b.dataset.d); });
  let lastFocus = null;
  function openCart() {
    lastFocus = document.activeElement;
    $("#drawer").classList.add("open"); $("#scrim").classList.add("open"); $("#drawer").setAttribute("aria-hidden", "false");
    setTimeout(() => $("#drawer .xbtn").focus(), 50); updateMbar();
  }
  function closeCart() {
    $("#drawer").classList.remove("open"); $("#scrim").classList.remove("open"); $("#drawer").setAttribute("aria-hidden", "true");
    if (lastFocus) lastFocus.focus(); updateMbar();
  }
  $("#cartbtn").addEventListener("click", openCart);
  $("#scrim").addEventListener("click", closeCart);

  /* ---------------- Mis pedidos ("Lo de siempre") ---------------- */
  const history = () => store.get("arriero_history", []);
  function saveHistory(entry) { const h = history(); h.unshift(entry); store.set("arriero_history", h.slice(0, 3)); }

  /* ---------------- funnel (WhatsApp: reservas, para llevar, delivery, consultas) ----------------
   * El mensaje sale con formato de WhatsApp (*negrita*) y un código de referencia para que el equipo
   * lo encuentre rápido: EA-XXXXX si el pedido quedó en la base, R-XXXX para reservas, W-XXXX si la base no respondió. */
  const PAY = D.config.payments || [];
  const F = { step: 1, intent: null, branch: BR[0].id, date: "", time: "", people: 2, occasion: "", topic: "", question: "",
    name: "", phone: "", when: "asap", note: "", address: "", reference: "", pin: null, pay: "", change: "",
    clientRef: null, ref: null, sent: null, error: "" };
  const DRAFT = ["intent", "branch", "date", "time", "people", "occasion", "topic", "question", "name", "phone", "note", "address", "reference", "pay", "change"];
  Object.assign(F, store.get("arriero_funnel", {}, true), { step: 1, sent: null, error: "", when: "asap" });
  if (F.date && F.date < H.localNow().ymd) { F.date = ""; F.time = ""; }
  const saveF = () => { const o = {}; DRAFT.forEach((k) => (o[k] = F[k])); store.set("arriero_funnel", o, true); };
  const isOrder = () => F.intent === "pickup" || F.intent === "delivery";
  const INTENTS = [
    { id: "reserva", ic: "table", t: "Reservar mesa", s: "Elegí día, hora y cuántos son" },
    { id: "pickup", ic: "store", t: "Para llevar", s: "Armá tu pedido y pasá a retirarlo" },
    { id: "delivery", ic: "bike", t: "Delivery", s: "Te lo llevamos a tu casa" },
    { id: "consulta", ic: "q", t: "Consulta", s: "Eventos, vinos, lo que quieras" },
  ].filter((x) => (x.id !== "pickup" || svc.pickup) && (x.id !== "delivery" || svc.delivery));
  const STEP_NAMES = ["Qué necesitás", "Detalles", "Tus datos", "Enviar"];
  const OCC = ["Cumpleaños", "Aniversario", "Negocios", "Celebración", "Solo comer rico"];
  const TOPICS = ["Evento o grupo grande", "Carta de vinos", "Horarios", "Otro"];
  const branchById = (id) => BR.find((b) => b.id === id) || BR[0];
  const todayYMD = () => H.localNow().ymd;
  const hm = (m) => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  function addDays(ymd, n) {
    const [y, m, d] = ymd.split("-").map(Number); const dt = new Date(Date.UTC(y, m - 1, d + n, 12));
    return dt.toISOString().slice(0, 10);
  }
  function fmtDate(ymd) {
    if (!ymd) return "";
    const [y, m, d] = ymd.split("-").map(Number); const dt = new Date(Date.UTC(y, m - 1, d, 12));
    return dt.toLocaleDateString("es-BO", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  }
  function dayOf(ymd) { const [y, m, d] = ymd.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay(); }
  function validPhone(p) { const d = String(p || "").replace(/\D/g, "").replace(/^591/, ""); return /^[67]\d{7}$/.test(d) ? d : null; }
  function shortRef(prefix) {
    const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let s = "";
    const r = crypto.getRandomValues ? crypto.getRandomValues(new Uint8Array(4)) : [0, 0, 0, 0].map(() => Math.random() * 256);
    for (const x of r) s += A[x % A.length];
    return prefix + "-" + s;
  }
  /** Reservation slots for a day: every 30 min from opening until an hour before closing; past ones hidden today. */
  function slotsFor(b, ymd) {
    const h = H.hoursFor(b, dayOf(ymd)); if (!h) return [];
    const o = H.toMin(h[0]), c = H.toMin(h[1]), now = ymd === todayYMD() ? H.localNow().min + 30 : -1;
    const out = [];
    for (let t = Math.ceil(o / 30) * 30; t <= c - 60; t += 30) if (t > now) out.push(hm(t));
    return out;
  }
  /** Pickup / delivery slots for today: every 15 min from 30 min from now, while open. */
  function orderSlots(b) {
    const n = H.localNow(), h = H.hoursFor(b, n.day); if (!h) return [];
    const start = Math.max(H.toMin(h[0]) + 15, Math.ceil((n.min + 30) / 15) * 15), end = H.toMin(h[1]) - 15, out = [];
    for (let t = start; t <= end && out.length < 8; t += 15) out.push(hm(t));
    return out;
  }

  function waText(code, trackUrl) {
    const b = branchById(F.branch), L = [];
    const row = (ic, k, v) => L.push(`${ic} *${k}:* ${v}`);
    if (F.intent === "reserva") {
      L.push("¡Hola El Arriero! Quisiera reservar una mesa 🙌", "");
      L.push("*Reserva" + (code ? " " + code : "") + "*");
      if (F.date) row("📅", "Fecha", fmtDate(F.date));
      if (F.time) row("🕗", "Hora", F.time);
      row("👥", "Personas", F.people);
      if (F.occasion) row("🎉", "Ocasión", F.occasion);
      if (BR.length > 1) row("📍", "Sucursal", b.short || b.name);
    } else if (isOrder()) {
      const dl = F.intent === "delivery";
      L.push(dl ? "¡Hola El Arriero! Quiero hacer un pedido para delivery 🛵" : "¡Hola El Arriero! Quiero hacer un pedido para llevar 🥩", "");
      L.push("*Pedido" + (code ? " " + code : "") + "*");
      cartLines().forEach((l) => L.push(`• ${l.qty}× ${l.name} — ${money(l.line)}`));
      L.push(dl ? `💰 *Total:* ${money(cartTotal())} + envío (me lo cotizan por acá)` : `💰 *Total:* ${money(cartTotal())}`);
      row("🕗", dl ? "Entrega" : "Retiro", F.when === "asap" ? "lo antes posible" : "hoy a las " + F.when);
      if (dl) {
        if (F.address) row("🏠", "Dirección", F.address);
        if (F.reference) row("📌", "Referencia", F.reference);
        if (F.pin) row("📍", "Ubicación", "https://maps.google.com/?q=" + F.pin.lat + "," + F.pin.lng);
      } else row("📍", "Retiro en", b.short || b.name);
      if (F.pay) row("💳", "Pago", F.pay + (F.pay === "Efectivo" && F.change ? " (cambio para Bs " + F.change + ")" : ""));
    } else if (F.intent === "consulta") {
      L.push("¡Hola El Arriero! Tengo una consulta" + (F.topic ? " sobre " + F.topic.toLowerCase() : "") + ".");
      if (F.question) L.push("", F.question);
    } else L.push("¡Hola El Arriero! 👋");
    if (F.note) row("📝", "Nota", F.note);
    if (F.name || F.phone) { L.push(""); L.push("👤 " + [F.name, validPhone(F.phone) ? fmtPhone(validPhone(F.phone)) : F.phone].filter(Boolean).join(" · ")); }
    if (trackUrl) L.push("", "Seguimiento: " + trackUrl);
    if (F.intent === "reserva") L.push("", "¿Me confirman, por favor? ¡Gracias!");
    return L.join("\n");
  }
  /** WhatsApp formatting (*negrita*, _cursiva_) → HTML, escaped. */
  const waHTML = (t) => esc(t).replace(/\*([^*\n]+)\*/g, "<b>$1</b>").replace(/(^|\s)_([^_\n]+)_/g, "$1<i>$2</i>");
  function updatePreview() {
    const p = $("#wa-preview"); if (!p) return;
    const empty = F.step === 1 && !F.intent;
    p.innerHTML = empty ? "¡Hola El Arriero! 👋" : waHTML(waText(F.sent && F.sent.code, F.sent && F.sent.track));
    const t = $("#wa-time"); if (t) t.textContent = H.localNow().hhmm;
    const body = p.closest(".phone__body"); if (body) body.scrollTop = body.scrollHeight;
  }

  function stepsUI() {
    $$("#steps li").forEach((li) => { const s = +li.dataset.s; li.className = s === F.step ? "on" : s < F.step ? "done" : ""; });
    const st = $("#steps"); st.style.setProperty("--p", ((F.step - 1) / 3) * 100 + "%");
    st.setAttribute("aria-label", `Paso ${F.step} de 4: ${STEP_NAMES[F.step - 1]}`);
  }
  function field(id, label, input, hint) { return `<div class="field" data-f="${id}"><label for="f-${id}">${label}</label>${input}${hint ? `<span class="hint">${hint}</span>` : ""}<span class="errmsg" aria-live="polite"></span></div>`; }
  const chip = (attr, val, label, on, extra) => `<button type="button" class="fchip" ${attr}="${esc(val)}" aria-pressed="${!!on}"${extra || ""}>${label}</button>`;

  function stepReserva() {
    const b = branchById(F.branch), big = +F.people > D.config.bigGroup, today = todayYMD();
    const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
    const dayChips = days.map((d, i) => {
      const closed = !H.hoursFor(b, dayOf(d)) || (i === 0 && !slotsFor(b, d).length);
      const [, , dd] = d.split("-");
      const wd = i === 0 ? "Hoy" : i === 1 ? "Mañana" : fmtDate(d).split(" ")[0].slice(0, 3);
      return `<button type="button" class="dchip" data-date="${d}" aria-pressed="${F.date === d}" ${closed ? "disabled" : ""}><small>${esc(wd)}</small><b>${+dd}</b></button>`;
    }).join("");
    const slots = F.date ? slotsFor(b, F.date) : [];
    const lunch = slots.filter((s) => H.toMin(s) < 16 * 60), dinner = slots.filter((s) => H.toMin(s) >= 16 * 60);
    const group = (name, arr) => arr.length ? `<div class="slots"><span class="slots__lbl">${name}</span><div class="fchips">${arr.map((s) => chip("data-slot", s, s, F.time === s)).join("")}</div></div>` : "";
    const hh = F.date && H.hoursFor(b, dayOf(F.date));
    return `<h3>Tu reserva</h3><p>${hh ? `${esc(fmtDate(F.date))}: atendemos de ${hh[0]} a ${hh[1]}.` : "Elegí el día y te mostramos los horarios libres."}</p>
      <div class="field" data-f="date"><span class="lbl">Día</span><div class="dchips">${dayChips}</div>
        <div class="other"><label for="f-date">Otra fecha</label><input id="f-date" type="date" min="${today}" value="${esc(F.date)}"></div>
        <span class="errmsg" aria-live="polite"></span></div>
      <div class="field" data-f="time"><span class="lbl">Hora</span>
        ${F.date ? (slots.length ? group("Almuerzo", lunch) + group("Cena", dinner) : `<p class="fnote">No quedan horarios para ese día. Probá otro.</p>`) : `<p class="fnote">Primero elegí el día.</p>`}
        <div class="other"><label for="f-time">${slots.length ? "U otra hora" : "Hora"}</label><input id="f-time" type="time" step="900" value="${esc(F.time)}"></div>
        <span class="errmsg" aria-live="polite"></span></div>
      <div class="field" data-f="people"><label for="f-people">Personas</label>
        <div class="stepper"><button type="button" data-ppl="-1" aria-label="Una persona menos">−</button><input id="f-people" type="number" inputmode="numeric" min="1" max="200" value="${esc(F.people)}"><button type="button" data-ppl="1" aria-label="Una persona más">+</button></div>
        <span class="errmsg" aria-live="polite"></span></div>
      ${big ? `<p class="fmsg fmsg--ok">Para más de ${D.config.bigGroup} personas te atiende nuestro equipo de reservas: mandanos el mensaje igual y lo coordinamos.</p>` : ""}
      <div class="field"><span class="lbl">Ocasión (opcional)</span><div class="fchips">${OCC.map((o) => chip("data-occ", o, esc(o), F.occasion === o)).join("")}</div></div>`;
  }
  function stepOrder() {
    const lines = cartLines(), dl = F.intent === "delivery";
    const last = history().find((h) => h.cart && Object.keys(h.cart).some((id) => CAT[id] && !CAT[id].dineInOnly));
    const lastLines = last ? Object.entries(last.cart).filter(([id, q]) => CAT[id] && !CAT[id].dineInOnly && q > 0) : [];
    const repeat = last && !lines.length ? `<button type="button" class="repeat" data-repeat>
        <span>🥩 <b>Lo de siempre</b><small>${esc(lastLines.map(([id, q]) => q + "× " + CAT[id].name).join(", "))}</small></span>
        <span class="repeat__go">Repetir ${icon("arrow")}</span></button>` : "";
    const hasMain = lines.some((l) => l.kind === "main"), hasSide = lines.some((l) => l.kind === "side");
    const sides = D.addons.flatMap((g) => g.items).slice(0, 4);
    const upsell = hasMain && !hasSide ? `<div class="upsell"><span class="lbl">¿Le sumás guarnición?</span><div class="fchips">${sides.map((s) => `<button type="button" class="fchip" data-add="${esc(s.id)}">+ ${esc(s.name)} · ${money(unit(CAT[s.id]))}</button>`).join("")}</div></div>` : "";
    return `<h3>Tu pedido ${dl ? "para delivery" : "para llevar"}</h3><p>Sumá desde la carta o buscá acá abajo. Algunos cortes se sirven solo en el salón.</p>
      ${repeat}
      <div class="mini-cart">${lines.length ? `<ul>${lines.map((l) => `<li><span class="mini-cart__n">${esc(l.name)}</span>
          <span class="qty qty--sm"><button type="button" data-q="${esc(l.id)}" data-d="-1" aria-label="Quitar uno de ${esc(l.name)}">−</button><span>${l.qty}</span><button type="button" data-q="${esc(l.id)}" data-d="1" aria-label="Agregar uno de ${esc(l.name)}">+</button></span>
          <span>${money(l.line)}</span></li>`).join("")}<li class="tot"><span>Total${dl ? " (sin envío)" : ""}</span><span>${money(cartTotal())}</span></li></ul>`
        : `<p class="fnote" style="margin:0">Todavía no agregaste nada.</p>`}</div>
      ${upsell}
      <div class="picker"><label class="sr-only" for="f-search">Buscar en la carta</label><input id="f-search" type="search" placeholder="Buscar: bife, milanesa, flan…" class="field"><div id="pick-list"></div></div>`;
  }
  function stepDatos() {
    const b = branchById(F.branch), st = H.status(b), dl = F.intent === "delivery";
    const slots = isOrder() ? orderSlots(b) : [];
    const custom = F.when !== "asap" && !slots.includes(F.when);
    return `<h3>Tus datos</h3><p>Usamos tu WhatsApp para confirmarte${isOrder() ? " y para el seguimiento del pedido" : ""}.</p>
      <div class="row2">${field("name", "Nombre", `<input id="f-name" autocomplete="name" value="${esc(F.name)}" required maxlength="60">`)}
      ${field("phone", "Tu WhatsApp", `<input id="f-phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="7xxxxxxx" value="${esc(F.phone)}" required maxlength="16">`, "8 dígitos, empieza con 6 o 7")}</div>
      ${BR.length > 1 || isOrder() ? field("branch", "Sucursal", `<select id="f-branch">${BR.map((x) => `<option value="${esc(x.id)}" ${x.id === F.branch ? "selected" : ""}>${esc(x.short || x.name)} · ${esc(statusText(x))}</option>`).join("")}</select>`, esc(statusText(b, st))) : ""}
      ${dl ? `${field("address", "Dirección de entrega", `<input id="f-address" autocomplete="street-address" value="${esc(F.address)}" maxlength="160" placeholder="Barrio, calle, número" required>`)}
          ${field("reference", "Referencia (opcional)", `<input id="f-reference" value="${esc(F.reference)}" maxlength="160" placeholder="Portón negro, frente al parque…">`)}
          <div class="field"><button type="button" class="btn btn--sm btn--ghost" id="f-pin">📍 ${F.pin ? "Ubicación compartida ✓" : "Compartir mi ubicación"}</button><span class="hint">El costo de envío te lo cotizamos por WhatsApp.</span></div>` : ""}
      ${isOrder() ? `<div class="field" data-f="when"><span class="lbl">${dl ? "¿Cuándo lo querés?" : "¿Cuándo pasás?"}</span><div class="fchips">
          ${chip("data-when", "asap", "Lo antes posible", F.when === "asap", st.open ? "" : " disabled")}
          ${slots.map((s) => chip("data-when", s, "Hoy " + s, F.when === s)).join("")}
          ${chip("data-when", "pick", "Otra hora", custom)}</div>
          ${!st.open && !slots.length ? `<p class="fnote">Hoy ya no tomamos pedidos. Volvemos ${esc(st.opensDay || "")} a las ${esc(st.opensAt || "")}: podés reservar o escribirnos igual.</p>` : ""}
          ${custom ? `<label class="sr-only" for="f-when">Hora</label><input id="f-when" type="time" step="900" value="${esc(F.when === "pick" ? "" : F.when)}">` : ""}
          <span class="errmsg" aria-live="polite"></span></div>
        ${PAY.length ? `<div class="field"><span class="lbl">¿Cómo pagás? (opcional)</span><div class="fchips">${PAY.map((p) => chip("data-pay", p, esc(p), F.pay === p)).join("")}</div>
          ${F.pay === "Efectivo" ? `<div class="change"><label for="f-change">¿Con cuánto pagás?</label><span>Bs</span><input id="f-change" inputmode="numeric" maxlength="5" placeholder="200" value="${esc(F.change)}"></div>` : ""}
          <span class="hint">Te confirmamos el medio de pago al responderte.</span></div>` : ""}` : ""}
      ${field("note", "Nota (opcional)", `<textarea id="f-note" maxlength="300" placeholder="${F.intent === "reserva" ? "Silla para bebé, mesa en el ventanal…" : "Término de la carne, sin sal…"}">${esc(F.note)}</textarea>`)}`;
  }
  function stepSent() {
    const s = F.sent, b = branchById(F.branch), st = H.status(b), res = F.intent === "reserva";
    const reply = st.open ? "Te respondemos por WhatsApp en unos minutos." : `Ahora estamos cerrados: te respondemos ${st.opensDay === "hoy" ? "hoy" : esc(st.opensDay || "")} desde las ${esc(st.opensAt || "")}.`;
    return `<div class="success"><span class="success__tick" aria-hidden="true">✓</span>
      <h3>${res ? "¡Tu reserva está en camino!" : isOrder() ? "¡Tu pedido está en camino!" : "¡Mensaje listo!"}</h3>
      ${s.code ? `<p class="success__lbl">${res ? "Código de reserva" : "Tu pedido"}</p><p class="success__code">${esc(s.code)}</p>` : ""}
      <ol class="next">
        <li><b>Enviá el mensaje en WhatsApp.</b> Si no se abrió solo, tocá el botón verde.</li>
        <li><b>${res ? "Te confirmamos la mesa." : isOrder() ? "Te confirmamos el pedido y la hora." : "Te respondemos."}</b> ${reply}</li>
        ${res ? `<li><b>Agendalo</b> para no olvidarte.</li>` : s.track ? `<li><b>Seguí tu pedido</b> en vivo desde el link.</li>` : ""}
      </ol>
      <div class="ctas success__ctas"><a class="btn btn--whatsapp btn--lg" href="${esc(s.wa)}" target="_blank" rel="noopener">${icon("wa")}Abrir WhatsApp</a>
        ${s.track ? `<a class="btn btn--accent" href="${esc(s.track)}">📍 Seguir mi pedido</a>` : ""}
        ${res && s.ics ? `<a class="btn btn--ghost" href="${esc(s.ics)}" download="reserva-el-arriero.ics">📅 Agregar al calendario</a>` : ""}
        <button type="button" class="btn btn--ghost" id="f-copy">Copiar mensaje</button></div>
      <p class="fnote">¿Sin WhatsApp? Llamanos al <a href="tel:+${esc(res ? (b.reservations || RES_WA) : (b.whatsapp || ORDER_WA))}">${fmtPhone(res ? (b.reservations || RES_WA) : (b.whatsapp || ORDER_WA))}</a>.</p>
      <p><button type="button" class="btn btn--sm btn--ghost" id="f-new">Empezar de nuevo</button></p></div>`;
  }
  function renderFunnel() {
    stepsUI(); const P = $("#fpanel"); let h = "";
    if (F.step === 1) {
      const last = history()[0];
      h = `<h3>¿Qué necesitás?</h3><p>Elegí una opción y te llevamos directo a WhatsApp, con todo escrito.</p><div class="intent-grid">`
        + INTENTS.map((x) => `<button type="button" class="intent" data-intent-pick="${x.id}" aria-pressed="${F.intent === x.id}">${icon(x.ic)}<b>${x.t}</b><span>${x.s}</span></button>`).join("") + `</div>`
        + (last && last.track ? `<p class="fnote" style="margin-top:16px">¿Ya pediste? <a href="${esc((CFG.trackPath || "/seguimiento/") + "?t=" + last.track)}">Seguí tu último pedido${last.code ? " " + esc(last.code) : ""} →</a></p>` : "");
    } else if (F.step === 2) {
      h = F.intent === "reserva" ? stepReserva() : isOrder() ? stepOrder()
        : `<h3>Tu consulta</h3><p>Contanos de qué se trata.</p>
          <div class="field"><span class="lbl">Tema</span><div class="fchips">${TOPICS.map((o) => chip("data-topic", o, esc(o), F.topic === o)).join("")}</div></div>
          ${field("question", "Tu pregunta", `<textarea id="f-question" maxlength="600">${esc(F.question)}</textarea>`)}
          <button type="button" class="btn btn--sm btn--ghost" data-open-chat>O preguntale ya a ArrierIA ✨</button>`;
    } else if (F.step === 3) h = stepDatos();
    else if (F.step === 4) {
      if (F.intent === "reserva" && !F.ref) F.ref = shortRef("R");
      h = F.sent ? stepSent() : `<h3>Revisá y enviá</h3><p>Así le llega a El Arriero por WhatsApp. Podés volver atrás para cambiar algo.</p><div class="review">${waHTML(waText(F.intent === "reserva" ? F.ref : null))}</div>
          ${F.error ? `<p class="fmsg fmsg--err" role="alert">${esc(F.error)}</p>` : ""}`;
    }
    if (!(F.step === 4 && F.sent)) {
      h += `<div class="fnav">${F.step > 1 ? `<button type="button" class="btn btn--ghost" id="f-back">${icon("back")}Atrás</button>` : "<span></span>"}
        ${F.step > 1 ? (F.step < 4 ? `<button type="button" class="btn btn--accent" id="f-next">Seguir ${icon("arrow")}</button>`
          : `<button type="button" class="btn btn--whatsapp btn--lg" id="f-send">${icon("wa")}Enviar por WhatsApp</button>`) : ""}</div>`;
    }
    P.innerHTML = h;
    if (F.step === 2 && isOrder()) renderPicker("");
    updatePreview();
  }
  function renderPicker(q) {
    const n = q.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const items = Object.values(CAT).filter((it) => !it.dineInOnly).filter((it) => !n || (it.name + " " + it.desc).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(n)).slice(0, 40);
    $("#pick-list").innerHTML = items.map((it) => `<div class="picker__item"><span>${esc(it.name)} · <b>${money(unit(it))}</b></span><button type="button" data-add="${esc(it.id)}">+ Agregar</button></div>`).join("")
      || `<p style="padding:14px;margin:0;opacity:.7">No encontramos eso en la carta.</p>`;
  }
  function setErr(id, msg) { const f = $(`[data-f="${id}"]`); if (!f) return !msg; f.classList.toggle("err", !!msg); $(".errmsg", f).textContent = msg || ""; return !msg; }
  function readStep() {
    const v = (id) => { const el = $("#f-" + id); return el ? el.value.trim() : undefined; };
    if (F.step === 2 && F.intent === "reserva") { F.date = v("date") || ""; F.time = v("time") || ""; F.people = Math.max(1, Math.min(200, parseInt(v("people"), 10) || 1)); }
    if (F.step === 2 && F.intent === "consulta") F.question = v("question") || "";
    if (F.step === 3) {
      F.name = v("name") || ""; F.phone = v("phone") || ""; F.branch = v("branch") || F.branch; F.note = v("note") || "";
      if (isOrder() && $("#f-when")) F.when = v("when") || "pick";
      if (F.intent === "delivery") { F.address = v("address") || ""; F.reference = v("reference") || ""; }
      if ($("#f-change")) F.change = (v("change") || "").replace(/\D/g, "");
    }
    saveF();
  }
  function validStep() {
    if (F.step === 2 && F.intent === "reserva") {
      let ok = true;
      if (!F.date || F.date < todayYMD()) ok = setErr("date", "Elegí hoy o un día que viene.") && ok; else setErr("date");
      const b = branchById(F.branch);
      if (!F.time) ok = setErr("time", "Elegí una hora.") && ok;
      else if (F.date) {
        const hh = H.hoursFor(b, dayOf(F.date));
        if (!hh || H.toMin(F.time) < H.toMin(hh[0]) || H.toMin(F.time) >= H.toMin(hh[1])) ok = setErr("time", hh ? `Ese día atendemos de ${hh[0]} a ${hh[1]}.` : "Ese día no atendemos.") && ok;
        else if (F.date === todayYMD() && H.toMin(F.time) <= H.localNow().min) ok = setErr("time", "Esa hora ya pasó.") && ok;
        else setErr("time");
      }
      if (!ok) { const e = $("#fpanel .field.err"); if (e) e.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" }); }
      return ok;
    }
    if (F.step === 2 && isOrder()) { if (!cartLines().length) { toast("Agregá al menos un plato 🙂"); return false; } return true; }
    if (F.step === 2 && F.intent === "consulta") return true;
    if (F.step === 3) {
      let ok = true;
      ok = setErr("name", F.name.length < 2 ? "¿Cómo te llamás?" : "") && ok;
      ok = setErr("phone", validPhone(F.phone) ? "" : "Revisá tu número: 8 dígitos, empieza con 6 o 7.") && ok;
      if (F.intent === "delivery") ok = setErr("address", F.address.length < 5 && !F.pin ? "Escribí tu dirección o compartí tu ubicación." : "") && ok;
      if (isOrder()) {
        const b = branchById(F.branch), st = H.status(b);
        if (F.when === "asap" && !st.open) ok = setErr("when", "Ahora estamos cerrados: elegí una hora.") && ok;
        else if (F.when !== "asap") {
          if (!/^\d\d:\d\d$/.test(F.when)) ok = setErr("when", "Elegí la hora.") && ok;
          else if (!H.openAt(b, F.when)) ok = setErr("when", "A esa hora estamos cerrados.") && ok;
          else if (H.toMin(F.when) <= H.localNow().min) ok = setErr("when", "Esa hora ya pasó.") && ok;
          else setErr("when");
        } else setErr("when");
      }
      if (!ok) { const e = $("#fpanel .field.err"); if (e) e.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" }); }
      return ok;
    }
    return true;
  }
  function goStep(n) {
    F.step = n; F.error = ""; renderFunnel();
    const top = $("#steps").getBoundingClientRect().top;
    if (top < 60 || top > innerHeight * .6) $("#steps").scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
  }
  function startFunnel(intent, opts) {
    if (intent && INTENTS.some((x) => x.id === intent)) { if (F.intent !== intent) F.ref = null; F.intent = intent; F.step = 2; F.sent = null; } else F.step = 1;
    if (opts && opts.branch && BR.some((b) => b.id === opts.branch)) F.branch = opts.branch;
    saveF(); renderFunnel();
    $("#pedir").scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  }
  $("#fpanel").addEventListener("click", (e) => {
    const t = e.target;
    const pick = t.closest("[data-intent-pick]"); if (pick) { if (F.intent !== pick.dataset.intentPick) F.ref = null; F.intent = pick.dataset.intentPick; F.sent = null; saveF(); goStep(2); return; }
    const dt = t.closest("[data-date]"); if (dt) { readStep(); F.date = dt.dataset.date; if (F.time && !slotsFor(branchById(F.branch), F.date).includes(F.time)) F.time = ""; saveF(); renderFunnel(); return; }
    const sl = t.closest("[data-slot]"); if (sl) { readStep(); F.time = sl.dataset.slot; saveF(); renderFunnel(); return; }
    const pp = t.closest("[data-ppl]"); if (pp) { readStep(); F.people = Math.max(1, Math.min(200, F.people + +pp.dataset.ppl)); saveF(); renderFunnel(); return; }
    const occ = t.closest("[data-occ]"); if (occ) { readStep(); F.occasion = F.occasion === occ.dataset.occ ? "" : occ.dataset.occ; saveF(); renderFunnel(); return; }
    const top = t.closest("[data-topic]"); if (top) { readStep(); F.topic = top.dataset.topic; saveF(); renderFunnel(); return; }
    const pay = t.closest("[data-pay]"); if (pay) { readStep(); F.pay = F.pay === pay.dataset.pay ? "" : pay.dataset.pay; saveF(); renderFunnel(); return; }
    const wh = t.closest("[data-when]"); if (wh) { readStep(); F.when = wh.dataset.when; renderFunnel(); if (F.when === "pick") { const w = $("#f-when"); if (w) w.focus(); } return; }
    const q = t.closest("[data-q]"); if (q) { setQty(q.dataset.q, (cart[q.dataset.q] || 0) + +q.dataset.d); return; }
    if (t.closest("[data-repeat]")) {
      const last = history().find((h) => h.cart && Object.keys(h.cart).some((id) => CAT[id] && !CAT[id].dineInOnly));
      if (last) { for (const [id, n] of Object.entries(last.cart)) if (CAT[id] && !CAT[id].dineInOnly && n > 0) cart[id] = Math.min(50, n); saveCart(); toast("Listo: <b>lo de siempre</b> está en tu pedido."); }
      return;
    }
    if (t.closest("#f-back")) { readStep(); goStep(F.step - 1); return; }
    if (t.closest("#f-next")) { readStep(); if (validStep()) goStep(F.step + 1); return; }
    if (t.closest("#f-send")) { sendFunnel(); return; }
    if (t.closest("#f-copy")) {
      const txt = F.sent && F.sent.text;
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast("Mensaje copiado ✓"), () => toast("No pudimos copiar. Abrí WhatsApp con el botón verde."));
      return;
    }
    if (t.closest("#f-pin")) {
      readStep();
      if (!navigator.geolocation) { toast("Tu navegador no permite compartir ubicación."); return; }
      navigator.geolocation.getCurrentPosition((p) => { F.pin = { lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }; renderFunnel(); },
        () => toast("No pudimos obtener tu ubicación. Escribí la dirección."), { timeout: 10000 });
      return;
    }
    if (t.closest("#f-new")) { F.sent = null; F.clientRef = null; F.ref = null; F.intent = null; F.date = ""; F.time = ""; F.occasion = ""; F.note = ""; F.question = ""; saveF(); goStep(1); }
  });
  $("#fpanel").addEventListener("input", (e) => {
    if (e.target.id === "f-search") return renderPicker(e.target.value);
    readStep(); updatePreview();
  });
  $("#fpanel").addEventListener("change", (e) => {
    // la fecha/hora "otra" cambia los horarios que mostramos
    if (e.target.id === "f-date" || e.target.id === "f-branch") { readStep(); if (e.target.id === "f-date" || F.step === 2) renderFunnel(); }
  });

  /** .ics for "Agregar al calendario". Santa Cruz is UTC−4 all year (no DST). */
  function reservationICS(code) {
    if (!F.date || !F.time) return null;
    const b = branchById(F.branch);
    const [y, mo, d] = F.date.split("-").map(Number), [h, mi] = F.time.split(":").map(Number);
    const st = new Date(Date.UTC(y, mo - 1, d, h + 4, mi)), en = new Date(st.getTime() + 2 * 3600e3);
    const f = (x) => x.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const escI = (s) => String(s).replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//El Arriero//Reservas//ES", "BEGIN:VEVENT",
      "UID:" + code + "@elarrierobo.com", "DTSTAMP:" + f(new Date()), "DTSTART:" + f(st), "DTEND:" + f(en),
      "SUMMARY:" + escI("Reserva en El Arriero · " + F.people + (+F.people === 1 ? " persona" : " personas")),
      "LOCATION:" + escI(b.address || "El Arriero, Santa Cruz de la Sierra"),
      "DESCRIPTION:" + escI("Código " + code + ". Pendiente de confirmación por WhatsApp " + fmtPhone(b.reservations || RES_WA) + "."),
      "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    return "data:text/calendar;charset=utf-8," + encodeURIComponent(ics);
  }

  async function placeOrderRPC() {
    if (!CFG.supabaseUrl || !CFG.supabaseKey) return { offline: true };
    const ctrl = new AbortController(); const to = setTimeout(() => ctrl.abort(), 8000);
    const lines = cartLines();
    const dl = F.intent === "delivery";
    const payload = { client_ref: F.clientRef, channel: "web", store: F.branch, service: dl ? "delivery" : "pickup",
      customer_name: F.name, customer_phone: validPhone(F.phone), address: dl ? F.address || null : null, reference: dl ? F.reference || null : null,
      lat: dl && F.pin ? F.pin.lat : null, lng: dl && F.pin ? F.pin.lng : null,
      scheduled_for: F.when === "asap" ? null : F.when,
      notes: [F.note, F.pay && "Pago: " + F.pay + (F.pay === "Efectivo" && F.change ? " (cambio para Bs " + F.change + ")" : "")].filter(Boolean).join(" · ") || null, items: lines.map((l) => ({ id: l.id, qty: l.qty })) };
    try {
      const r = await fetch(CFG.supabaseUrl.replace(/\/$/, "") + "/rest/v1/rpc/place_order", {
        method: "POST", signal: ctrl.signal,
        headers: { "content-type": "application/json", apikey: CFG.supabaseKey, authorization: "Bearer " + CFG.supabaseKey },
        body: JSON.stringify({ payload }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j && j.ok) return j;
      if (j && (j.message || j.error)) return { error: String(j.message || j.error) };
      return { offline: true };
    } catch (_) { return { offline: true }; } finally { clearTimeout(to); }
  }
  const DB_ERR = {
    store_paused: "La sucursal pausó los pedidos por un rato. Probá en unos minutos o reservá tu mesa.",
    pickup_unavailable: "Ahora no estamos tomando pedidos para llevar.",
    delivery_unavailable: "No tenemos delivery por ahora.",
    invalid_phone: "Revisá tu número de WhatsApp.",
    missing_address: "Falta la dirección.",
    rate_limited: "Recibimos varios pedidos seguidos desde tu número. Esperá unos minutos.",
    customer_blocked: "No pudimos tomar tu pedido en línea. Escribinos por WhatsApp.",
    store_closed: "A esa hora la sucursal está cerrada.",
  };
  function dbMessage(code) {
    if (code.startsWith("sold_out:")) return "Se nos acabó: " + code.slice(9) + ". Sacalo del pedido o elegí otro plato.";
    if (code.startsWith("unknown_item:")) return "Un plato de tu pedido ya no está en la carta. Revisalo, por favor.";
    for (const k of Object.keys(DB_ERR)) if (code.includes(k)) return DB_ERR[k];
    return null;
  }
  let sending = false;
  async function sendFunnel() {
    if (sending) return; sending = true;
    const btn = $("#f-send"); if (btn) { btn.disabled = true; btn.textContent = "Enviando…"; }
    const b = branchById(F.branch);
    let code = null, track = null;
    // pre-abrimos la ventana para que el bloqueador de pop-ups no la frene
    const win = window.open("", "_blank");
    if (isOrder()) {
      if (!F.clientRef) F.clientRef = "web-" + (crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(36).slice(2));
      const r = await placeOrderRPC();
      if (r.error) {
        const msg = dbMessage(r.error);
        if (msg) { if (win) win.close(); F.error = msg; sending = false; renderFunnel(); return; }
      }
      if (r.ok) {
        code = r.code; track = (CFG.siteUrl || location.origin).replace(/\/$/, "") + (CFG.trackPath || "/seguimiento/") + "?t=" + r.tracking_token;
        saveHistory({ at: Date.now(), branch: F.branch, service: F.intent, cart: { ...cart }, code, track: r.tracking_token });
      } else {
        // la base no respondió (o no está configurada): igual sale por WhatsApp, con una referencia corta
        code = shortRef("W");
        saveHistory({ at: Date.now(), branch: F.branch, service: F.intent, cart: { ...cart }, code });
      }
    } else if (F.intent === "reserva") code = F.ref || (F.ref = shortRef("R"));
    const text = waText(code, track);
    const wa = waLink(isOrder() ? (b.whatsapp || ORDER_WA) : (b.reservations || RES_WA), text);
    F.sent = { code, track, wa, text, ics: F.intent === "reserva" ? reservationICS(code) : null };
    if (win) win.location.href = wa; else location.href = wa;
    if (isOrder()) { cart = {}; saveCart(); F.clientRef = null; F.pin = null; }
    sending = false; renderFunnel();
  }

  /* ---------------- visitanos ---------------- */
  function renderVisit() {
    const b = BR[0], st = H.status(b), now = st.now;
    $("#nowpill").innerHTML = `<span class="dot${st.open ? "" : " dot--off"}"></span>${esc(now.hhmm)} en Santa Cruz · <b>${st.open ? "abierto" : "cerrado"}</b>`;
    const rows = [[1, "Lunes"], [2, "Martes"], [3, "Miércoles"], [4, "Jueves"], [5, "Viernes"], [6, "Sábado"], [0, "Domingo"]]
      .map(([d, n]) => { const h = H.hoursFor(b, d); return `<tr class="${d === now.day ? "today" : ""}"><th scope="row">${n}${d === now.day ? " · hoy" : ""}</th><td>${h ? h[0] + " – " + h[1] : "Cerrado"}</td></tr>`; }).join("");
    const cls = st.state === "open" ? "open" : st.state;
    $("#visit").innerHTML = `<div class="bcard reveal in">
        <span class="spill spill--${cls}"><span class="dot${st.open ? (st.state === "closing" ? " dot--warn" : "") : " dot--off"}"></span>${esc(statusText(b, st))}</span>
        <h3>${esc(b.name)}</h3>
        ${b.address ? `<p>${esc(b.address)}</p>` : `<p style="opacity:.7;margin:0 0 6px">Santa Cruz de la Sierra, Bolivia</p>`}
        <table class="hours"><caption class="sr-only">Horarios</caption>${rows}</table>
        <div class="ctas"><a class="btn btn--primary" href="#pedir" data-intent="reserva">Reservar mesa</a><a class="btn btn--outline" href="${esc(mapsLink(b))}" target="_blank" rel="noopener">Google Maps ↗</a>${b.waze ? `<a class="btn btn--outline" href="${esc(b.waze)}" target="_blank" rel="noopener">Waze ↗</a>` : ""}</div>
      </div>
      <div class="bcard reveal in"><p class="eyebrow">Contacto</p><div class="blinks">
        <a href="https://wa.me/${esc(b.reservations || RES_WA)}" target="_blank" rel="noopener">${icon("wa")}<span>Reservas<small>${fmtPhone(b.reservations || RES_WA)}</small></span></a>
        <a href="https://wa.me/${esc(b.whatsapp || ORDER_WA)}" target="_blank" rel="noopener">${icon("wa")}<span>Delivery y para llevar<small>${fmtPhone(b.whatsapp || ORDER_WA)}</small></span></a>
        ${D.config.landline ? `<a href="tel:${esc(D.config.landline)}">${icon("phone")}<span>Teléfono fijo<small>${fmtPhone(D.config.landline)}</small></span></a>` : ""}
        <a href="mailto:${esc(D.config.email)}">${icon("mail")}<span>Correo<small>${esc(D.config.email)}</small></span></a>
        <a href="${esc(D.config.instagram)}" target="_blank" rel="noopener">${icon("ig")}<span>Instagram<small>@elarriero.bo</small></span></a>
      </div></div>`;
    $("#fg-maps").href = mapsLink(b);
    const pill = `<div class="band" style="grid-column:1/-1"><span><b>¿Grupo de más de ${D.config.bigGroup}?</b><br>Coordiná con el equipo de reservas al ${fmtPhone(RES_WA)} o a ${esc(D.config.email)}.</span><a class="btn btn--dark" href="https://wa.me/${esc(D.config.callCenter)}?text=${encodeURIComponent("¡Hola! Quisiera reservar para un grupo grande.")}" target="_blank" rel="noopener">${icon("wa")}Hablar con reservas</a></div>`;
    $("#visit").insertAdjacentHTML("beforeend", pill);
  }

  /* ---------------- story, sister, feed, footer ---------------- */
  function renderStory() {
    const s = D.story;
    $("#story").innerHTML = `<p class="eyebrow">${esc(s.eyebrow)}</p><h2 class="display" id="hist-t">Más de 35 años <em>de buena parrilla.</em></h2>
      ${s.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("")}
      ${s.quote ? `<blockquote>${esc(s.quote)}</blockquote>` : ""}
      <ol class="timeline">${s.timeline.map((t) => `<li><b>${esc(t.year)}</b>${esc(t.text)}</li>`).join("")}</ol>
      <div class="awards-logos">${D.awards.filter((a) => a.img && a.img.includes("brand/")).map((a) => `<img src="/${esc(a.img)}" width="70" height="72" alt="${esc(a.name)} ${a.year}" loading="lazy">`).join("")}
        <img src="/assets/brand/brangus.png" width="72" height="72" alt="Asociación Boliviana de Brangus" loading="lazy"></div>`;
  }
  function renderSister() {
    const s = D.sister; if (!s) { $("#sister").hidden = true; return; }
    $("#sister").innerHTML = `<div class="wrap"><p><span class="eyebrow" style="margin:0 0 4px">Nuestro nuevo concepto</span><br><b>${esc(s.name)}</b></p>
      <a class="btn btn--dark" href="${esc(s.url)}" target="_blank" rel="noopener">${icon("ig")}${esc(s.handle)}</a></div>`;
  }
  function renderFeed() {
    if (!D.feed.length) { $("#instagram").hidden = true; return; }
    $("#feed").innerHTML = D.feed.map((p) => `<a class="ftile reveal" href="${esc(p.url)}" target="_blank" rel="noopener" aria-label="Ver en Instagram: ${esc(p.alt)}"><img src="/${esc(p.img)}-sm.webp" width="420" height="525" alt="${esc(p.alt)}" loading="lazy">${icon("ig")}<p>${esc(p.alt)}</p></a>`).join("");
  }
  function renderFooter() {
    $("#fg-carta").innerHTML = D.menu.map((c) => `<li><a href="#carta" data-tab="${esc(c.id)}">${esc(c.name)}</a></li>`).join("");
    const w = H.weekLabel(BR[0]).map(([d, h]) => d + " " + h).join(" · ");
    $("#footmeta").textContent = w + " · Santa Cruz de la Sierra, Bolivia · © " + new Date().getFullYear() + " El Arriero";
    const groups = $$(".fgroup");
    groups.forEach((g) => g.addEventListener("toggle", () => { if (g.open && innerWidth > 860) groups.forEach((o) => o !== g && (o.open = false)); }));
    document.addEventListener("click", (e) => { if (innerWidth > 860 && !e.target.closest(".fgroup")) groups.forEach((g) => (g.open = false)); });
  }

  /* ---------------- mobile bar / fab visibility ---------------- */
  function inView(el) { if (!el) return false; const r = el.getBoundingClientRect(); return r.top < innerHeight * .85 && r.bottom > innerHeight * .15; }
  function updateMbar() {
    const chatOpen = $("#chat").classList.contains("open"), cartOpen = $("#drawer").classList.contains("open");
    const hide = chatOpen || cartOpen || inView(hero) || inView($("#pedir")) || inView($("footer"));
    $("#mbar").classList.toggle("hide", hide);
    $("#aifab").classList.toggle("hide", chatOpen || inView($("footer")));
  }

  /* ---------------- reveal ---------------- */
  function reveal() {
    if (reduced || !("IntersectionObserver" in window)) { $$(".reveal").forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((en) => en.forEach((x) => { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }), { threshold: .12 });
    $$(".reveal:not(.in)").forEach((e) => io.observe(e));
  }

  /* ---------------- global clicks ---------------- */
  document.addEventListener("click", (e) => {
    const add = e.target.closest("[data-add]"); if (add) { e.preventDefault(); addToCart(add.dataset.add); return; }
    const tab = e.target.closest("[data-tab]"); if (tab) gotoTab(tab.dataset.tab);
    const intent = e.target.closest("[data-intent]");
    if (intent) { e.preventDefault(); if (intent.closest("#drawer")) closeCart(); startFunnel(intent.dataset.intent); return; }
    if (e.target.closest("[data-open-chat]")) { e.preventDefault(); openChat(); return; }
    if (e.target.closest("[data-open-cart]")) { e.preventDefault(); openCart(); return; }
    if (e.target.closest("[data-close-cart]")) { closeCart(); }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if ($("#drawer").classList.contains("open")) closeCart();
    else if ($("#chat").classList.contains("open")) closeChat();
    else if (mnav.classList.contains("open")) setMnav(false);
  });

  /* ======================================================================
     ArrierIA · chat
     ====================================================================== */
  const AI = "ArrierIA";
  const chat = $("#chat"), log = $("#chatlog");
  let msgs = store.get("arriero_chat", [], true);
  let aiState = store.get("arriero_ai_state", null, true);
  let busy = false, chatLastFocus = null, curCard = null;
  function aiStatePayload() {
    const s = aiState || {};
    s.cart = { ...cart };
    s.history = history().map((h, i) => ({ id: i, at: h.at, branch: h.branch, service: h.service, cart: h.cart, track: h.track }));
    return s;
  }
  function openChat() {
    chatLastFocus = document.activeElement;
    chat.classList.add("open"); chat.setAttribute("aria-hidden", "false"); document.body.classList.add("chat-open");
    if (!log.children.length) bootChat();
    setTimeout(() => $("#chatin").focus(), 80); updateMbar(); requestWake(false);
  }
  function closeChat() {
    chat.classList.remove("open"); chat.setAttribute("aria-hidden", "true"); document.body.classList.remove("chat-open");
    stopVoice(); if (chatLastFocus) chatLastFocus.focus(); updateMbar();
  }
  $("#chatclose").addEventListener("click", closeChat);
  function md(s) {
    const lines = esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").split(/\n/);
    let out = "", inList = false;
    for (const l of lines) {
      const m = l.match(/^\s*(?:[-•*]|\d+\.)\s+(.*)/);
      if (m) { if (!inList) { out += "<ul>"; inList = true; } out += "<li>" + m[1] + "</li>"; continue; }
      if (inList) { out += "</ul>"; inList = false; }
      if (l.trim()) out += "<p>" + l + "</p>";
    }
    return out + (inList ? "</ul>" : "");
  }
  function addMsg(who, text) {
    const d = document.createElement("div"); d.className = "msg msg--" + who; d.innerHTML = md(text);
    log.appendChild(d); log.scrollTop = log.scrollHeight; return d;
  }
  function addChips(opts) {
    if (!opts || !opts.length) return;
    const d = document.createElement("div"); d.className = "qr";
    d.innerHTML = opts.slice(0, 4).map((o) => `<button type="button">${esc(o)}</button>`).join("");
    d.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { d.remove(); send(b.textContent); } });
    log.appendChild(d); log.scrollTop = log.scrollHeight;
  }
  function bootChat() {
    if (msgs.length) msgs.slice(-20).forEach((m) => addMsg(m.role === "user" ? "me" : "bot", m.content));
    else addMsg("bot", "¡Hola! Soy **" + AI + "**, el asistente de El Arriero. Te ayudo a reservar tu mesa, armar tu pedido o elegir un corte.");
    const starters = ["¿Qué me recomendás?", "Quiero reservar", "¿Están abiertos?", "Opciones sin carne"];
    if (history().length) starters.unshift("🥩 Lo de siempre");
    addChips(starters.slice(0, 4));
  }
  function safeWa(u) { return typeof u === "string" && u.startsWith("https://wa.me/") ? u : null; }
  function safeTrack(u) {
    if (typeof u !== "string") return null;
    try { const x = new URL(u, location.origin); return x.pathname.replace(/\/?$/, "/") === (CFG.trackPath || "/seguimiento/") && /^[0-9a-f-]{36}$/i.test(x.searchParams.get("t") || "") ? x.href : null; } catch (_) { return null; }
  }
  function cardCart(c) {
    const lines = Object.entries(c || {}).filter(([id]) => CAT[id]);
    const tot = lines.reduce((s, [id, q]) => s + unit(CAT[id]) * q, 0);
    const html = `<h4>Tu pedido</h4>${lines.length ? `<ul>${lines.map(([id, q]) => `<li><span>${q}× ${esc(CAT[id].name)}</span><span>${money(unit(CAT[id]) * q)}</span></li>`).join("")}<li class="tot"><span>Total</span><span>${money(tot)}</span></li></ul>` : "<p style='margin:0'>Vacío</p>"}`;
    if (curCard) curCard.innerHTML = html;
    else { curCard = document.createElement("div"); curCard.className = "ccard"; curCard.innerHTML = html; log.appendChild(curCard); }
  }
  function handleEvent(ev, ctx) {
    switch (ev.type) {
      case "text":
        if (!ctx.bubble) { ctx.typing && ctx.typing.remove(); ctx.typing = null; ctx.bubble = addMsg("bot", ""); ctx.text = ""; }
        ctx.text += ev.text; ctx.bubble.innerHTML = md(ctx.text); break;
      case "cart":
        cart = {}; for (const [id, q] of Object.entries(ev.cart || {})) if (CAT[id]) cart[id] = Math.min(50, Math.max(1, q | 0));
        saveCart(); cardCart(ev.cart); { const c = $("#cartcount"); c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump"); } break;
      case "options": ctx.options = ev.options; break;
      case "readback": {
        const d = document.createElement("div"); d.className = "ccard ccard--receipt"; d.innerHTML = "<h4>Revisá tu pedido</h4>" + esc(ev.summary).replace(/\n/g, "<br>");
        log.appendChild(d); ctx.options = ["Sí, confirmo", "Cambiar algo"]; break; }
      case "location": {
        const d = document.createElement("div"); d.className = "qr";
        d.innerHTML = `<button type="button">📍 Compartir mi ubicación</button>`;
        d.addEventListener("click", () => {
          if (!navigator.geolocation) return send("No puedo compartir ubicación");
          navigator.geolocation.getCurrentPosition((p) => { aiState = aiState || {}; aiState.pin = { lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }; d.remove(); send("📍 Ubicación compartida"); },
            () => { d.remove(); send("No pude compartir la ubicación"); }, { timeout: 10000 });
        });
        log.appendChild(d); break; }
      case "order": {
        const wa = safeWa(ev.url); const tr = safeTrack(ev.track);
        const d = document.createElement("div"); d.className = "ccard ccard--order";
        d.innerHTML = `<h4>Pedido ${esc(ev.id || "")} listo</h4><p style="margin:0">Total ${money(ev.total || 0)} · ${esc(ev.branch || "")}</p>
          ${wa ? `<a class="btn btn--whatsapp btn--block" href="${esc(wa)}" target="_blank" rel="noopener">${icon("wa")}Enviar por WhatsApp</a>` : ""}
          ${tr ? `<a class="btn btn--accent btn--block" href="${esc(tr)}">📍 Seguir mi pedido</a>` : ""}`;
        log.appendChild(d);
        if (ev.entry) saveHistory(ev.entry);
        break; }
      case "track": { const tr = safeTrack(ev.url); if (tr) { const d = document.createElement("div"); d.className = "qr"; d.innerHTML = `<a class="btn btn--accent btn--sm" href="${esc(tr)}">📍 Seguir mi pedido ${esc(ev.code || "")}</a>`; log.appendChild(d); } break; }
      case "handoff": { const wa = safeWa(ev.url); if (wa) { const d = document.createElement("div"); d.className = "qr"; d.innerHTML = `<a class="btn btn--whatsapp btn--sm" href="${esc(wa)}" target="_blank" rel="noopener">${icon("wa")}Hablar con ${esc(ev.to || "una persona")}</a>`; log.appendChild(d); } break; }
      case "state": aiState = ev.state; store.set("arriero_ai_state", aiState, true); break;
      case "error": ctx.err = ev.kind || "error"; break;
    }
    log.scrollTop = log.scrollHeight;
  }
  function errorMsg(kind) {
    const links = "\n\nMientras tanto: mirá **la carta** o reservá por **WhatsApp**.";
    if (kind === "not_configured" || kind === 503 || kind === 404 || kind === 501 || kind === 405) return "¡Estoy preparándome! 🛠️ Muy pronto vas a poder reservar y pedir conmigo." + links;
    if (kind === 429 || kind === "rate_limited") return "Uy, muchas preguntas seguidas 😅 Esperá un minuto y seguimos." + links;
    if (kind === "network") return "Se cortó la conexión. Probá de nuevo en un ratito." + links;
    return "Algo salió mal de mi lado. Probá de nuevo." + links;
  }
  async function send(text, channel) {
    text = String(text || "").trim().slice(0, 1200);
    if (!text || busy) return;
    busy = true; curCard = null;
    $$(".qr", log).forEach((q) => { if (!q.querySelector("a")) q.remove(); });
    addMsg("me", text); msgs.push({ role: "user", content: text });
    const ctx = { typing: null, bubble: null, text: "", options: null, err: null };
    ctx.typing = document.createElement("div"); ctx.typing.className = "msg msg--bot"; ctx.typing.innerHTML = '<span class="typing" aria-label="Escribiendo"><i></i><i></i><i></i></span>';
    log.appendChild(ctx.typing); log.scrollTop = log.scrollHeight;
    if (channel === "voice") setVoice("thinking");
    try {
      const r = await fetch("/api/arrieria", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: msgs.slice(-16), state: aiStatePayload(), channel: channel || "text" }) });
      if (!r.ok || !r.body) {
        let kind = r.status; try { const j = await r.json(); if (j && j.error) kind = j.error; } catch (_) {}
        throw { kind };
      }
      const reader = r.body.getReader(), dec = new TextDecoder(); let buf = "";
      for (;;) {
        const { value, done } = await reader.read(); if (done) break;
        buf += dec.decode(value, { stream: true }); let i;
        while ((i = buf.indexOf("\n")) >= 0) { const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (line) { try { handleEvent(JSON.parse(line), ctx); } catch (_) {} } }
      }
      if (buf.trim()) { try { handleEvent(JSON.parse(buf), ctx); } catch (_) {} }
      if (ctx.err) throw { kind: ctx.err };
      if (ctx.typing) ctx.typing.remove();
      if (ctx.text) msgs.push({ role: "assistant", content: ctx.text });
      else msgs.pop();
      addChips(ctx.options);
      if (channel === "voice" && ctx.text) speak(ctx.text); else if (channel === "voice") setVoice("idle");
    } catch (e) {
      if (ctx.typing) ctx.typing.remove();
      msgs.pop();
      const kind = e && e.kind != null ? e.kind : "network";
      addMsg("bot", errorMsg(e instanceof TypeError ? "network" : kind));
      if (channel === "voice") setVoice("idle");
    } finally {
      msgs = msgs.slice(-20); store.set("arriero_chat", msgs, true); busy = false;
    }
  }
  $("#chatform").addEventListener("submit", (e) => { e.preventDefault(); const i = $("#chatin"); const v = i.value; i.value = ""; send(v); });

  /* ---------------- voz (Web Speech API) ---------------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, listening = false, wake = null;
  const mic = $("#micbtn");
  function setVoice(st) {
    mic.dataset.state = st;
    $("#voicest").textContent = { idle: "Tocá el micro y hablá", listening: "Escuchando…", thinking: "Pensando…", speaking: "Hablando… tocá para interrumpir" }[st];
  }
  async function requestWake(on) {
    try { if (on && "wakeLock" in navigator && !wake) wake = await navigator.wakeLock.request("screen"); else if (!on && wake) { await wake.release(); wake = null; } } catch (_) {}
  }
  function stopVoice() { try { rec && rec.abort(); } catch (_) {} listening = false; if (window.speechSynthesis) speechSynthesis.cancel(); setVoice("idle"); requestWake(false); }
  function listen() {
    if (!SR) return;
    if (window.speechSynthesis) speechSynthesis.cancel();
    rec = new SR(); rec.lang = "es-BO"; rec.interimResults = true; rec.maxAlternatives = 1;
    let final = "";
    rec.onresult = (e) => { let t = ""; for (const r of e.results) { t += r[0].transcript; if (r.isFinal) final = t; } $("#chatin").value = t; };
    rec.onerror = (e) => { listening = false; setVoice("idle"); if (e.error === "not-allowed" || e.error === "service-not-allowed") addMsg("bot", "No tengo permiso para usar el micrófono. Podés escribirme igual 🙂"); else if (e.error === "language-not-supported") { rec.lang = "es-ES"; } };
    rec.onend = () => { listening = false; const t = (final || $("#chatin").value).trim(); $("#chatin").value = ""; if (t) send(t, "voice"); else setVoice("idle"); };
    try { rec.start(); listening = true; setVoice("listening"); requestWake(true); } catch (_) { setVoice("idle"); }
  }
  function speakable(t) {
    return t.replace(/\*\*/g, "").replace(/https?:\S+/g, "").replace(/Bs\.?\s?(\d+(?:[.,]\d+)?)/g, "$1 bolivianos")
      .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "").replace(/^[-•]\s*/gm, "").trim();
  }
  function bestVoice() {
    const vs = speechSynthesis.getVoices();
    return vs.find((v) => /es[-_]BO/i.test(v.lang)) || vs.find((v) => /es[-_](419|AR|MX|US|PE|CL|CO)/i.test(v.lang)) || vs.find((v) => /^es/i.test(v.lang));
  }
  function speak(t) {
    if (!window.speechSynthesis) { setVoice("idle"); return; }
    const u = new SpeechSynthesisUtterance(speakable(t)); u.lang = "es-BO"; const v = bestVoice(); if (v) u.voice = v; u.rate = 1.04;
    u.onend = () => { setVoice("idle"); if ($("#handsfree").checked && chat.classList.contains("open")) listen(); else requestWake(false); };
    u.onerror = () => setVoice("idle");
    setVoice("speaking"); speechSynthesis.speak(u);
  }
  if (SR) {
    mic.hidden = false; $("#voicebar").hidden = false;
    mic.addEventListener("click", () => {
      if (mic.dataset.state === "speaking") { speechSynthesis.cancel(); listen(); return; }
      if (listening) { try { rec.stop(); } catch (_) {} return; }
      listen();
    });
  }

  /* ---------------- init ---------------- */
  function tick() { setLive(); renderOB(); renderVisit(); buildTicker(); }
  buildTicker(); setLive(); renderOB(); renderDiscover(); renderResFacts();
  renderMenu(); renderAddons(); renderFeatured(); renderBar(); renderGallery(); renderReels(); renderVacada();
  renderVisit(); renderStory(); renderSister(); renderFeed(); renderFooter(); railButtons(); inviewVideos();
  renderCart(); renderFunnel(); reveal(); onScroll();
  setInterval(tick, 60000);
  addEventListener("resize", updateMbar);
})();
