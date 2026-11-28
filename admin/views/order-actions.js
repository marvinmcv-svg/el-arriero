// Detalle de pedido (drawer): línea de tiempo, cliente, pago, repartidor, notas, volver atrás, cancelar, WhatsApp, link de seguimiento
import { sb, S, esc, money, time, dateTime, STATUS, CHANNEL, SERVICE, PAY, PAYST, FLOW, NEXT_LABEL, nextStatus, drawer, modal, closeOverlay,
  toast, errMsg, isRole, phoneLocal, storeName, trackUrl, waLink, loading } from "../lib.js";

export async function setStatus(order, status, note, reason) {
  const { error } = await sb.rpc("set_order_status", { p_order: order.id, p_status: status, p_note: note || null, p_cancel_reason: reason || null });
  if (error) { toast(errMsg(error), "bad"); return false; }
  toast(STATUS[status] + " · " + order.code, "ok"); return true;
}

export async function openOrder(id, onChange) {
  const p = drawer(loading());
  const [{ data: o, error }, { data: items }, { data: evs }] = await Promise.all([
    sb.from("orders").select("*").eq("id", id).single(),
    sb.from("order_items").select("*").eq("order_id", id),
    sb.from("order_events").select("*").eq("order_id", id).order("created_at"),
  ]);
  if (error || !o) { p.innerHTML = `<p class="err">${esc(errMsg(error))}</p>`; return; }
  const riders = isRole("owner", "admin", "manager", "cashier")
    ? ((await sb.from("staff").select("user_id, full_name").eq("role", "rider").eq("active", true).eq("store_id", o.store_id)).data || []) : [];
  const mgr = isRole("owner", "admin", "manager"), canEdit = !isRole("kitchen");
  const nx = nextStatus(o);
  const flow = FLOW[o.service] || FLOW.pickup;
  const maps = o.lat != null ? `https://www.google.com/maps?q=${o.lat},${o.lng}` : o.address ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(o.address + ", Santa Cruz de la Sierra") : null;
  p.innerHTML = `
    <div class="dh"><div><small>${esc(storeName(o.store_id))} · Nº ${esc(o.order_no || "—")}</small><h2>${esc(o.code)}</h2>
      <span class="st st--${o.status}">${esc(STATUS[o.status])}</span> <span class="chip">${esc(SERVICE[o.service])}</span> <span class="chip">${esc(CHANNEL[o.channel])}</span>
      ${o.possible_duplicate ? '<span class="chip chip--warn">⚠ posible duplicado</span>' : ""}</div>
      <button class="xbtn" data-close aria-label="Cerrar">✕</button></div>
    ${nx && isAllowedNext(o, nx) ? `<button class="btn btn--primary btn--block btn--lg" id="d-next">${esc(NEXT_LABEL[o.status] || STATUS[nx])}</button>` : ""}
    <h3>Línea de tiempo</h3>
    <ol class="tline">${(evs || []).map((e) => `<li><b>${esc(STATUS[e.status])}</b><time>${esc(dateTime(e.created_at))}</time>${e.note ? `<span>${esc(e.note)}</span>` : ""}</li>`).join("")}</ol>
    <h3>Cliente</h3>
    <p><b>${esc(o.customer_name)}</b>${o.customer_phone ? " · " + esc(phoneLocal(o.customer_phone)) : ""}${o.scheduled_for ? `<br>Programado: <b>${esc(time(o.scheduled_for))}</b>` : ""}</p>
    ${o.address || maps ? `<p>${esc(o.address || "Ubicación compartida")}${o.reference ? "<br><small>" + esc(o.reference) + "</small>" : ""}${maps ? `<br><a href="${esc(maps)}" target="_blank" rel="noopener">Abrir en Maps ↗</a>` : ""}</p>` : ""}
    <h3>Pedido</h3>
    <ul class="lines">${(items || []).map((i) => `<li><span>${i.qty}× ${esc(i.name)}</span><b>${money(i.line_total)}</b></li>`).join("")}
      ${+o.delivery_fee ? `<li><span>Envío</span><b>${money(o.delivery_fee)}</b></li>` : ""}${+o.discount ? `<li><span>Descuento</span><b>− ${money(o.discount)}</b></li>` : ""}
      <li class="tot"><span>Total</span><b>${money(o.total)}</b></li></ul>
    ${o.notes ? `<p class="note">📝 ${esc(o.notes)}</p>` : ""}
    ${canEdit ? `<h3>Pago y entrega</h3>
    <div class="grid2">
      <label>Medio de pago<select class="input" id="d-pay"><option value="">—</option>${Object.entries(PAY).map(([k, v]) => `<option value="${k}" ${o.payment_method === k ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      <label>Estado del pago<select class="input" id="d-payst">${Object.entries(PAYST).map(([k, v]) => `<option value="${k}" ${o.payment_status === k ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      ${o.service === "delivery" ? `<label>Repartidor<select class="input" id="d-rider"><option value="">—</option>${riders.map((r) => `<option value="${r.user_id}" ${o.rider_id === r.user_id ? "selected" : ""}>${esc(r.full_name)}</option>`).join("")}</select></label>` : ""}
      <label>Descuento (Bs)<input class="input" id="d-disc" type="number" min="0" step="1" value="${esc(+o.discount || 0)}" ${mgr ? "" : "disabled"}></label>
    </div>
    <label>Notas internas<textarea class="input" id="d-notes" rows="2">${esc(o.notes || "")}</textarea></label>
    <button class="btn btn--dark" id="d-save">Guardar cambios</button>` : ""}
    <h3>Acciones</h3>
    <div class="actions actions--wrap">
      ${o.customer_phone ? `<a class="btn btn--wa" target="_blank" rel="noopener" href="${esc(waLink(o.customer_phone, "¡Hola " + o.customer_name.split(" ")[0] + "! Te escribimos de El Arriero por tu pedido " + o.code + "."))}">WhatsApp al cliente</a>` : ""}
      <button class="btn btn--ghost" id="d-copy">Copiar link de seguimiento</button>
      ${mgr && o.status !== "new" && o.status !== "cancelled" ? `<button class="btn btn--ghost" id="d-recall">Volver un paso atrás</button>` : ""}
      ${mgr && ["delivered", "cancelled"].includes(o.status) ? `<button class="btn btn--ghost" id="d-reopen">Reabrir</button>` : ""}
      ${!isRole("kitchen", "rider") && o.status !== "cancelled" && o.status !== "delivered" ? `<button class="btn btn--danger" id="d-cancel">Cancelar pedido</button>` : ""}
    </div>`;
  const done = async (ok) => { if (ok) { closeOverlay(); onChange && onChange(); } };
  const q = (s) => p.querySelector(s);
  if (q("#d-next")) q("#d-next").onclick = async () => done(await setStatus(o, nx));
  if (q("#d-save")) q("#d-save").onclick = async () => {
    const patch = { payment_method: q("#d-pay").value || null, payment_status: q("#d-payst").value, notes: q("#d-notes").value.trim() || null };
    if (q("#d-rider")) patch.rider_id = q("#d-rider").value || null;
    if (mgr) patch.discount = Math.max(0, +q("#d-disc").value || 0);
    const { error: e } = await sb.from("orders").update(patch).eq("id", o.id);
    if (e) toast(errMsg(e), "bad"); else { toast("Guardado", "ok"); done(true); }
  };
  q("#d-copy").onclick = async () => { try { await navigator.clipboard.writeText(trackUrl(o.tracking_token)); toast("Link copiado", "ok"); } catch (_) { prompt("Link de seguimiento:", trackUrl(o.tracking_token)); } };
  if (q("#d-recall")) q("#d-recall").onclick = async () => { const i = flow.indexOf(o.status); if (i > 0) done(await setStatus(o, flow[i - 1], "Volvió un paso atrás")); };
  if (q("#d-reopen")) q("#d-reopen").onclick = async () => done(await setStatus(o, "confirmed", "Reabierto"));
  if (q("#d-cancel")) q("#d-cancel").onclick = () => cancelDialog(o, () => onChange && onChange());
}

function isAllowedNext(o, nx) {
  if (isRole("kitchen")) return ["confirmed", "preparing", "grilling", "ready"].includes(nx);
  if (isRole("rider")) return ["out_for_delivery", "delivered"].includes(nx);
  return true;
}

export function cancelDialog(o, after) {
  const p = modal(`<h3>Cancelar ${esc(o.code)}</h3>
    <label>Motivo<select class="input" id="c-reason"><option value="">Elegí un motivo…</option>${S.reasons.map((r) => `<option value="${esc(r.code)}">${esc(r.label)}</option>`).join("")}</select></label>
    <label>Nota<textarea class="input" id="c-note" rows="2" placeholder="Obligatoria para 'Otro motivo'"></textarea></label>
    <div class="actions"><button class="btn btn--ghost" data-close>Volver</button><button class="btn btn--danger" id="c-ok">Cancelar pedido</button></div>`);
  p.querySelector("#c-ok").onclick = async () => {
    const reason = p.querySelector("#c-reason").value; if (!reason) return toast("Elegí un motivo.", "bad");
    if (await setStatus(o, "cancelled", p.querySelector("#c-note").value.trim(), reason)) { closeOverlay(); after && after(); }
  };
}
