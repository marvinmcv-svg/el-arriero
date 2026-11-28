/* Llama a los RPC públicos de Supabase (place_order, track_order) con la clave publishable. Timeout 6 s. */
"use strict";
const CFG = require("../js/config.js");

function configured() { return !!(CFG.supabaseUrl && CFG.supabaseKey); }

async function rpc(fn, body) {
  if (!configured()) return { offline: true };
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 6000);
  try {
    const r = await fetch(CFG.supabaseUrl.replace(/\/$/, "") + "/rest/v1/rpc/" + fn, {
      method: "POST", signal: ctrl.signal,
      headers: { "content-type": "application/json", apikey: CFG.supabaseKey, authorization: "Bearer " + CFG.supabaseKey },
      body: JSON.stringify(body),
    });
    const j = await r.json().catch(() => null);
    if (r.ok) return j || { offline: true };
    if (j && (j.message || j.error)) return { error: String(j.message || j.error) };
    return { offline: true };
  } catch (_) { return { offline: true }; } finally { clearTimeout(t); }
}

const placeOrder = (payload) => rpc("place_order", { payload });
const trackOrder = (token) => rpc("track_order", { token });

/** Códigos de error del RPC → frase para el modelo (y el cliente). */
function businessReason(code) {
  const c = String(code || "");
  if (c.startsWith("sold_out:")) return "Se acabó " + c.slice(9) + " en la sucursal: ofrecé otro plato.";
  if (c.startsWith("unknown_item:")) return "Un plato ya no está en la carta.";
  const M = { store_paused: "La sucursal pausó los pedidos por un rato.", pickup_unavailable: "Ahora no hay pedidos para llevar.",
    delivery_unavailable: "No hay delivery.", invalid_phone: "El número de WhatsApp no es válido.", rate_limited: "Muchos pedidos seguidos desde ese número; esperar unos minutos.",
    customer_blocked: "No se puede tomar este pedido en línea; derivá a una persona.", store_closed: "La sucursal está cerrada a esa hora." };
  for (const k of Object.keys(M)) if (c.includes(k)) return M[k];
  return null;
}

module.exports = { configured, placeOrder, trackOrder, businessReason };
