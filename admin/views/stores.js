// Sucursales: horarios por día, pausa con reanudación automática, para llevar/delivery, tiempo de preparación, costo de envío, WhatsApp, dirección
import { sb, S, esc, time, toast, errMsg, isAdmin } from "../lib.js";

const DAYS = [["1", "Lunes"], ["2", "Martes"], ["3", "Miércoles"], ["4", "Jueves"], ["5", "Viernes"], ["6", "Sábado"], ["0", "Domingo"]];

export async function render(el) {
  el.innerHTML = `<header class="vh"><div><h1>Sucursal</h1><p class="muted">Pausá pedidos en línea, ajustá horarios y tiempos.</p></div></header><div id="s-list"></div>`;
  async function load() {
    const { data } = await sb.from("stores").select("*").order("sort");
    S.stores = data || [];
    const mine = S.stores.filter((s) => isAdmin() || s.id === S.me.store_id);
    el.querySelector("#s-list").innerHTML = mine.map((s) => {
      const paused = s.is_paused && (!s.paused_until || new Date(s.paused_until) > new Date());
      return `<section class="panel" data-s="${esc(s.id)}">
        <div class="vh"><div><h2>${esc(s.name)}</h2>${paused ? `<span class="st st--cancelled">Pausada${s.paused_until ? " hasta " + esc(time(s.paused_until)) : ""}${s.pause_reason ? " · " + esc(s.pause_reason) : ""}</span>` : `<span class="st st--delivered">Recibiendo pedidos</span>`}</div>
          <div class="actions actions--wrap">${paused ? `<button class="btn btn--primary" data-resume>Reanudar ya</button>` :
            `<button class="btn btn--ghost" data-pause="15">Pausar 15 min</button><button class="btn btn--ghost" data-pause="30">30 min</button><button class="btn btn--ghost" data-pause="60">1 h</button><button class="btn btn--danger" data-pause="0">Hasta que reanude</button>`}</div></div>
        <label>Motivo de la pausa (lo ve el equipo)<input class="input" data-f="pause_reason" value="${esc(s.pause_reason || "")}" placeholder="Parrilla llena, corte de luz…"></label>
        <div class="grid3">
          <label class="switchl"><input type="checkbox" data-f="accepts_pickup" ${s.accepts_pickup ? "checked" : ""}> Para llevar</label>
          <label class="switchl"><input type="checkbox" data-f="accepts_delivery" ${s.accepts_delivery ? "checked" : ""}> Delivery</label>
          <label>Minutos de preparación<input class="input" type="number" min="1" max="240" data-f="prep_minutes" value="${esc(s.prep_minutes)}"></label>
          <label>Costo de envío (Bs, vacío = se cotiza)<input class="input" type="number" min="0" step="1" data-f="delivery_fee" value="${esc(s.delivery_fee ?? "")}"></label>
          <label>WhatsApp (con 591)<input class="input" data-f="whatsapp" value="${esc(s.whatsapp || "")}"></label>
          <label>Dirección<input class="input" data-f="address" value="${esc(s.address || "")}"></label>
        </div>
        <h3>Horarios</h3>
        <div class="hours">${DAYS.map(([d, n]) => { const h = (s.hours || {})[d] || ["", ""];
          return `<label>${n}<span class="hrow"><input class="input" type="time" data-h="${d}" data-i="0" value="${esc(h[0])}"> a <input class="input" type="time" data-h="${d}" data-i="1" value="${esc(h[1])}"></span></label>`; }).join("")}</div>
        <p class="muted">Dejá un día vacío si ese día no abren. Recordá actualizar también js/data.js para que el sitio muestre el mismo horario.</p>
        <button class="btn btn--dark" data-save>Guardar</button>
      </section>`; }).join("");
  }
  el.addEventListener("click", async (e) => {
    const sec = e.target.closest("[data-s]"); if (!sec) return;
    const id = sec.dataset.s;
    const upd = async (patch, msg) => { const { error } = await sb.from("stores").update(patch).eq("id", id); if (error) toast(errMsg(error), "bad"); else { toast(msg, "ok"); load(); } };
    const pb = e.target.closest("[data-pause]");
    if (pb) { const m = +pb.dataset.pause; return upd({ is_paused: true, paused_until: m ? new Date(Date.now() + m * 60000).toISOString() : null, pause_reason: sec.querySelector('[data-f="pause_reason"]').value.trim() || null }, "Sucursal pausada"); }
    if (e.target.closest("[data-resume]")) return upd({ is_paused: false, paused_until: null, pause_reason: null }, "Pedidos reanudados");
    if (e.target.closest("[data-save]")) {
      const f = (k) => sec.querySelector(`[data-f="${k}"]`);
      const hours = {};
      for (const [d] of DAYS) { const a = sec.querySelector(`[data-h="${d}"][data-i="0"]`).value, b = sec.querySelector(`[data-h="${d}"][data-i="1"]`).value; if (a && b) hours[d] = [a, b]; }
      const fee = f("delivery_fee").value;
      return upd({ accepts_pickup: f("accepts_pickup").checked, accepts_delivery: f("accepts_delivery").checked, prep_minutes: Math.max(1, Math.min(240, +f("prep_minutes").value || 20)),
        delivery_fee: fee === "" ? null : Math.max(0, +fee), whatsapp: f("whatsapp").value.replace(/\D/g, "") || null, address: f("address").value.trim() || null, hours }, "Guardado");
    }
  });
  await load();
}
