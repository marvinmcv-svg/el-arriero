// Auditoría: quién cambió qué y cuándo, con un antes → después legible
import { sb, esc, dateTime, loading, empty } from "../lib.js";

const ENT = { orders: "Pedido", menu_items: "Carta", stores: "Sucursal", store_item_availability: "Agotados", staff: "Equipo" };
const ACT = { insert: "creó", update: "cambió", delete: "borró" };
const SKIP = new Set(["updated_at", "created_at"]);

function diff(d) {
  if (!d) return "";
  const o = d.old || {}, n = d.new || {};
  if (!d.old) return Object.entries(n).filter(([k, v]) => v != null && !SKIP.has(k)).slice(0, 6).map(([k, v]) => `<code>${esc(k)}</code>: ${esc(JSON.stringify(v))}`).join(" · ");
  if (!d.new) return "eliminado";
  return Object.keys(n).filter((k) => !SKIP.has(k) && JSON.stringify(o[k]) !== JSON.stringify(n[k]))
    .map((k) => `<code>${esc(k)}</code>: <s>${esc(JSON.stringify(o[k]))}</s> → <b>${esc(JSON.stringify(n[k]))}</b>`).join("<br>");
}

export async function render(el) {
  el.innerHTML = `<header class="vh"><div><h1>Auditoría</h1></div><div class="vh__tools">
    <select class="input" id="au-ent"><option value="">Todo</option>${Object.entries(ENT).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
    <input class="input" type="date" id="au-day"><button class="btn btn--dark btn--sm" id="au-go">Filtrar</button></div></header><div id="au-list">${loading()}</div>`;
  const $ = (s) => el.querySelector(s);
  const { data: staff } = await sb.from("staff").select("user_id, full_name");
  const who = Object.fromEntries((staff || []).map((s) => [s.user_id, s.full_name]));
  async function load() {
    let q = sb.from("audit_log").select("*").order("created_at", { ascending: false }).limit(200);
    if ($("#au-ent").value) q = q.eq("entity", $("#au-ent").value);
    if ($("#au-day").value) q = q.gte("created_at", $("#au-day").value + "T04:00:00Z").lt("created_at", new Date(Date.parse($("#au-day").value + "T04:00:00Z") + 86400000).toISOString());
    const { data } = await q;
    $("#au-list").innerHTML = (data || []).length ? `<table class="tbl"><thead><tr><th>Cuándo</th><th>Quién</th><th>Qué</th><th>Cambio</th></tr></thead><tbody>
      ${data.map((a) => `<tr><td>${esc(dateTime(a.created_at))}</td><td>${esc(a.actor ? who[a.actor] || "Usuario" : "Sistema / cliente")}</td>
        <td>${esc(ACT[a.action] || a.action)} ${esc(ENT[a.entity] || a.entity)} <small class="muted">${esc((a.data && a.data.new && (a.data.new.code || a.data.new.name)) || a.entity_id || "")}</small></td>
        <td class="diff">${diff(a.data)}</td></tr>`).join("")}</tbody></table>` : empty("Sin movimientos con esos filtros.");
  }
  $("#au-go").onclick = load;
  await load();
}
