// Hoy: KPIs del día, conteo en vivo por estado, estado de cada sucursal y últimos pedidos
import { sb, S, esc, money, time, STATUS, CHANNEL, SERVICE, today, isAdmin, loading } from "../lib.js";
import { openOrder } from "./order-actions.js";

function storeState(s) {
  if (!s.active) return ["off", "Inactiva"];
  if (s.is_paused && (!s.paused_until || new Date(s.paused_until) > new Date())) return ["warn", "Pausada" + (s.paused_until ? " hasta " + time(s.paused_until) : "")];
  const fmt = new Intl.DateTimeFormat("en-US", { timeZone: "America/La_Paz", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  const g = (t) => fmt.find((p) => p.type === t).value;
  const d = String(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(g("weekday")));
  const h = (s.hours && s.hours[d]) || [s.open_time, s.close_time];
  const now = g("hour") + ":" + g("minute");
  if (!h[0] || !h[1]) return ["ok", "Abierta"];
  return now >= String(h[0]).slice(0, 5) && now < String(h[1]).slice(0, 5) ? ["ok", "Abierta hasta " + String(h[1]).slice(0, 5)] : ["off", "Cerrada · abre " + String(h[0]).slice(0, 5)];
}

export async function render(el) {
  el.innerHTML = `<header class="vh"><div><h1>Hoy</h1><p class="muted">${esc(new Date().toLocaleDateString("es-BO", { weekday: "long", day: "numeric", month: "long", timeZone: "America/La_Paz" }))}</p></div></header><div id="h-body">${loading()}</div>`;
  const body = el.querySelector("#h-body");
  async function load() {
    const store = isAdmin() ? null : S.me.store_id;
    let q = sb.from("orders").select("id, code, order_no, status, service, channel, store_id, customer_name, total, created_at").eq("business_day", today()).order("created_at", { ascending: false });
    if (store) q = q.eq("store_id", store);
    const [{ data: os }, { data: st }] = await Promise.all([q, sb.from("stores").select("*").order("sort")]);
    const orders = os || [], ok = orders.filter((o) => o.status !== "cancelled");
    const rev = ok.reduce((s, o) => s + +o.total, 0);
    const counts = Object.keys(STATUS).map((k) => [k, orders.filter((o) => o.status === k).length]);
    body.innerHTML = `
      <div class="kpis">
        <div class="kpi"><span>Pedidos</span><b>${orders.length}</b></div>
        <div class="kpi"><span>Ventas</span><b>${money(rev)}</b></div>
        <div class="kpi"><span>Ticket promedio</span><b>${money(ok.length ? rev / ok.length : 0)}</b></div>
        <div class="kpi"><span>Cancelados</span><b>${orders.length - ok.length}</b></div>
      </div>
      <div class="cards2">
        <section class="panel"><h2>Ahora</h2><div class="stcounts">${counts.filter(([k]) => !["delivered", "cancelled"].includes(k)).map(([k, n]) => `<a href="#/pedidos" class="stc st--${k}"><b>${n}</b>${esc(STATUS[k])}</a>`).join("")}</div></section>
        <section class="panel"><h2>Sucursales</h2><ul class="storelist">${(st || []).filter((s) => isAdmin() || s.id === S.me.store_id).map((s) => { const [c, t] = storeState(s);
          return `<li><span class="dotst dotst--${c}"></span><b>${esc(s.name)}</b><span class="muted">${esc(t)}${s.is_paused && s.pause_reason ? " · " + esc(s.pause_reason) : ""}</span></li>`; }).join("")}</ul></section>
      </div>
      <section class="panel"><h2>Últimos pedidos</h2>${orders.length ? `<table class="tbl"><thead><tr><th>Hora</th><th>Pedido</th><th>Cliente</th><th>Servicio</th><th>Canal</th><th>Estado</th><th class="r">Total</th></tr></thead><tbody>
        ${orders.slice(0, 12).map((o) => `<tr data-id="${o.id}" tabindex="0"><td>${esc(time(o.created_at))}</td><td><b>${esc(o.code)}</b></td><td>${esc(o.customer_name)}</td><td>${esc(SERVICE[o.service])}</td><td>${esc(CHANNEL[o.channel])}</td><td><span class="st st--${o.status}">${esc(STATUS[o.status])}</span></td><td class="r">${money(o.total)}</td></tr>`).join("")}
      </tbody></table>` : `<p class="muted">Todavía no hay pedidos hoy.</p>`}</section>`;
  }
  body.addEventListener("click", (e) => { const tr = e.target.closest("tr[data-id]"); if (tr) openOrder(tr.dataset.id, load); });
  await load();
  let deb; const soon = () => { clearTimeout(deb); deb = setTimeout(load, 500); };
  const ch = sb.channel("home").on("postgres_changes", { event: "*", schema: "public", table: "orders" }, soon)
    .on("postgres_changes", { event: "*", schema: "public", table: "stores" }, soon).subscribe();
  const poll = setInterval(load, 60000);
  return () => { clearInterval(poll); clearTimeout(deb); sb.removeChannel(ch); };
}
