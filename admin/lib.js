// El Arriero · backoffice · utilidades compartidas
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm";

const CFG = window.ARRIERO_CONFIG || {};
export const configured = !!(CFG.supabaseUrl && CFG.supabaseKey);
export const sb = configured ? createClient(CFG.supabaseUrl, CFG.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true } }) : null;
export const SITE = (CFG.siteUrl || location.origin).replace(/\/$/, "");
export const TRACK = CFG.trackPath || "/seguimiento/";
export const TZ = "America/La_Paz";

// estado compartido (lo llena app.js tras el login)
export const S = { user: null, me: null, stores: [], menu: [], reasons: [], storeFilter: localStorage.getItem("adm_store") || "" };

/* ---------- etiquetas ---------- */
export const ROLE = { owner: "Dueño", admin: "Administrador", manager: "Encargado", cashier: "Caja", kitchen: "Parrilla / cocina", rider: "Repartidor" };
export const STATUS = { new: "Nuevo", confirmed: "Confirmado", preparing: "En preparación", grilling: "En la parrilla", ready: "Listo", out_for_delivery: "En camino", delivered: "Entregado", cancelled: "Cancelado" };
export const NEXT_LABEL = { new: "Confirmar", confirmed: "Empezar", preparing: "A la parrilla", grilling: "¡Listo!", ready: "Entregar", out_for_delivery: "Entregado" };
export const CHANNEL = { web: "Web", arrieria: "ArrierIA", whatsapp: "WhatsApp", phone: "Teléfono", walk_in: "En el local" };
export const SERVICE = { delivery: "Delivery", pickup: "Para llevar", dine_in: "En el salón" };
export const PAY = { cash: "Efectivo", qr: "QR", card: "Tarjeta", other: "Otro" };
export const PAYST = { pending: "Pendiente", paid: "Pagado", refunded: "Devuelto" };
export const FLOW = {
  pickup: ["new", "confirmed", "preparing", "grilling", "ready", "delivered"],
  dine_in: ["new", "confirmed", "preparing", "grilling", "ready", "delivered"],
  delivery: ["new", "confirmed", "preparing", "grilling", "ready", "out_for_delivery", "delivered"],
};
export const nextStatus = (o) => { const f = FLOW[o.service] || FLOW.pickup; const i = f.indexOf(o.status); return i >= 0 && i < f.length - 1 ? f[i + 1] : null; };

/* ---------- formato ---------- */
export const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const money = (n) => "Bs " + Number(n || 0).toLocaleString("es-BO", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const time = (d) => d ? new Date(d).toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: TZ }) : "";
export const dateTime = (d) => d ? new Date(d).toLocaleString("es-BO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: TZ }) : "";
export const date = (d) => d ? new Date(d).toLocaleDateString("es-BO", { day: "2-digit", month: "short", year: "numeric", timeZone: TZ }) : "";
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
export const addDays = (ymd, n) => { const d = new Date(ymd + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const ago = (d) => { const m = Math.floor((Date.now() - new Date(d)) / 60000); return m < 1 ? "recién" : m < 60 ? m + " min" : Math.floor(m / 60) + " h " + (m % 60) + " min"; };
export const phoneLocal = (p) => String(p || "").replace(/^\+591/, "");
export const storeName = (id) => (S.stores.find((s) => s.id === id) || {}).name || id || "";
export const isRole = (...r) => S.me && r.includes(S.me.role);
export const isAdmin = () => isRole("owner", "admin");
export const myStores = () => isAdmin() ? S.stores : S.stores.filter((s) => s.id === S.me.store_id);

/* ---------- errores → frases ---------- */
const ERR = {
  not_staff: "Tu usuario no tiene acceso.", store_not_allowed: "Esa sucursal no es la tuya.", reopen_needs_manager: "Solo un encargado puede reabrir un pedido cerrado.",
  not_delivery: "Ese pedido no es delivery.", role_not_allowed: "Tu rol no puede hacer ese cambio.", recall_needs_manager: "Solo un encargado puede volver un pedido atrás.",
  cancel_reason_required: "Elegí un motivo de cancelación.", cancel_note_required: "Ese motivo necesita una nota.", cancel_needs_manager: "Con el pedido ya en preparación, cancela un encargado.",
  admin_only: "Solo dueño o administrador.", owner_only: "Solo el dueño puede hacer eso.", weak_password: "La contraseña necesita al menos 8 caracteres.",
  invalid_email: "Correo inválido.", email_taken: "Ese correo ya tiene usuario.", store_required: "Elegí una sucursal para ese rol.", cannot_demote_self: "No podés quitarte permisos a vos mismo.",
  store_paused: "La sucursal está pausada.", delivery_unavailable: "La sucursal no acepta delivery.", pickup_unavailable: "La sucursal no acepta para llevar.",
  invalid_phone: "Teléfono inválido (8 dígitos, empieza con 6 o 7).", missing_address: "Falta la dirección.", missing_name: "Falta el nombre.", rate_limited: "Demasiados pedidos seguidos desde ese número.",
  customer_blocked: "Cliente bloqueado.", empty_order: "El pedido está vacío.", store_closed: "La sucursal está cerrada a esa hora.", invalid_schedule: "Hora programada inválida.",
  "JWT expired": "Tu sesión venció. Volvé a entrar.", "Failed to fetch": "Sin conexión. Probá de nuevo.", "permission denied": "No tenés permiso para eso.",
};
export function errMsg(e) {
  const m = String((e && (e.message || e.error_description || e.error)) || e || "");
  if (m.startsWith("sold_out:")) return "Agotado: " + m.slice(9);
  if (m.startsWith("unknown_item:")) return "Plato inexistente o inactivo: " + m.slice(13);
  for (const k of Object.keys(ERR)) if (m.includes(k)) return ERR[k];
  if (/Invalid login/i.test(m)) return "Correo o contraseña incorrectos.";
  return "Algo salió mal. " + (m ? "(" + m.slice(0, 80) + ")" : "");
}

/* ---------- UI: toast, modal, drawer ---------- */
export function toast(msg, kind) {
  const t = document.getElementById("toast"); t.textContent = msg; t.className = "toast show" + (kind ? " toast--" + kind : "");
  clearTimeout(toast._t); toast._t = setTimeout(() => (t.className = "toast"), 3200);
}
let lastFocus = null;
function overlay(cls, html) {
  closeOverlay();
  lastFocus = document.activeElement;
  const wrap = document.createElement("div"); wrap.className = "ov " + cls; wrap.id = "ov";
  wrap.innerHTML = `<div class="ov__scrim" data-close></div><div class="ov__panel" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(wrap);
  requestAnimationFrame(() => wrap.classList.add("open"));
  wrap.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) closeOverlay(); });
  const f = wrap.querySelector("input,select,textarea,button:not([data-close])"); if (f) setTimeout(() => f.focus(), 60);
  return wrap.querySelector(".ov__panel");
}
export const modal = (html) => overlay("ov--modal", html);
export const drawer = (html) => overlay("ov--drawer", html);
export function closeOverlay() { const o = document.getElementById("ov"); if (o) { o.remove(); if (lastFocus) lastFocus.focus(); } }
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeOverlay(); });
export function confirmDialog(text, ok = "Sí") {
  return new Promise((res) => {
    const p = modal(`<h3>${esc(text)}</h3><div class="actions"><button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" id="cd-ok">${esc(ok)}</button></div>`);
    p.querySelector("#cd-ok").onclick = () => { closeOverlay(); res(true); };
    p.parentElement.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) res(false); });
  });
}

/* ---------- sonido (se desbloquea con el primer toque) ---------- */
let actx = null;
export function unlockAudio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === "suspended") actx.resume(); } catch (_) {} }
document.addEventListener("pointerdown", unlockAudio, { once: true });
export function beep() {
  if (!actx) return;
  const t = actx.currentTime;
  [880, 1320, 880].forEach((f, i) => {
    const o = actx.createOscillator(), g = actx.createGain();
    o.frequency.value = f; o.type = "sine"; g.gain.setValueAtTime(0.0001, t + i * .18);
    g.gain.exponentialRampToValueAtTime(.35, t + i * .18 + .02); g.gain.exponentialRampToValueAtTime(.0001, t + i * .18 + .16);
    o.connect(g).connect(actx.destination); o.start(t + i * .18); o.stop(t + i * .18 + .17);
  });
}

/* ---------- CSV ---------- */
export function downloadCSV(name, rows) {
  if (!rows.length) return toast("No hay datos para exportar.");
  const cols = Object.keys(rows[0]);
  const cell = (v) => { const s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const csv = "﻿" + [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export const trackUrl = (token) => SITE + TRACK + "?t=" + token;
export const waLink = (phone, text) => "https://wa.me/" + String(phone || "").replace(/\D/g, "") + "?text=" + encodeURIComponent(text || "");
export function storeSelect(id, value, withAll) {
  const list = myStores();
  return `<select id="${id}" class="input">${withAll && isAdmin() ? `<option value="">Todas las sucursales</option>` : ""}${list.map((s) => `<option value="${esc(s.id)}" ${s.id === value ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select>`;
}
export const loading = () => `<div class="loading"><span></span><span></span><span></span></div>`;
export const empty = (t) => `<div class="emptyst"><img src="/assets/brand/cow.webp" alt="" width="400" height="260">${esc(t)}</div>`;
