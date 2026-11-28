// Clientes (CRM): segmentos, búsqueda, filtros, orden, CSV y ficha editable
import { sb, S, esc, money, date, dateTime, STATUS, drawer, toast, errMsg, downloadCSV, phoneLocal, storeName, waLink, loading, empty } from "../lib.js";
import { openOrder } from "./order-actions.js";

const DAY = 86400000;
function segment(c, vipMin) {
  if (!c.orders_count) return "none";
  const since = c.last_order_at ? (Date.now() - new Date(c.last_order_at)) / DAY : 999;
  if (+c.total_spent >= vipMin) return "vip";
  if (since > 60) return "lost";
  if (c.orders_count >= 3 && since < 30) return "frequent";
  if (c.orders_count >= 2 && since >= 30) return "risk";
  if (c.orders_count === 1) return "new";
  return "occasional";
}
const SEG = { vip: "VIP", frequent: "Frecuente", risk: "En riesgo", new: "Nuevo", occasional: "Ocasional", lost: "Perdido", none: "Sin pedidos" };

export async function render(el) {
  el.innerHTML = `<header class="vh"><div><h1>Clientes</h1><p class="muted" id="c-sub"></p></div><div class="vh__tools"><button class="btn btn--ghost btn--sm" id="c-csv">Exportar CSV</button></div></header>
    <div class="filters"><input class="input" id="c-q" type="search" placeholder="Nombre o teléfono…">
      <select class="input" id="c-seg"><option value="">Todos los segmentos</option>${Object.entries(SEG).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
      <select class="input" id="c-tag"><option value="">Todas las etiquetas</option></select>
      <select class="input" id="c-store"><option value="">Cualquier sucursal</option>${S.stores.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join("")}</select>
      <label class="switchl"><input type="checkbox" id="c-opt"> Acepta marketing</label>
      <select class="input" id="c-sort"><option value="last">Último pedido</option><option value="spent">Más gasto</option><option value="orders">Más pedidos</option><option value="name">Nombre</option></select></div>
    <div id="c-list">${loading()}</div>`;
  const $ = (s) => el.querySelector(s);
  const { data, error } = await sb.from("customers").select("*").order("last_order_at", { ascending: false, nullsFirst: false }).limit(5000);
  if (error) { $("#c-list").innerHTML = `<p class="err">${esc(errMsg(error))}</p>`; return; }
  const all = data || [];
  const spent = all.map((c) => +c.total_spent).sort((a, b) => b - a);
  const vipMin = Math.max(1500, spent[Math.floor(spent.length * 0.1)] || Infinity);   // gasto ≥ Bs 1.500 o top 10 %
  all.forEach((c) => (c._seg = segment(c, vipMin)));
  const tags = [...new Set(all.flatMap((c) => c.tags || []))].sort();
  $("#c-tag").insertAdjacentHTML("beforeend", tags.map((t) => `<option>${esc(t)}</option>`).join(""));
  let view = all;
  function apply() {
    const q = $("#c-q").value.toLowerCase().trim(), sg = $("#c-seg").value, tg = $("#c-tag").value, st = $("#c-store").value, opt = $("#c-opt").checked, so = $("#c-sort").value;
    view = all.filter((c) => (!q || (c.name || "").toLowerCase().includes(q) || c.phone.includes(q)) && (!sg || c._seg === sg) && (!tg || (c.tags || []).includes(tg))
      && (!st || c.preferred_store === st) && (!opt || c.marketing_opt_in));
    const cmp = { last: (a, b) => String(b.last_order_at || "").localeCompare(String(a.last_order_at || "")), spent: (a, b) => b.total_spent - a.total_spent,
      orders: (a, b) => b.orders_count - a.orders_count, name: (a, b) => String(a.name || "").localeCompare(String(b.name || "")) }[so];
    view.sort(cmp);
    $("#c-sub").textContent = `${view.length} de ${all.length} clientes · VIP desde ${money(vipMin)}`;
    $("#c-list").innerHTML = view.length ? `<table class="tbl"><thead><tr><th>Cliente</th><th>Teléfono</th><th>Segmento</th><th class="r">Pedidos</th><th class="r">Gastado</th><th>Último</th></tr></thead><tbody>
      ${view.slice(0, 300).map((c) => `<tr data-id="${c.id}" tabindex="0"><td><b>${esc(c.name || "—")}</b>${(c.tags || []).map((t) => ` <span class="chip">${esc(t)}</span>`).join("")}</td><td>${esc(phoneLocal(c.phone))}</td>
        <td><span class="seg seg--${c._seg}">${SEG[c._seg]}</span></td><td class="r">${c.orders_count}</td><td class="r">${money(c.total_spent)}</td><td>${esc(date(c.last_order_at))}</td></tr>`).join("")}
      </tbody></table>${view.length > 300 ? `<p class="muted">Mostrando 300. Afiná la búsqueda o exportá el CSV.</p>` : ""}` : empty("No hay clientes con esos filtros.");
  }
  el.querySelectorAll(".filters input, .filters select").forEach((i) => (i.oninput = apply));
  $("#c-csv").onclick = () => downloadCSV("clientes-el-arriero.csv", view.map((c) => ({ nombre: c.name, telefono: c.phone, segmento: SEG[c._seg], pedidos: c.orders_count,
    gastado: c.total_spent, primer_pedido: c.first_order_at, ultimo_pedido: c.last_order_at, sucursal: storeName(c.preferred_store), etiquetas: (c.tags || []).join(" "),
    marketing: c.marketing_opt_in ? "sí" : "no", cumpleanos: c.birthday, nit: c.nit })));
  $("#c-list").onclick = (e) => { const tr = e.target.closest("tr[data-id]"); if (tr) profile(all.find((c) => c.id === tr.dataset.id), apply); };
  apply();
}

async function profile(c, after) {
  const p = drawer(loading());
  const [{ data: os }, { data: ads }] = await Promise.all([
    sb.from("orders").select("id, code, status, total, created_at, store_id").eq("customer_id", c.id).order("created_at", { ascending: false }).limit(50),
    sb.from("customer_addresses").select("*").eq("customer_id", c.id).order("last_used_at", { ascending: false }),
  ]);
  const ids = (os || []).map((o) => o.id);
  const { data: its } = ids.length ? await sb.from("order_items").select("name, qty").in("order_id", ids) : { data: [] };
  const fav = Object.entries((its || []).reduce((m, i) => ((m[i.name] = (m[i.name] || 0) + i.qty), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 5);
  p.innerHTML = `<div class="dh"><div><small>Cliente</small><h2>${esc(c.name || "—")}</h2><span class="muted">${esc(phoneLocal(c.phone))}</span></div><button class="xbtn" data-close aria-label="Cerrar">✕</button></div>
    <div class="kpis kpis--sm"><div class="kpi"><span>Pedidos</span><b>${c.orders_count}</b></div><div class="kpi"><span>Gastado</span><b>${money(c.total_spent)}</b></div>
      <div class="kpi"><span>Desde</span><b>${esc(date(c.first_order_at) || "—")}</b></div></div>
    <a class="btn btn--wa" target="_blank" rel="noopener" href="${esc(waLink(c.phone, "¡Hola " + (c.name || "") + "! Te escribimos de El Arriero."))}">WhatsApp</a>
    ${fav.length ? `<h3>Favoritos</h3><p>${fav.map(([n, q]) => `<span class="chip">${esc(n)} ×${q}</span>`).join(" ")}</p>` : ""}
    <h3>Datos</h3>
    <div class="grid2"><label>Nombre<input class="input" id="p-name" value="${esc(c.name || "")}"></label><label>Correo<input class="input" id="p-email" type="email" value="${esc(c.email || "")}"></label>
      <label>Cumpleaños<input class="input" id="p-bday" type="date" value="${esc(c.birthday || "")}"></label><label>Etiquetas (separadas por coma)<input class="input" id="p-tags" value="${esc((c.tags || []).join(", "))}"></label>
      <label>NIT / CI<input class="input" id="p-nit" value="${esc(c.nit || "")}"></label><label>Razón social<input class="input" id="p-rs" value="${esc(c.razon_social || "")}"></label></div>
    <label>Alergias<input class="input" id="p-all" value="${esc(c.allergies || "")}"></label>
    <label>Notas<textarea class="input" id="p-notes" rows="2">${esc(c.notes || "")}</textarea></label>
    <label class="switchl"><input type="checkbox" id="p-opt" ${c.marketing_opt_in ? "checked" : ""}> Acepta mensajes de marketing</label>
    <label class="switchl"><input type="checkbox" id="p-block" ${c.blocked ? "checked" : ""}> Bloqueado (no puede pedir en línea)</label>
    <button class="btn btn--dark" id="p-save">Guardar</button>
    ${(ads || []).length ? `<h3>Direcciones</h3><ul class="lines">${ads.map((a) => `<li><span>${esc(a.address)}${a.reference ? `<br><small>${esc(a.reference)}</small>` : ""}</span></li>`).join("")}</ul>` : ""}
    <h3>Historial</h3><ul class="lines lines--click">${(os || []).map((o) => `<li data-o="${o.id}"><span>${esc(dateTime(o.created_at))} · <b>${esc(o.code)}</b> · ${esc(STATUS[o.status])}</span><b>${money(o.total)}</b></li>`).join("") || "<li>—</li>"}</ul>`;
  const q = (s) => p.querySelector(s);
  q("#p-save").onclick = async () => {
    const patch = { name: q("#p-name").value.trim() || null, email: q("#p-email").value.trim() || null, birthday: q("#p-bday").value || null,
      tags: q("#p-tags").value.split(",").map((t) => t.trim()).filter(Boolean), nit: q("#p-nit").value.trim() || null, razon_social: q("#p-rs").value.trim() || null,
      allergies: q("#p-all").value.trim() || null, notes: q("#p-notes").value.trim() || null, marketing_opt_in: q("#p-opt").checked, blocked: q("#p-block").checked };
    if (patch.marketing_opt_in && !c.marketing_opt_in) { patch.opt_in_at = new Date().toISOString(); patch.opt_in_source = "backoffice"; }
    const { error } = await sb.from("customers").update(patch).eq("id", c.id);
    if (error) return toast(errMsg(error), "bad");
    Object.assign(c, patch); toast("Cliente guardado", "ok"); after && after();
  };
  p.querySelector(".lines--click").onclick = (e) => { const li = e.target.closest("[data-o]"); if (li) openOrder(li.dataset.o); };
}
