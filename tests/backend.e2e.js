#!/usr/bin/env node
/* Chequeos en vivo contra Supabase (crea pedidos de prueba y los cancela al final).
 *   node tests/backend.e2e.js <ownerEmail> <ownerPw> <managerEmail> <managerPw> <kitchenEmail> <kitchenPw>
 * Requiere js/config.js con supabaseUrl y la clave publishable. El encargado y la cocina deben ser de la sucursal "santa-cruz". */
"use strict";
const assert = require("node:assert/strict");
const CFG = require("../js/config.js");
const [ownerE, ownerP, mgrE, mgrP, kitE, kitP] = process.argv.slice(2);
if (!CFG.supabaseUrl || !CFG.supabaseKey) { console.error("Configurá js/config.js primero."); process.exit(1); }
if (!kitP) { console.error("Uso: node tests/backend.e2e.js ownerEmail ownerPw managerEmail managerPw kitchenEmail kitchenPw"); process.exit(1); }
const URL = CFG.supabaseUrl.replace(/\/$/, "");
const H = (tok) => ({ "content-type": "application/json", apikey: CFG.supabaseKey, authorization: "Bearer " + (tok || CFG.supabaseKey) });
async function rpc(fn, body, tok) { const r = await fetch(`${URL}/rest/v1/rpc/${fn}`, { method: "POST", headers: H(tok), body: JSON.stringify(body) }); const j = await r.json().catch(() => null); return { ok: r.ok, status: r.status, j }; }
async function get(path, tok) { const r = await fetch(`${URL}/rest/v1/${path}`, { headers: H(tok) }); return { ok: r.ok, status: r.status, j: await r.json().catch(() => null) }; }
async function login(email, password) {
  const r = await fetch(`${URL}/auth/v1/token?grant_type=password`, { method: "POST", headers: H(), body: JSON.stringify({ email, password }) });
  const j = await r.json(); if (!j.access_token) throw new Error("login falló para " + email); return j.access_token;
}
const created = [];
const run = Date.now().toString(36);
const order = (ref, extra) => ({ payload: { client_ref: `e2e-${run}-${ref}`, channel: "web", store: "santa-cruz", service: "pickup", customer_name: "Prueba E2E",
  customer_phone: "79999999", notes: "PRUEBA AUTOMÁTICA - ignorar", items: [{ id: "chorizo", qty: 2 }], ...extra } });
const step = async (name, fn) => { try { await fn(); console.log("✓ " + name); } catch (e) { console.log("✗ " + name + " → " + e.message); process.exitCode = 1; } };

(async () => {
  const owner = await login(ownerE, ownerP), mgr = await login(mgrE, mgrP), kit = await login(kitE, kitP);
  let o1;
  await step("anon puede crear un pedido (precio del servidor)", async () => {
    const r = await rpc("place_order", order("a", { total: 1, items: [{ id: "chorizo", qty: 2, price: 0 }] }));
    assert.ok(r.ok, JSON.stringify(r.j)); assert.equal(+r.j.subtotal, 44); o1 = r.j; created.push(r.j.code);
  });
  await step("idempotencia: mismo client_ref → mismo pedido", async () => {
    const r = await rpc("place_order", order("a")); assert.equal(r.j.code, o1.code); assert.equal(r.j.duplicate, true);
  });
  await step("anon puede seguir su pedido pero no leer pedidos ni clientes", async () => {
    const t = await rpc("track_order", { token: o1.tracking_token }); assert.equal(t.j.code, o1.code); assert.ok(!("customer_phone" in t.j));
    const a = await get("orders?select=id&limit=1"); assert.ok(!a.ok || a.j.length === 0);
    const c = await get("customers?select=id&limit=1"); assert.ok(!c.ok || c.j.length === 0);
  });
  await step("agotado y sucursal pausada se rechazan", async () => {
    await fetch(`${URL}/rest/v1/store_item_availability`, { method: "POST", headers: { ...H(owner), prefer: "resolution=merge-duplicates" }, body: JSON.stringify({ store_id: "santa-cruz", item_id: "morcilla", available: false }) });
    const r = await rpc("place_order", order("b", { items: [{ id: "morcilla" }] })); assert.match(JSON.stringify(r.j), /sold_out/);
    await fetch(`${URL}/rest/v1/store_item_availability?store_id=eq.santa-cruz&item_id=eq.morcilla`, { method: "PATCH", headers: H(owner), body: JSON.stringify({ available: true }) });
    await fetch(`${URL}/rest/v1/stores?id=eq.santa-cruz`, { method: "PATCH", headers: H(owner), body: JSON.stringify({ is_paused: true }) });
    const p = await rpc("place_order", order("c")); assert.match(JSON.stringify(p.j), /store_paused/);
    await fetch(`${URL}/rest/v1/stores?id=eq.santa-cruz`, { method: "PATCH", headers: H(owner), body: JSON.stringify({ is_paused: false }) });
  });
  const id = (await get(`orders?select=id&code=eq.${o1.code}`, owner)).j[0].id;
  await step("cocina: confirmar → parrilla → listo; no puede cancelar", async () => {
    for (const s of ["confirmed", "grilling"]) assert.ok((await rpc("set_order_status", { p_order: id, p_status: s }, kit)).ok);
    const c = await rpc("set_order_status", { p_order: id, p_status: "cancelled", p_cancel_reason: "other", p_note: "x" }, kit); assert.ok(!c.ok);
  });
  await step("el personal no puede cambiar el total directo", async () => {
    const r = await fetch(`${URL}/rest/v1/orders?id=eq.${id}`, { method: "PATCH", headers: H(mgr), body: JSON.stringify({ total: 1 }) }); assert.ok(!r.ok);
  });
  await step("la auditoría registra los cambios de estado", async () => {
    const a = await get(`audit_log?select=id&entity=eq.orders&entity_id=eq.${id}`, owner); assert.ok(a.j.length >= 2);
  });
  // limpieza: cancelar los pedidos de prueba
  for (const code of created) {
    const oid = (await get(`orders?select=id&code=eq.${code}`, owner)).j[0].id;
    await rpc("set_order_status", { p_order: oid, p_status: "cancelled", p_cancel_reason: "other", p_note: "Prueba automática" }, owner);
  }
  console.log(process.exitCode ? "\nHay fallas." : "\nTodo OK. Pedidos de prueba cancelados: " + created.join(", "));
})().catch((e) => { console.error(e); process.exit(1); });
