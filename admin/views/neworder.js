// Nuevo pedido manual (teléfono, en el local, WhatsApp): busca cliente por teléfono, carta con buscador, place_order (precio del servidor)
import { sb, S, esc, money, CHANNEL, SERVICE, PAY, storeSelect, toast, errMsg, isAdmin } from "../lib.js";
import { openOrder } from "./order-actions.js";

const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export async function render(el) {
  const cart = {}; let found = null;
  const menu = S.menu.filter((m) => m.active);
  const storeDef = isAdmin() ? (S.storeFilter || (S.stores[0] || {}).id) : S.me.store_id;
  el.innerHTML = `<header class="vh"><div><h1>Nuevo pedido</h1><p class="muted">El precio lo calcula el sistema con la carta vigente.</p></div></header>
  <div class="neworder">
    <section class="panel">
      <h2>Cliente</h2>
      <div class="grid2">
        <label>Teléfono<input class="input" id="n-phone" inputmode="tel" placeholder="7xxxxxxx" maxlength="16"></label>
        <label>Nombre<input class="input" id="n-name" maxlength="80"></label>
      </div>
      <p class="muted" id="n-found"></p>
      <div class="grid2">
        <label>Canal<select class="input" id="n-channel">${["phone", "walk_in", "whatsapp"].map((c) => `<option value="${c}">${esc(CHANNEL[c])}</option>`).join("")}</select></label>
        <label>Servicio<select class="input" id="n-service">${["pickup", "dine_in", "delivery"].map((c) => `<option value="${c}">${esc(SERVICE[c])}</option>`).join("")}</select></label>
        <label>Sucursal${storeSelect("n-store", storeDef, false)}</label>
        <label>Para las (opcional)<input class="input" id="n-when" type="time" step="300"></label>
        <label>Pago<select class="input" id="n-pay"><option value="">—</option>${Object.entries(PAY).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
      </div>
      <div id="n-addr" hidden class="grid2"><label>Dirección<input class="input" id="n-address" maxlength="300"></label><label>Referencia<input class="input" id="n-ref" maxlength="300"></label></div>
      <label>Nota<textarea class="input" id="n-notes" rows="2" maxlength="500"></textarea></label>
    </section>
    <section class="panel">
      <h2>Carta</h2>
      <input class="input" id="n-search" type="search" placeholder="Buscar plato…">
      <div class="picklist" id="n-list"></div>
    </section>
    <section class="panel panel--sticky">
      <h2>Pedido</h2>
      <ul class="lines" id="n-cart"></ul>
      <button class="btn btn--primary btn--block btn--lg" id="n-go" disabled>Crear pedido</button>
    </section>
  </div>`;
  const $ = (s) => el.querySelector(s);
  function list(q) {
    const n = norm(q);
    $("#n-list").innerHTML = menu.filter((m) => !n || norm(m.name + " " + (m.description || "")).includes(n)).slice(0, 60).map((m) =>
      `<button class="pick" data-add="${esc(m.id)}"><span>${esc(m.name)}</span><b>${money(m.price)}</b></button>`).join("") || `<p class="muted">Sin resultados.</p>`;
  }
  function paintCart() {
    const ids = Object.keys(cart);
    const tot = ids.reduce((s, id) => s + (menu.find((m) => m.id === id) || {}).price * cart[id], 0);
    $("#n-cart").innerHTML = ids.map((id) => { const m = menu.find((x) => x.id === id);
      return `<li><span>${esc(m.name)}</span><span class="qty"><button data-q="${id}" data-d="-1" aria-label="Menos">−</button>${cart[id]}<button data-q="${id}" data-d="1" aria-label="Más">+</button></span><b>${money(m.price * cart[id])}</b></li>`; }).join("")
      + `<li class="tot"><span>Total estimado</span><b>${money(tot)}</b></li>`;
    $("#n-go").disabled = !ids.length;
  }
  list(""); paintCart();
  $("#n-search").oninput = (e) => list(e.target.value);
  $("#n-list").onclick = (e) => { const b = e.target.closest("[data-add]"); if (b) { cart[b.dataset.add] = Math.min(50, (cart[b.dataset.add] || 0) + 1); paintCart(); } };
  $("#n-cart").onclick = (e) => { const b = e.target.closest("[data-q]"); if (!b) return; const q = (cart[b.dataset.q] || 0) + +b.dataset.d; if (q <= 0) delete cart[b.dataset.q]; else cart[b.dataset.q] = Math.min(50, q); paintCart(); };
  $("#n-service").onchange = (e) => ($("#n-addr").hidden = e.target.value !== "delivery");
  let deb;
  $("#n-phone").oninput = (e) => {
    clearTimeout(deb); const d = e.target.value.replace(/\D/g, "").replace(/^591/, "");
    if (!/^[67]\d{7}$/.test(d)) { $("#n-found").textContent = ""; found = null; return; }
    deb = setTimeout(async () => {
      const { data: c } = await sb.from("customers").select("id, name, orders_count, last_order_at, allergies, notes, blocked").eq("phone", "+591" + d).maybeSingle();
      found = c;
      if (!c) { $("#n-found").textContent = "Cliente nuevo."; return; }
      if (!$("#n-name").value) $("#n-name").value = c.name || "";
      const { data: ad } = await sb.from("customer_addresses").select("address, reference").eq("customer_id", c.id).order("last_used_at", { ascending: false }).limit(1);
      if (ad && ad[0] && !$("#n-address").value) { $("#n-address").value = ad[0].address; $("#n-ref").value = ad[0].reference || ""; }
      $("#n-found").innerHTML = `✓ ${esc(c.name || "Cliente")} · ${c.orders_count} pedidos${c.allergies ? ` · <b class="warn">Alergias: ${esc(c.allergies)}</b>` : ""}${c.blocked ? ' · <b class="warn">BLOQUEADO</b>' : ""}`;
    }, 350);
  };
  $("#n-go").onclick = async () => {
    const btn = $("#n-go"); btn.disabled = true;
    const payload = { client_ref: "adm-" + crypto.randomUUID(), channel: $("#n-channel").value, service: $("#n-service").value, store: $("#n-store").value,
      customer_name: $("#n-name").value.trim(), customer_phone: $("#n-phone").value.trim() || null, address: $("#n-address").value.trim() || null,
      reference: $("#n-ref").value.trim() || null, scheduled_for: $("#n-when").value || null, notes: $("#n-notes").value.trim() || null,
      payment_method: $("#n-pay").value || null, items: Object.entries(cart).map(([id, qty]) => ({ id, qty })) };
    const { data, error } = await sb.rpc("place_order", { payload });
    btn.disabled = false;
    if (error) return toast(errMsg(error), "bad");
    toast("Pedido " + data.code + " creado · " + money(data.total), "ok");
    const { data: o } = await sb.from("orders").select("id").eq("code", data.code).single();
    location.hash = "#/pedidos"; if (o) setTimeout(() => openOrder(o.id), 400);
  };
}
