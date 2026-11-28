// Reportes: rango + sucursal, KPIs contra metas, gráficos SVG, top platos, motivos de cancelación, CSV de pedidos
import { sb, S, esc, money, today, addDays, storeSelect, toast, errMsg, downloadCSV, isAdmin, storeName, CHANNEL, SERVICE, STATUS, loading } from "../lib.js";

const TARGETS = [
  ["avg_prep_min", "Preparación", "min", 15, "≤"], ["avg_out_door_min", "Hasta salir/listo", "min", 20, "≤"], ["avg_delivery_min", "Entrega", "min", 40, "≤"],
  ["cancelled_pct", "Cancelados", "%", 3, "<"], ["late_pct", "Tarde (> 45 min)", "%", 20, "<"],
];

function bars(rows, key, label, fmt) {
  if (!rows || !rows.length) return `<p class="muted">Sin datos.</p>`;
  // ancho chico a propósito: el SVG escala a la tarjeta y el texto queda legible
  const max = Math.max(...rows.map((r) => +r[key] || 0), 1), W = 380, bh = 22, H = rows.length * (bh + 10);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${rows.map((r, i) => {
    const w = Math.max(2, (+r[key] / max) * (W - 210)), y = i * (bh + 10);
    return `<text x="0" y="${y + 16}" class="cl">${esc(r._label)}</text><rect x="125" y="${y}" width="${w}" height="${bh}" rx="6" class="cb"/><text x="${131 + w}" y="${y + 16}" class="cv">${esc(fmt(r[key]))}</text>`; }).join("")}</svg>`;
}
function columns(rows, key, fmt) {
  if (!rows || !rows.length) return `<p class="muted">Sin datos.</p>`;
  const max = Math.max(...rows.map((r) => +r[key] || 0), 1), W = 640, H = 200, n = rows.length, bw = Math.max(6, (W - 20) / n - 6);
  return `<svg class="chart" viewBox="0 0 ${W} ${H + 24}" role="img" aria-label="Por día">${rows.map((r, i) => {
    const h = Math.max(2, (+r[key] / max) * H), x = 10 + i * ((W - 20) / n);
    return `<rect x="${x}" y="${H - h}" width="${bw}" height="${h}" rx="4" class="cb"><title>${esc(r._label)}: ${esc(fmt(r[key]))}</title></rect>${n <= 16 || i % Math.ceil(n / 12) === 0 ? `<text x="${x + bw / 2}" y="${H + 16}" class="cx">${esc(r._short)}</text>` : ""}`; }).join("")}</svg>`;
}

export async function render(el) {
  const def = isAdmin() ? "" : S.me.store_id;
  el.innerHTML = `<header class="vh"><div><h1>Reportes</h1></div><div class="vh__tools">
    <label>Desde<input class="input" type="date" id="r-from" value="${addDays(today(), -6)}"></label><label>Hasta<input class="input" type="date" id="r-to" value="${today()}"></label>
    ${storeSelect("r-store", def, true)}<button class="btn btn--dark btn--sm" id="r-go">Ver</button><button class="btn btn--ghost btn--sm" id="r-csv">CSV de pedidos</button></div></header><div id="r-body"></div>`;
  const $ = (s) => el.querySelector(s);
  async function load() {
    $("#r-body").innerHTML = loading();
    const store = $("#r-store") ? $("#r-store").value || null : def;
    const { data: r, error } = await sb.rpc("report_summary", { p_from: $("#r-from").value, p_to: $("#r-to").value, p_store: store });
    if (error) { $("#r-body").innerHTML = `<p class="err">${esc(errMsg(error))}</p>`; return; }
    const kpi = (v, t, unit, target, op) => { const ok = v == null ? null : op === "≤" ? +v <= target : +v < target;
      return `<div class="kpi ${ok == null ? "" : ok ? "kpi--ok" : "kpi--bad"}"><span>${esc(t)}</span><b>${v == null ? "—" : esc(v) + " " + unit}</b><small>meta ${op} ${target} ${unit}</small></div>`; };
    $("#r-body").innerHTML = `
      <div class="kpis"><div class="kpi"><span>Pedidos</span><b>${r.orders}</b></div><div class="kpi"><span>Ventas</span><b>${money(r.revenue)}</b></div>
        <div class="kpi"><span>Ticket promedio</span><b>${money(r.avg_ticket)}</b></div><div class="kpi"><span>Clientes</span><b>${r.customers}</b><small>${r.new_customers} nuevos</small></div></div>
      <div class="kpis">${TARGETS.map(([k, t, u, tg, op]) => kpi(r[k], t, u, tg, op)).join("")}</div>
      <div class="cards2">
        <section class="panel"><h2>Ventas por día</h2>${columns((r.by_day || []).map((d) => ({ ...d, _label: d.day, _short: String(d.day).slice(8) + "/" + String(d.day).slice(5, 7) })), "revenue", money)}</section>
        <section class="panel"><h2>Pedidos por hora</h2>${columns((r.by_hour || []).map((d) => ({ ...d, _label: d.hour + ":00", _short: d.hour + "h" })), "orders", (v) => v + " pedidos")}</section>
        <section class="panel"><h2>Por canal</h2>${bars((r.by_channel || []).map((d) => ({ ...d, _label: CHANNEL[d.channel] || d.channel })), "revenue", "Por canal", money)}</section>
        <section class="panel"><h2>Por servicio</h2>${bars((r.by_service || []).map((d) => ({ ...d, _label: SERVICE[d.service] || d.service })), "revenue", "Por servicio", money)}</section>
        ${isAdmin() ? `<section class="panel"><h2>Por sucursal</h2>${bars((r.by_store || []).map((d) => ({ ...d, _label: storeName(d.store) })), "revenue", "Por sucursal", money)}</section>` : ""}
        <section class="panel"><h2>Top platos</h2>${bars((r.top_items || []).map((d) => ({ ...d, _label: String(d.item).slice(0, 16) })), "qty", "Top platos", (v) => v + " u.")}</section>
        <section class="panel"><h2>Motivos de cancelación</h2>${(r.cancel_reasons || []).length ? `<ul class="lines">${r.cancel_reasons.map((c) => `<li><span>${esc(c.reason)}</span><b>${c.count}</b></li>`).join("")}</ul>` : `<p class="muted">Sin cancelaciones 🙌</p>`}</section>
      </div>`;
  }
  $("#r-go").onclick = load;
  $("#r-csv").onclick = async () => {
    let q = sb.from("orders").select("code, order_no, business_day, created_at, store_id, channel, service, status, customer_name, subtotal, delivery_fee, discount, total, payment_method, payment_status, cancel_reason")
      .gte("business_day", $("#r-from").value).lte("business_day", $("#r-to").value).order("created_at").limit(10000);
    const st = $("#r-store") ? $("#r-store").value : def; if (st) q = q.eq("store_id", st);
    const { data, error } = await q; if (error) return toast(errMsg(error), "bad");
    downloadCSV(`pedidos-${$("#r-from").value}-a-${$("#r-to").value}.csv`, (data || []).map((o) => ({ ...o, store_id: storeName(o.store_id), channel: CHANNEL[o.channel], service: SERVICE[o.service], status: STATUS[o.status] })));
  };
  await load();
}
