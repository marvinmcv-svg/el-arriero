/* ArrierIA · herramientas deterministas.
 * El modelo PROPONE llamadas; este archivo valida y ejecuta. Todo precio, total, horario y pedido sale de acá,
 * calculado desde js/data.js (la misma fuente que el sitio y el seed de la base). Nunca del modelo. */
"use strict";
const crypto = require("crypto");
const D = require("../js/data.js");
const H = require("../js/hours.js");
const CFG = require("../js/config.js");

const CAT = D.catalog();
const IDS = Object.keys(CAT);
const BR = D.branches;
const SVC = D.config.services;
const CAT_NAMES = Object.fromEntries([...D.menu, ...D.addons].map((c) => [c.id, c.name]));
const KIND_RANK = { main: 0, combo: 0, promo: 0, dessert: 1, drink: 2, side: 3, extra: 3, sauce: 4 };
const MAX_LINES = 30, MAX_QTY = 50;

/* ---------------- texto ---------------- */
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ñ\s:.-]/g, " ").replace(/\s+/g, " ").trim();
const words = (s) => norm(s).split(" ").filter(Boolean);
const money = (n) => "Bs " + (Math.round(n * 100) / 100).toLocaleString("es-BO");

/* Sinónimos: palabra (normalizada) → palabras de la carta que la reemplazan.
 * Para enseñarle palabras nuevas: mirá los logs {"evt":"arrieria_miss"} y agregá acá + un test. */
const SYNONYMS = {
  steak: ["bife"], bistec: ["bife"], bisteck: ["bife"], ribeye: ["ojo", "bife"], "rib-eye": ["ojo", "bife"],
  sirloin: ["bife", "chorizo"], strip: ["bife", "chorizo"], striploin: ["bife", "chorizo"], picanha: ["picana"], picaña: ["picana"],
  tenderloin: ["lomo"], filete: ["filet"], solomillo: ["lomo"], ribs: ["costillas"], costilla: ["costillas"], tira: ["asado", "tira"],
  skirt: ["entrana"], flank: ["matambre"], sausage: ["chorizo"], "blood": ["morcilla"], empanadita: ["empanada"], empanaditas: ["empanada"],
  empanadas: ["empanada"], chicken: ["pollo"], pollito: ["pollo"], fish: ["pescado"], pescado: ["pescados", "trucha", "salmon", "paiche"],
  salmón: ["salmon"], trout: ["trucha"], pork: ["cerdo"], chancho: ["cerdo"], postre: ["postres"], dessert: ["postres"], desserts: ["postres"],
  helado: ["helado"], "ice": ["helado"], cake: ["torta"], pie: ["pie"], fries: ["papa"], papas: ["papa"], papitas: ["papa"],
  yuca: ["yuca"], rice: ["arroz"], mashed: ["pure"], salad: ["ensalada"], ensaladas: ["ensalada"], salads: ["ensalada"], cheese: ["queso"],
  provoleta: ["provoleta", "provolone"], achuras: ["chinchulines", "rinones", "corazon", "mollejas", "ubre"], vegetales: ["vegetales"],
  verduras: ["vegetales"], veggies: ["vegetales"], guarnicion: ["acompanar"], guarniciones: ["acompanar"], side: ["acompanar"], sides: ["acompanar"],
  acompañamiento: ["acompanar"], acompanamiento: ["acompanar"], milanga: ["milanesa"], mila: ["milanesa"], milanesas: ["milanesa"],
  schnitzel: ["milanesa"], picante: ["buffalo"], spicy: ["buffalo"], tabla: ["tablita"], parrillada: ["tablita"], marrow: ["tuetano"],
  brochette: ["brochetas"], brocheta: ["brochetas"], kebab: ["brochetas"], bbq: ["barbacoa"], barbecue: ["barbacoa"],
};
const PHRASES = { "ojo de bife": ["ojo", "bife"], "bife de chorizo": ["bife", "chorizo"], "asado de tira": ["asado", "tira"], "ice cream": ["helado"], "rib eye": ["ojo", "bife"] };
const MEAT = new Set(["carne", "carnes", "meat", "pollo", "cerdo", "chorizo", "bife", "lomo", "pescado", "pescados", "res", "ternera"]);
const VEG_WORDS = new Set(["vegetariano", "vegetariana", "vegetarianos", "vegano", "vegana", "veggie", "vegetarian", "vegan"]);
const STOP = new Set(["el", "la", "los", "las", "de", "del", "un", "una", "unos", "unas", "con", "y", "a", "al", "en", "para", "por", "que", "quiero",
  "me", "das", "dame", "tenes", "tienen", "hay", "algo", "alguna", "algun", "the", "a", "an", "of", "and", "with", "i", "want", "some", "favor", "porfa", "x"]);

function expandQuery(q) {
  let s = " " + norm(q) + " ";
  let vegOnly = false; const drop = new Set();
  // "sin X" / "without X" / "no X": se descarta X; si X es carne, solo opciones sin carne
  s = s.replace(/\b(sin|without|no)\s+([a-zñ]+)/g, (_, __, w) => { drop.add(w); if (MEAT.has(w)) vegOnly = true; return " "; });
  for (const [ph, rep] of Object.entries(PHRASES)) s = s.replace(" " + ph + " ", " " + rep.join(" ") + " ");
  const out = [];
  for (const w of s.split(" ").filter(Boolean)) {
    if (VEG_WORDS.has(w)) { vegOnly = true; continue; }
    if (STOP.has(w) || drop.has(w) || /^\d+$/.test(w)) continue;
    if (SYNONYMS[w]) out.push(...SYNONYMS[w]); else out.push(w);
  }
  return { terms: [...new Set(out)], vegOnly, drop: [...drop] };
}

function hayWords(it) { return { name: words(it.name), rest: words(it.desc + " " + (CAT_NAMES[it.cat] || "") + " " + it.cat) }; }
const HAY = Object.fromEntries(IDS.map((id) => [id, hayWords(CAT[id])]));
const pre = (list, t) => list.some((w) => w === t || (t.length >= 3 && w.startsWith(t)));

function scoreItem(id, terms) {
  const h = HAY[id]; let s = 0, hit = 0;
  for (const t of terms) { if (pre(h.name, t)) { s += 3; hit++; } else if (pre(h.rest, t)) { s += 1; hit++; } }
  // a igual coincidencia, gana el nombre con menos palabras de más ("ojo de bife" antes que "ojo de bife brangus")
  return hit ? s + hit * 0.5 - 0.05 * Math.max(0, h.name.length - hit) : 0;
}
function search(query, limit) {
  const { terms, vegOnly, drop } = expandQuery(query);
  let ids = IDS;
  if (vegOnly) ids = ids.filter((id) => CAT[id].veg);
  if (drop.length) ids = ids.filter((id) => !drop.some((d) => pre(HAY[id].name, d)));
  let res;
  if (!terms.length) res = vegOnly ? ids.map((id) => ({ id, score: 1 })) : [];
  else res = ids.map((id) => ({ id, score: scoreItem(id, terms) })).filter((r) => r.score > 0);
  res.sort((a, b) => b.score - a.score || (KIND_RANK[CAT[a.id].kind] - KIND_RANK[CAT[b.id].kind]) || CAT[a.id].price - CAT[b.id].price);
  return res.slice(0, limit || 8);
}
const brief = (id) => { const it = CAT[id]; return { id, name: it.name, price: it.price, price_text: money(it.price), category: CAT_NAMES[it.cat], veg: it.veg,
  occasional: it.occasional || undefined, salon_only: it.dineInOnly || undefined, delivery_only: it.deliveryOnly || undefined,
  order_price_text: it.orderPrice !== it.price ? money(it.orderPrice) + " para llevar/delivery" : undefined }; };

/* ---------------- sucursales y horas ---------------- */
function findBranch(name) {
  if (!name) return null;
  const n = norm(name);
  return BR.find((b) => b.id === name || norm(b.name) === n || norm(b.short) === n || norm(b.name).includes(n) || n.includes(norm(b.short))) || null;
}
function branchInfo(b, now) {
  const st = H.status(b, now);
  return { id: b.id, name: b.name, status: st.state, open_now: st.open, closes_at: st.until, opens_at: st.opensAt, opens_day: st.opensDay,
    hours: H.weekLabel(b).map(([d, h]) => d + ": " + h), whatsapp_pedidos: "+" + b.whatsapp, whatsapp_reservas: "+" + (b.reservations || D.config.callCenter),
    telefono_fijo: D.config.landline, address: b.address || "no publicada (preguntar por WhatsApp)", waze: b.waze,
    maps: b.maps || ("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("El Arriero parrilla Santa Cruz de la Sierra")) };
}
function resolveDate(s, now) {
  const ln = H.localNow(now); const raw = String(s || "").trim().toLowerCase(); const n = norm(s);
  const add = (k) => { const [y, m, d] = ln.ymd.split("-").map(Number); const t = new Date(Date.UTC(y, m - 1, d + k, 12)); return t.toISOString().slice(0, 10); };
  if (!n || n === "hoy" || n === "today") return add(0);
  if (n === "manana" || n === "tomorrow") return add(1);
  if (n === "pasado manana") return add(2);
  const dayIx = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"].indexOf(n);
  if (dayIx >= 0) { let k = (dayIx - ln.day + 7) % 7; return add(k); }
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const m = raw.match(/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?$/);
  if (m) { const y = m[3] ? (m[3].length === 2 ? "20" + m[3] : m[3]) : ln.ymd.slice(0, 4); return `${y}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`; }
  return null;
}
const weekdayOf = (ymd) => { const [y, m, d] = ymd.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay(); };
const fmtDate = (ymd) => { const [y, m, d] = ymd.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("es-BO", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }); };
function normTime(s) {
  const n = norm(s).replace(/\s*(hs|hrs|h)$/, "");
  if (n === "asap" || n === "ya" || n === "ahora" || n === "lo antes posible" || n === "now") return "asap";
  let m = n.match(/^(\d{1,2})(?::|\.|h)?(\d{2})?\s*(am|pm)?$/);
  if (!m) return null;
  let h = +m[1]; const mi = +(m[2] || 0);
  if (m[3] === "pm" && h < 12) h += 12; if (m[3] === "am" && h === 12) h = 0;
  if (h > 23 || mi > 59) return null;
  return String(h).padStart(2, "0") + ":" + String(mi).padStart(2, "0");
}
function normPhone(p) { const d = String(p || "").replace(/\D/g, "").replace(/^591/, ""); return /^[67]\d{7}$/.test(d) ? d : null; }

/* ---------------- estado ---------------- */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function cleanCart(c) {
  const out = {}; let n = 0;
  for (const [id, q] of Object.entries(c && typeof c === "object" ? c : {})) {
    if (!CAT[id] || n >= MAX_LINES) continue;
    const qq = Math.max(1, Math.min(MAX_QTY, parseInt(q, 10) || 0)); if (!(parseInt(q, 10) > 0)) continue;
    out[id] = qq; n++;
  }
  return out;
}
function sanitizeState(s, now) {
  s = s && typeof s === "object" ? s : {};
  const o = s.order && typeof s.order === "object" ? s.order : {};
  const order = {};
  if (["reserva", "pickup", "delivery"].includes(o.service) && (o.service === "reserva" || SVC[o.service])) order.service = o.service;
  if (typeof o.address === "string" && o.address.trim()) order.address = o.address.replace(/[\r\n]+/g, " ").slice(0, 200).trim();
  if (typeof o.reference === "string" && o.reference.trim()) order.reference = o.reference.replace(/[\r\n]+/g, " ").slice(0, 200).trim();
  if (o.branch && BR.some((b) => b.id === o.branch)) order.branch = o.branch;
  else if (BR.length === 1) order.branch = BR[0].id;
  if (typeof o.name === "string") order.name = o.name.replace(/[\r\n]+/g, " ").slice(0, 60).trim() || undefined;
  if (normPhone(o.phone)) order.phone = normPhone(o.phone);
  if (o.when === "asap" || (/^\d\d:\d\d$/.test(o.when || "") && normTime(o.when) === o.when)) order.when = o.when;
  if (/^\d{4}-\d{2}-\d{2}$/.test(o.date || "") && o.date >= H.localNow(now).ymd) order.date = o.date;
  if (/^\d\d:\d\d$/.test(o.time || "") && normTime(o.time) === o.time) order.time = o.time;
  if (Number.isInteger(o.people) && o.people >= 1 && o.people <= 200) order.people = o.people;
  if (typeof o.occasion === "string") order.occasion = o.occasion.slice(0, 60);
  if (typeof o.notes === "string") order.notes = o.notes.replace(/[\r\n]+/g, " ").slice(0, 300);
  if (typeof o.payment === "string") order.payment = o.payment.slice(0, 40);
  const pin = s.pin && Number.isFinite(+s.pin.lat) && Number.isFinite(+s.pin.lng) && Math.abs(+s.pin.lat) <= 90 && Math.abs(+s.pin.lng) <= 180
    ? { lat: +(+s.pin.lat).toFixed(6), lng: +(+s.pin.lng).toFixed(6) } : null;
  const history = (Array.isArray(s.history) ? s.history : []).slice(0, 3).map((h, i) => ({
    id: i, at: Number.isFinite(+h.at) ? +h.at : 0, branch: BR.some((b) => b.id === h.branch) ? h.branch : BR[0].id,
    service: ["pickup", "delivery"].includes(h.service) ? h.service : "reserva", cart: cleanCart(h.cart),
    track: typeof h.track === "string" && UUID.test(h.track) ? h.track : undefined,
    code: typeof h.code === "string" && /^[A-Z]{2}-[A-Z0-9]{5,8}$/.test(h.code) ? h.code : undefined,
  }));
  const stage = ["browsing", "awaiting_confirmation", "placed"].includes(s.stage) ? s.stage : "browsing";
  const placed = s.placed && typeof s.placed === "object" && typeof s.placed.token === "string" ? {
    token: s.placed.token.slice(0, 32), code: String(s.placed.code || "").slice(0, 16), url: String(s.placed.url || "").startsWith("https://wa.me/") ? s.placed.url : "",
    total: +s.placed.total || 0, branch: String(s.placed.branch || "").slice(0, 60), track: typeof s.placed.track === "string" && UUID.test(s.placed.track) ? s.placed.track : undefined,
  } : null;
  return {
    cart: cleanCart(s.cart), prevCart: s.prevCart ? cleanCart(s.prevCart) : null, order, pin,
    stage, token: typeof s.token === "string" ? s.token.slice(0, 32) : null, placed,
    upsold: !!s.upsold, newsShown: !!s.newsShown, history,
  };
}

/* ---------------- carrito ---------------- */
// El carrito es siempre un pedido (para llevar o delivery): se cobra con el precio de la carta de pedidos.
const lines = (cart) => Object.entries(cart).map(([id, q]) => ({ id, name: CAT[id].name, qty: q, unit: CAT[id].orderPrice, total: CAT[id].orderPrice * q }));
const total = (cart) => Object.entries(cart).reduce((s, [id, q]) => s + CAT[id].orderPrice * q, 0);
function cartView(cart) { const l = lines(cart); return { lines: l.map((x) => ({ ...x, total_text: money(x.total) })), items: l.reduce((s, x) => s + x.qty, 0), total: total(cart), total_text: money(total(cart)) }; }

function resolveItem(ref) {
  if (!ref) return { error: "falta el plato" };
  if (CAT[ref]) return { id: ref };
  const r = search(String(ref), 6);
  if (!r.length) return { error: "no está en la carta", query: ref };
  if (r.length > 1 && r[1].score === r[0].score) {
    const tied = r.filter((x) => x.score === r[0].score).slice(0, 4);
    return { ambiguous: true, options: tied.map((x) => brief(x.id)) };
  }
  return { id: r[0].id };
}

/* ---------------- token y mensaje ---------------- */
function confirmToken(st) {
  const o = st.order;
  const basis = JSON.stringify({ c: Object.keys(st.cart).sort().map((k) => [k, st.cart[k]]), s: o.service, b: o.branch, n: o.name, p: o.phone,
    w: o.when, d: o.date, t: o.time, pp: o.people, oc: o.occasion, no: o.notes, ad: o.address, rf: o.reference, pin: st.pin });
  return crypto.createHash("sha256").update(basis).digest("hex").slice(0, 16);
}
function waMessage(st, code, trackUrl) {
  const o = st.order, b = BR.find((x) => x.id === o.branch) || BR[0], L = [];
  if (o.service === "reserva") {
    L.push("¡Hola El Arriero! Quisiera reservar una mesa 🙌", "📅 Fecha: " + fmtDate(o.date), "🕗 Hora: " + o.time, "👥 Personas: " + o.people);
    if (o.occasion) L.push("🎉 Ocasión: " + o.occasion);
  } else {
    const del = o.service === "delivery";
    L.push(del ? "¡Hola El Arriero! Quiero hacer un pedido para delivery 🛵" : "¡Hola El Arriero! Quiero hacer un pedido para llevar 🥩");
    for (const l of lines(st.cart)) L.push(`• ${l.qty}× ${l.name} — ${money(l.total)}`);
    L.push("💰 Total: " + money(total(st.cart)) + (del ? " + envío" : ""), (del ? "🕗 Entrega: " : "🕗 Retiro: ") + (o.when === "asap" ? "lo antes posible" : o.when));
    if (del) {
      if (o.address) L.push("🏠 " + o.address + (o.reference ? " (" + o.reference + ")" : ""));
      if (st.pin) L.push("📍 https://maps.google.com/?q=" + st.pin.lat + "," + st.pin.lng);
    } else L.push("📍 Retiro en " + (b.short || b.name));
  }
  L.push("👤 " + o.name, "📱 " + o.phone);
  if (o.notes) L.push("📝 " + o.notes);
  if (code) L.push("", (o.service === "reserva" ? "Reserva " : "Pedido ") + code);
  if (trackUrl) L.push("Seguí tu pedido: " + trackUrl);
  L.push("(vía ArrierIA)");
  return L.join("\n");
}
const destination = (st, b) => (st.order.service === "reserva" ? (b.reservations || D.config.callCenter) : b.whatsapp);
const trackUrl = (token) => (CFG.siteUrl || "").replace(/\/$/, "") + (CFG.trackPath || "/seguimiento/") + "?t=" + token;

/* ---------------- Tools ---------------- */
class Tools {
  constructor(state, opts) {
    this.now = (opts && opts.now) || new Date();
    this.st = sanitizeState(state, this.now);
    this.events = [];
    this.backend = (opts && opts.backend) || null; // { trackOrder(token) }
    this.log = (opts && opts.log) || ((o) => console.log(JSON.stringify(o)));
  }
  emit(ev) { this.events.push(ev); }
  emitCart() { this.emit({ type: "cart", cart: { ...this.st.cart } }); }
  touchCart() { if (this.st.stage !== "browsing") { this.st.stage = "browsing"; this.st.token = null; } this.emitCart(); }
  branch() { return BR.find((b) => b.id === this.st.order.branch) || (BR.length === 1 ? BR[0] : null); }

  search_menu({ query }) {
    const r = search(query || "", 8);
    if (!r.length) { this.log_miss({ text: query, reason: "search_empty" }); return { results: [], note: "No hay nada así en la carta. Ofrecé alternativas parecidas o la categoría." }; }
    return { results: r.map((x) => brief(x.id)) };
  }
  get_item_details({ item }) {
    const r = resolveItem(item);
    if (r.error || r.ambiguous) return r;
    const it = CAT[r.id];
    const featured = D.featured.find((f) => f.ref === it.id);
    return { ...brief(it.id), description: it.desc || null, base: it.kind === "main" ? D.base : null,
      note: featured ? featured.desc : undefined,
      availability: it.occasional ? "Sale ocasionalmente: confirmar con la sucursal." : "En la carta.",
      allergens: "No tenemos información de alérgenos: consultá a la sucursal por WhatsApp antes de pedir." };
  }
  get_whats_new() {
    this.st.newsShown = true;
    return { favorites: IDS.filter((id) => CAT[id].hot).map(brief), house_special: brief("tablita-arriero"),
      weekly_promo_today: null, combos: [], recognition: "Excelencia gastronómica SUMMUM Bolivia (noviembre 2026)",
      note: "No hay promos ni combos publicados; no los inventes." };
  }
  get_branches({ name } = {}) {
    const list = name ? [findBranch(name)].filter(Boolean) : BR;
    if (!list.length) return { error: "No conozco esa sucursal.", branches: BR.map((b) => b.name) };
    return { now_local: H.localNow(this.now).hhmm, branches: list.map((b) => branchInfo(b, this.now)),
      reservations: "WhatsApp o teléfono +591 7815 9300, correo " + D.config.email, big_groups: `Más de ${D.config.bigGroup} personas: coordinar con el equipo de reservas.` };
  }
  get_deals() {
    const hints = [];
    const c = this.st.cart, ids = Object.keys(c);
    const mains = ids.filter((id) => CAT[id].kind === "main" && ["parrilla", "otras", "pescados", "milanesas"].includes(CAT[id].cat));
    if (mains.length && !ids.some((id) => CAT[id].kind === "side")) hints.push({ type: "side", text: "Los cortes van solos: se puede sumar guarnición.", options: D.addons[0].items.slice(0, 4).map((x) => brief(x.id)) });
    return { promo_of_the_day: null, special: null, combos: [], hints,
      note: "El Arriero no tiene promos ni combos publicados. Decilo con honestidad y recomendá la Tablita El Arriero (Bs 256) para compartir sabores." };
  }
  cart_add({ items }) {
    if (!Array.isArray(items) || !items.length) return { error: "falta qué agregar" };
    const added = [], issues = [];
    const before = { ...this.st.cart };
    for (const raw of items.slice(0, 10)) {
      const r = resolveItem(raw.item || raw.id || raw.name);
      if (r.ambiguous) { issues.push({ item: raw.item, ambiguous: true, options: r.options }); continue; }
      if (r.error) { issues.push({ item: raw.item, error: r.error }); this.log_miss({ text: raw.item, reason: "cart_add_unknown" }); continue; }
      if (CAT[r.id].dineInOnly) { issues.push({ item: CAT[r.id].name, salon_only: true, error: "Se sirve solo en el salón: no sale para llevar ni delivery. Ofrecé reservar una mesa." }); continue; }
      if (raw.size) issues.push({ item: CAT[r.id].name, note: "En El Arriero los platos no tienen tamaños." });
      const q = Math.max(1, Math.min(MAX_QTY, parseInt(raw.qty, 10) || 1));
      if (!this.st.cart[r.id] && Object.keys(this.st.cart).length >= MAX_LINES) { issues.push({ item: CAT[r.id].name, error: "máximo 30 líneas" }); continue; }
      this.st.cart[r.id] = Math.min(MAX_QTY, (this.st.cart[r.id] || 0) + q);
      added.push({ id: r.id, name: CAT[r.id].name, qty: q, unit_text: money(CAT[r.id].orderPrice) });
    }
    if (added.length) { this.st.prevCart = before; this.touchCart(); }
    if (issues.some((i) => i.ambiguous)) this.emit({ type: "options", options: issues.find((i) => i.ambiguous).options.slice(0, 4).map((o) => o.name) });
    return { added, issues, cart: cartView(this.st.cart) };
  }
  cart_remove({ item }) {
    const r = resolveItem(item); const id = r.id && this.st.cart[r.id] ? r.id : Object.keys(this.st.cart).find((k) => r.options && r.options.some((o) => o.id === k));
    if (!id) return { error: "Eso no está en el pedido.", cart: cartView(this.st.cart) };
    this.st.prevCart = { ...this.st.cart }; delete this.st.cart[id]; this.touchCart();
    return { removed: CAT[id].name, cart: cartView(this.st.cart) };
  }
  cart_set_qty({ item, qty }) {
    const r = resolveItem(item); if (!r.id) return r;
    const q = parseInt(qty, 10);
    this.st.prevCart = { ...this.st.cart };
    if (!(q > 0)) delete this.st.cart[r.id]; else this.st.cart[r.id] = Math.min(MAX_QTY, q);
    this.touchCart(); return { cart: cartView(this.st.cart) };
  }
  cart_clear() { this.st.prevCart = { ...this.st.cart }; this.st.cart = {}; this.touchCart(); return { cart: cartView(this.st.cart) }; }
  cart_view() { return { cart: cartView(this.st.cart), order: this.st.order, stage: this.st.stage }; }
  cart_undo() {
    if (!this.st.prevCart) return { error: "No hay nada para deshacer." };
    const cur = this.st.cart; this.st.cart = this.st.prevCart; this.st.prevCart = cur; this.touchCart();
    return { cart: cartView(this.st.cart) };
  }
  cart_swap_to_combo() { return { error: "El Arriero no tiene combos publicados." }; }
  suggest_upsell() {
    if (this.st.upsold) return { suggestion: null, note: "Ya sugeriste algo en esta conversación." };
    const ids = Object.keys(this.st.cart); if (!ids.length) return { suggestion: null };
    this.st.upsold = true;
    const hasMain = ids.some((id) => CAT[id].kind === "main" && !["ensaladas", "entradas"].includes(CAT[id].cat));
    if (hasMain && !ids.some((id) => CAT[id].kind === "side")) return { suggestion: { type: "side", ...brief("papa-provenzal"), why: "guarnición para el corte" } };
    if (!ids.some((id) => CAT[id].kind === "dessert")) return { suggestion: { type: "dessert", ...brief("torta-helada"), why: "siempre hay lugar para la torta helada" } };
    return { suggestion: null };
  }
  get_my_orders() {
    if (!this.st.history.length) return { orders: [], note: "No hay pedidos guardados en este dispositivo." };
    return { orders: this.st.history.map((h, i) => ({ index: i, when: h.at ? new Date(h.at).toISOString() : null, service: h.service, branch: h.branch,
      items: lines(h.cart).map((l) => `${l.qty}× ${l.name}`), total_text: money(total(h.cart)), code: h.code })) };
  }
  reorder({ index }) {
    const h = this.st.history[parseInt(index, 10) || 0];
    if (!h || !Object.keys(h.cart).length) return { error: "No encuentro ese pedido." };
    this.st.prevCart = { ...this.st.cart }; this.st.cart = { ...h.cart };
    this.st.order.branch = h.branch; if (h.service !== "reserva" && SVC[h.service]) this.st.order.service = h.service;
    this.touchCart(); return { cart: cartView(this.st.cart), branch: h.branch, service: this.st.order.service };
  }
  set_order_details(d) {
    d = d || {}; const o = this.st.order, errors = [];
    const changed = () => { if (this.st.stage === "awaiting_confirmation") { this.st.stage = "browsing"; this.st.token = null; } };
    if (d.service != null) {
      const s = norm(d.service);
      const map = { reserva: "reserva", reservation: "reserva", mesa: "reserva", dine_in: "reserva", pickup: "pickup", llevar: "pickup", "para llevar": "pickup", retiro: "pickup", takeaway: "pickup", delivery: "delivery" };
      const v = map[s];
      if ((v === "delivery" && !SVC.delivery) || (v === "pickup" && !SVC.pickup)) errors.push({ field: "service", error: v === "delivery" ? "No hay delivery ahora." : "No hay pedidos para llevar." });
      else if (v) { o.service = v; changed(); } else errors.push({ field: "service", error: "Servicio no válido: reserva o para llevar." });
    }
    if (d.branch != null) { const b = findBranch(d.branch); if (b) { o.branch = b.id; changed(); } else errors.push({ field: "branch", error: "No existe esa sucursal.", options: BR.map((x) => x.name) }); }
    if (!o.branch && BR.length === 1) o.branch = BR[0].id;
    const b = this.branch();
    if (d.name != null) { const n = String(d.name).replace(/[\r\n]+/g, " ").trim().slice(0, 60); if (n.length >= 2) { o.name = n; changed(); } else errors.push({ field: "name", error: "Nombre muy corto." }); }
    if (d.phone != null) { const p = normPhone(d.phone); if (p) { o.phone = p; changed(); } else errors.push({ field: "phone", error: "Número inválido: 8 dígitos y empieza con 6 o 7." }); }
    if (d.address != null) { const a = String(d.address).replace(/[\r\n]+/g, " ").trim().slice(0, 200); if (a.length >= 5) { o.address = a; changed(); } else errors.push({ field: "address", error: "Dirección muy corta: calle, número y barrio/zona." }); }
    if (d.reference != null) { o.reference = String(d.reference).replace(/[\r\n]+/g, " ").slice(0, 200); changed(); }
    if (d.notes != null) { o.notes = String(d.notes).replace(/[\r\n]+/g, " ").slice(0, 300); changed(); }
    if (d.payment != null) { o.payment = String(d.payment).slice(0, 40); changed(); }
    if (d.occasion != null) { o.occasion = String(d.occasion).slice(0, 60); changed(); }
    if (d.people != null) { const n = parseInt(d.people, 10); if (n >= 1 && n <= 200) { o.people = n; changed(); } else errors.push({ field: "people", error: "Cantidad de personas inválida." }); }
    if (d.date != null) {
      const ymd = resolveDate(d.date, this.now);
      if (!ymd || isNaN(Date.parse(ymd))) errors.push({ field: "date", error: "No entendí la fecha (usá hoy, mañana, un día o DD/MM)." });
      else if (ymd < H.localNow(this.now).ymd) errors.push({ field: "date", error: "Esa fecha ya pasó." });
      else { o.date = ymd; changed(); }
    }
    if (d.time != null) {
      const t = normTime(d.time);
      if (!t || t === "asap") errors.push({ field: "time", error: "Hora inválida (HH:MM)." }); else { o.time = t; changed(); }
    }
    if (d.when != null) {
      const t = normTime(d.when);
      if (!t) errors.push({ field: "when", error: "Usá 'asap' o HH:MM." });
      else if (t !== "asap" && b && !H.openAt(b, t, this.now)) errors.push({ field: "when", error: "A esa hora la sucursal está cerrada hoy." });
      else if (t !== "asap" && H.toMin(t) <= H.localNow(this.now).min) errors.push({ field: "when", error: "Esa hora ya pasó." });
      else { o.when = t; changed(); }
    }
    // validar reserva contra el horario del día elegido
    if (o.service === "reserva" && o.date && o.time && b) {
      const hh = H.hoursFor(b, weekdayOf(o.date));
      if (!hh || H.toMin(o.time) < H.toMin(hh[0]) || H.toMin(o.time) >= H.toMin(hh[1])) { errors.push({ field: "time", error: hh ? `Ese día atendemos de ${hh[0]} a ${hh[1]}.` : "Ese día no atendemos." }); delete o.time; }
      else if (o.date === H.localNow(this.now).ymd && H.toMin(o.time) <= H.localNow(this.now).min) { errors.push({ field: "time", error: "Esa hora ya pasó." }); delete o.time; }
    }
    return { order: this.st.order, errors, missing: this.missing(), big_group: o.people > D.config.bigGroup ? `Más de ${D.config.bigGroup} personas: avisá que lo coordina el equipo de reservas.` : undefined };
  }
  missing() {
    const o = this.st.order, m = [];
    if (!o.service) m.push("service");
    if (!o.branch) m.push("branch");
    if (o.service === "reserva") { if (!o.date) m.push("date"); if (!o.time) m.push("time"); if (!o.people) m.push("people"); }
    if (o.service === "pickup" || o.service === "delivery") { if (!Object.keys(this.st.cart).length) m.push("cart"); if (!o.when) m.push("when"); }
    if (o.service === "delivery" && !o.address && !this.st.pin) m.push("address");
    if (!o.name) m.push("name"); if (!o.phone) m.push("phone");
    return m;
  }
  request_location() {
    if (this.st.order.service !== "delivery") return { error: "La ubicación solo hace falta para delivery. Para llegar al restaurante: get_branches." };
    this.emit({ type: "location" });
    return { ok: true, note: "Aparece el botón para compartir la ubicación. Igual pedí una referencia (calle, número, color de la casa)." };
  }
  prepare_order() {
    const m = this.missing();
    if (m.length) return { ready: false, missing: m };
    const o = this.st.order, b = this.branch();
    if (o.service !== "reserva" && o.when === "asap" && !H.status(b, this.now).open) return { ready: false, error: "La sucursal está cerrada ahora: pedí una hora.", missing: ["when"] };
    const bad = Object.keys(this.st.cart).filter((id) => CAT[id].dineInOnly);
    if (o.service !== "reserva" && bad.length) return { ready: false, error: "Estos platos son solo de salón: " + bad.map((id) => CAT[id].name).join(", ") + ". Sacalos del pedido o reservá una mesa." };
    this.st.token = confirmToken(this.st);
    this.st.stage = "awaiting_confirmation";
    let summary;
    if (o.service === "reserva") {
      summary = [`RESERVA · ${b.name}`, `${fmtDate(o.date)} · ${o.time}`, `${o.people} persona${o.people > 1 ? "s" : ""}${o.occasion ? " · " + o.occasion : ""}`,
        `A nombre de ${o.name} · ${o.phone}`, o.notes ? "Nota: " + o.notes : null].filter(Boolean).join("\n");
    } else {
      const del = o.service === "delivery";
      summary = [(del ? "PEDIDO DELIVERY · " : "PEDIDO PARA LLEVAR · ") + b.name, ...lines(this.st.cart).map((l) => `${l.qty}× ${l.name}  ${money(l.total)}`),
        `TOTAL  ${money(total(this.st.cart))}${del ? " + envío (se cotiza por WhatsApp)" : ""}`,
        `${del ? "Entrega" : "Retiro"}: ${o.when === "asap" ? "lo antes posible" : o.when}`,
        del ? `Dirección: ${o.address || "ubicación compartida"}${o.reference ? " · " + o.reference : ""}` : null,
        `${o.name} · ${o.phone}`, o.notes ? "Nota: " + o.notes : null].filter(Boolean).join("\n");
    }
    this.emit({ type: "readback", summary });
    return { ready: true, summary, total_text: o.service !== "reserva" ? money(total(this.st.cart)) : undefined,
      instruction: "Mostrá el resumen, preguntá si confirma y TERMINÁ el turno. No digas que está confirmado." };
  }
  /** Ejecutado por el servidor (o por el modelo si pasa el guard). Devuelve también el payload para el backend. */
  place_order({ token }) {
    if (this.st.placed && this.st.placed.token === token) {
      const p = this.st.placed;
      this.emit({ type: "order", id: p.code, url: p.url, track: p.track ? trackUrl(p.track) : undefined, branch: p.branch, total: p.total });
      return { ok: true, duplicate: true, code: p.code, note: "Ya estaba confirmado: que toque el botón de WhatsApp." };
    }
    if (this.st.stage !== "awaiting_confirmation" || !this.st.token) return { error: "Primero prepare_order y esperá el sí del cliente." };
    if (token !== this.st.token || confirmToken(this.st) !== token) { this.st.stage = "browsing"; this.st.token = null; return { error: "El pedido cambió: volvé a preparar el resumen." }; }
    const b = this.branch(), o = this.st.order;
    const code = (CFG.codePrefix || "EA") + "-" + token.slice(0, 5).toUpperCase().replace(/[01IOL]/g, "X");
    const url = "https://wa.me/" + destination(this.st, b) + "?text=" + encodeURIComponent(waMessage(this.st, code));
    const tot = o.service !== "reserva" ? total(this.st.cart) : 0;
    this.st.placed = { token, code, url, total: tot, branch: b.name };
    this.st.stage = "placed";
    const entry = { at: this.now.getTime(), branch: b.id, service: o.service, cart: { ...this.st.cart }, code };
    const backend = o.service !== "reserva" ? {
      client_ref: `arrieria-${token}-${o.phone}`, channel: "arrieria", store: b.id, service: o.service,
      customer_name: o.name, customer_phone: o.phone, address: o.address || null, reference: o.reference || null,
      lat: this.st.pin ? this.st.pin.lat : null, lng: this.st.pin ? this.st.pin.lng : null,
      scheduled_for: o.when === "asap" ? null : o.when, notes: o.notes || null, items: Object.entries(this.st.cart).map(([id, qty]) => ({ id, qty })),
    } : null;
    this._pending = { entry, backend };
    return { ok: true, code, total_text: tot ? money(tot) : undefined, branch: b.name, service: o.service };
  }
  /** Llamado por el servidor después de place_order (con o sin backend). */
  finalizePlacement(db) {
    const p = this._pending; if (!p) return;
    const st = this.st;
    if (db && db.ok) {
      st.placed.code = db.code; st.placed.total = +db.total || st.placed.total; st.placed.track = db.tracking_token;
      p.entry.code = db.code; p.entry.track = db.tracking_token;
      st.placed.url = "https://wa.me/" + destination(st, this.branch()) + "?text=" + encodeURIComponent(waMessage(st, db.code, trackUrl(db.tracking_token)));
    }
    this.emit({ type: "order", id: st.placed.code, url: st.placed.url, track: st.placed.track ? trackUrl(st.placed.track) : undefined,
      branch: st.placed.branch, total: st.placed.total, entry: p.entry });
    st.history = [{ ...p.entry, id: 0 }, ...st.history].slice(0, 3);
    if (st.order.service !== "reserva") { st.cart = {}; this.emitCart(); }
    this._pending = null;
  }
  /** El backend rechazó el pedido: volver a esperar confirmación con el motivo. */
  undoPlacement(reason) {
    this.st.placed = null; this.st.stage = "awaiting_confirmation"; this._pending = null;
    return { ok: false, error: reason };
  }
  async get_order_status() {
    const h = this.st.history.find((x) => x.track) || this.st.history[0];
    if (!h) return { error: "No hay pedidos en este dispositivo." };
    const b = BR.find((x) => x.id === h.branch) || BR[0];
    const hand = "https://wa.me/" + b.whatsapp + "?text=" + encodeURIComponent("¡Hola! Consulto por mi pedido" + (h.code ? " " + h.code : "") + ".");
    if (!h.track || !this.backend) { this.emit({ type: "handoff", url: hand, to: b.short || b.name }); return { status: "unknown", code: h.code, note: "No hay seguimiento en línea: que consulte a la sucursal con el botón." }; }
    const r = await this.backend.trackOrder(h.track).catch(() => null);
    this.emit({ type: "track", url: trackUrl(h.track), code: h.code });
    this.emit({ type: "handoff", url: hand, to: b.short || b.name });
    if (!r || r.error) return { status: "unknown", note: "No pude consultar el estado ahora. Que use el botón de seguimiento." };
    return { code: r.code, status: r.status, service: r.service, created_at: r.created_at, events: r.events, note: "Contá el estado tal cual. No inventes tiempos." };
  }
  handoff_to_human({ reason, summary }) {
    const b = this.branch() || BR[0];
    const txt = "¡Hola El Arriero! " + String(reason || "Necesito ayuda").slice(0, 200) + (summary ? "\n" + String(summary).slice(0, 500) : "");
    const num = this.st.order.service === "pickup" || this.st.order.service === "delivery" ? b.whatsapp : (b.reservations || D.config.callCenter);
    this.emit({ type: "handoff", url: "https://wa.me/" + num + "?text=" + encodeURIComponent(txt), to: "El Arriero" });
    return { ok: true, note: "El botón para hablar con una persona ya aparece. No pegues el link." };
  }
  show_options({ options }) {
    const o = (Array.isArray(options) ? options : []).map((x) => String(x).slice(0, 40)).filter(Boolean).slice(0, 4);
    if (o.length >= 2) this.emit({ type: "options", options: o });
    return { ok: o.length >= 2 };
  }
  log_miss({ text, reason }) { this.log({ evt: "arrieria_miss", text: String(text || "").slice(0, 200), reason: String(reason || "").slice(0, 60) }); return { ok: true }; }

  async run(name, args) {
    if (name.startsWith("_") || !SCHEMAS.some((s) => s.name === name) || typeof this[name] !== "function") return { error: "herramienta desconocida" };
    try { return await this[name](args || {}); } catch (e) { this.log({ evt: "arrieria_tool_error", tool: name, msg: String(e && e.message) }); return { error: "falló la herramienta" }; }
  }
}

/* ---------------- esquemas (Anthropic input_schema / OpenAI parameters) ---------------- */
const obj = (props, req) => ({ type: "object", properties: props || {}, required: req || [], additionalProperties: false });
const S = (d) => ({ type: "string", description: d });
const SCHEMAS = [
  { name: "search_menu", description: "Busca en la carta por nombre, ingrediente o tipo (acepta sinónimos y 'sin X').", input_schema: obj({ query: S("lo que busca el cliente") }, ["query"]) },
  { name: "get_item_details", description: "Precio, descripción y aviso de alérgenos de un plato.", input_schema: obj({ item: S("id o nombre del plato") }, ["item"]) },
  { name: "get_whats_new", description: "Favoritos de la casa y novedades.", input_schema: obj() },
  { name: "get_branches", description: "Horarios, si está abierto ahora, WhatsApp y cómo llegar.", input_schema: obj({ name: S("nombre de la sucursal (opcional)") }) },
  { name: "get_deals", description: "Promos y sugerencias según el pedido actual.", input_schema: obj() },
  { name: "cart_add", description: "Agrega platos al pedido (para llevar o delivery). Los platos solo de salón no se pueden pedir.", input_schema: obj({ items: { type: "array", items: obj({ item: S("id o nombre"), qty: { type: "integer", minimum: 1, maximum: 50 }, size: S("no se usa") }, ["item"]) } }, ["items"]) },
  { name: "cart_remove", description: "Quita un plato del pedido.", input_schema: obj({ item: S("id o nombre") }, ["item"]) },
  { name: "cart_set_qty", description: "Cambia la cantidad de un plato (0 lo quita).", input_schema: obj({ item: S("id o nombre"), qty: { type: "integer", minimum: 0, maximum: 50 } }, ["item", "qty"]) },
  { name: "cart_clear", description: "Vacía el pedido.", input_schema: obj() },
  { name: "cart_view", description: "Muestra el pedido, los datos y la etapa.", input_schema: obj() },
  { name: "cart_undo", description: "Deshace el último cambio del pedido.", input_schema: obj() },
  { name: "cart_swap_to_combo", description: "Cambia platos por un combo (El Arriero no tiene combos).", input_schema: obj({ combo_id: S("id del combo") }, ["combo_id"]) },
  { name: "suggest_upsell", description: "Una sola sugerencia por conversación (guarnición o postre).", input_schema: obj() },
  { name: "get_my_orders", description: "Lo de siempre: últimos pedidos guardados en este dispositivo.", input_schema: obj() },
  { name: "reorder", description: "Carga un pedido anterior en el carrito.", input_schema: obj({ index: { type: "integer", minimum: 0, maximum: 2 } }, ["index"]) },
  { name: "set_order_details", description: "Guarda y valida datos: servicio (reserva | pickup | delivery), sucursal, fecha/hora/personas para reserva, hora de retiro o entrega (asap o HH:MM), dirección y referencia (delivery), nombre, WhatsApp, nota.",
    input_schema: obj({ service: S("reserva | pickup | delivery"), address: S("dirección (delivery)"), reference: S("referencia (delivery)"), branch: S("sucursal"), date: S("hoy, mañana, día de la semana o DD/MM (reserva)"), time: S("HH:MM (reserva)"),
      people: { type: "integer", minimum: 1, maximum: 200 }, occasion: S("ocasión (opcional)"), when: S("retiro: asap o HH:MM (pickup)"),
      name: S("nombre"), phone: S("WhatsApp boliviano"), payment: S("solo si el cliente lo menciona"), notes: S("nota") }) },
  { name: "request_location", description: "Muestra el botón para compartir la ubicación (solo delivery).", input_schema: obj() },
  { name: "prepare_order", description: "Verifica que esté todo y muestra el resumen para confirmar.", input_schema: obj() },
  { name: "place_order", description: "Envía la reserva/pedido. SOLO después de un sí explícito al resumen.", input_schema: obj({ token: S("token de prepare_order") }, ["token"]) },
  { name: "get_order_status", description: "Estado en vivo del último pedido.", input_schema: obj() },
  { name: "handoff_to_human", description: "Botón para hablar con una persona por WhatsApp.", input_schema: obj({ reason: S("motivo"), summary: S("resumen") }, ["reason"]) },
  { name: "show_options", description: "Muestra 2 a 4 botones de respuesta rápida.", input_schema: obj({ options: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 4 } }, ["options"]) },
  { name: "log_miss", description: "Registra algo que no supiste responder.", input_schema: obj({ text: S("lo que pidió"), reason: S("por qué") }, ["text", "reason"]) },
];
const openaiTools = () => SCHEMAS.map((s) => ({ type: "function", function: { name: s.name, description: s.description, parameters: s.input_schema } }));

module.exports = { Tools, SCHEMAS, openaiTools, sanitizeState, search, expandQuery, confirmToken, waMessage, normPhone, normTime, resolveDate, CAT, money, SYNONYMS };
