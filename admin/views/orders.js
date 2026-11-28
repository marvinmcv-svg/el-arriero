// Pedidos: tablero en vivo por sucursal (columnas por estado), beep, badge, título, notificaciones, realtime + refetch + sondeo de seguridad
import { sb, S, esc, money, time, ago, STATUS, CHANNEL, SERVICE, NEXT_LABEL, nextStatus, isRole, isAdmin, storeSelect, beep, toast, today, addDays, empty } from "../lib.js";
import { openOrder, setStatus } from "./order-actions.js";

const COLS = [
  { k: "new", t: "Nuevos" }, { k: "confirmed", t: "Confirmados" }, { k: "preparing", t: "Preparación" }, { k: "grilling", t: "En la parrilla" },
  { k: "ready", t: "Listos" }, { k: "out_for_delivery", t: "En camino" },
];
const OPEN = COLS.map((c) => c.k);

export async function render(el) {
  let store = isAdmin() ? (S.storeFilter || "") : S.me.store_id;
  let orders = [], items = {}, known = null, highlight = new Set(), showDone = false;
  el.innerHTML = `<header class="vh"><div><h1>Pedidos</h1><p class="muted" id="o-sub"></p></div>
    <div class="vh__tools">${storeSelect("o-store", store, true)}<label class="switchl"><input type="checkbox" id="o-done"> Cerrados de hoy</label>
    <button class="btn btn--ghost btn--sm" id="o-sound">🔔 Activar sonido</button></div></header>
    <div class="board" id="board"></div>`;
  const board = el.querySelector("#board");
  const sel = el.querySelector("#o-store");
  if (sel) sel.onchange = () => { store = sel.value; if (isAdmin()) { S.storeFilter = store; localStorage.setItem("adm_store", store); } known = null; load(); };
  el.querySelector("#o-done").onchange = (e) => { showDone = e.target.checked; paint(); };
  el.querySelector("#o-sound").onclick = (e) => { beep(); e.target.textContent = "🔔 Sonido activo"; if ("Notification" in window && Notification.permission === "default") Notification.requestPermission(); };

  async function load() {
    let q = sb.from("orders").select("id, code, order_no, status, service, channel, store_id, customer_name, scheduled_for, total, created_at, possible_duplicate, notes")
      .gte("business_day", addDays(today(), -1)).order("created_at", { ascending: true }).limit(300);
    if (store) q = q.eq("store_id", store);
    const { data, error } = await q;
    if (error) return toast(error.message, "bad");
    const fresh = (data || []).filter((o) => o.status === "new" && known && !known.has(o.id));
    if (fresh.length) {
      beep(); fresh.forEach((o) => highlight.add(o.id));
      setTimeout(() => { fresh.forEach((o) => highlight.delete(o.id)); paint(); }, 15000);
      if (document.hidden && "Notification" in window && Notification.permission === "granted") new Notification("Nuevo pedido " + fresh[0].code, { body: fresh[0].customer_name + " · " + money(fresh[0].total), icon: "/assets/brand/icon-192.png" });
    }
    known = new Set((data || []).map((o) => o.id));
    orders = data || [];
    const ids = orders.filter((o) => OPEN.includes(o.status) || showDone).map((o) => o.id);
    items = {};
    if (ids.length) {
      const { data: its } = await sb.from("order_items").select("order_id, name, qty").in("order_id", ids.slice(0, 200));
      (its || []).forEach((i) => (items[i.order_id] = items[i.order_id] || []).push(i));
    }
    paint();
  }
  function card(o) {
    const age = (Date.now() - new Date(o.created_at)) / 60000;
    const ageCls = o.status === "delivered" || o.status === "cancelled" ? "" : age < 10 ? "ok" : age < 20 ? "warn" : "bad";
    const nx = nextStatus(o);
    const canNext = nx && (!isRole("kitchen") || ["confirmed", "preparing", "grilling", "ready"].includes(nx)) && (!isRole("rider") || ["out_for_delivery", "delivered"].includes(nx));
    return `<article class="ocard ${highlight.has(o.id) ? "ocard--new" : ""}" data-id="${o.id}" tabindex="0">
      <div class="ocard__top"><b>#${esc(o.order_no || "—")} · ${esc(o.code)}</b><span class="age age--${ageCls}">${esc(ago(o.created_at))}</span></div>
      <div class="ocard__meta"><span class="chip">${esc(SERVICE[o.service])}</span><span class="chip">${esc(CHANNEL[o.channel])}</span>
        ${o.scheduled_for ? `<span class="chip chip--sch">⏰ ${esc(time(o.scheduled_for))}</span>` : ""}${o.possible_duplicate ? '<span class="chip chip--warn">⚠ duplicado?</span>' : ""}</div>
      <p class="ocard__who">${esc(o.customer_name)}</p>
      <ul class="ocard__items">${(items[o.id] || []).map((i) => `<li>${i.qty}× ${esc(i.name)}</li>`).join("")}</ul>
      ${o.notes ? `<p class="ocard__note">📝 ${esc(o.notes)}</p>` : ""}
      <div class="ocard__foot"><b>${money(o.total)}</b>${canNext ? `<button class="btn btn--primary btn--sm" data-next="${o.id}">${esc(NEXT_LABEL[o.status] || STATUS[nx])}</button>` : ""}</div>
    </article>`;
  }
  function paint() {
    const open = orders.filter((o) => OPEN.includes(o.status));
    const nNew = open.filter((o) => o.status === "new").length;
    document.title = (nNew ? `(${nNew}) ` : "") + "Pedidos · El Arriero";
    const b = document.getElementById("navbadge"); if (b) { b.hidden = !nNew; b.textContent = nNew; }
    el.querySelector("#o-sub").textContent = `${open.length} en curso · ${nNew} nuevos · ${store ? (S.stores.find((s) => s.id === store) || {}).name : "todas las sucursales"}`;
    const cols = COLS.filter((c) => c.k !== "out_for_delivery" || orders.some((o) => o.service === "delivery"));
    const doneToday = orders.filter((o) => ["delivered", "cancelled"].includes(o.status) && o.created_at >= addDays(today(), 0));
    board.innerHTML = cols.map((c) => { const list = open.filter((o) => o.status === c.k);
      return `<section class="col"><h2>${esc(c.t)} <span>${list.length}</span></h2>${list.map(card).join("") || '<p class="colempty">—</p>'}</section>`; }).join("")
      + (showDone ? `<section class="col col--done"><h2>Cerrados hoy <span>${doneToday.length}</span></h2>${doneToday.map(card).join("") || '<p class="colempty">—</p>'}</section>` : "");
    if (!orders.length && !showDone) board.insertAdjacentHTML("afterbegin", `<div class="col col--full">${empty("No hay pedidos todavía. Cuando entre uno, suena 🔔")}</div>`);
  }
  board.addEventListener("click", async (e) => {
    const nb = e.target.closest("[data-next]");
    if (nb) { e.stopPropagation(); nb.disabled = true; const o = orders.find((x) => x.id === nb.dataset.next); if (o && await setStatus(o, nextStatus(o))) load(); else nb.disabled = false; return; }
    const c = e.target.closest(".ocard"); if (c) openOrder(c.dataset.id, load);
  });
  board.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.classList.contains("ocard")) openOrder(e.target.dataset.id, load); });

  await load();
  let deb = null; const soon = () => { clearTimeout(deb); deb = setTimeout(load, 400); };
  const ch = sb.channel("orders-board")
    .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, soon)   // RLS ya limita a las sucursales propias
    .subscribe((st) => { if (st === "SUBSCRIBED") soon(); });
  const poll = setInterval(load, 60000);
  const tick = setInterval(paint, 30000);   // refresca los cronómetros
  const vis = () => { if (!document.hidden) load(); };
  document.addEventListener("visibilitychange", vis); addEventListener("online", vis);
  return () => { clearInterval(poll); clearInterval(tick); clearTimeout(deb); document.removeEventListener("visibilitychange", vis); removeEventListener("online", vis); sb.removeChannel(ch); document.title = "El Arriero"; };
}
