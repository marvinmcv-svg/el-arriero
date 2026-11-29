/* ArrierIA · endpoint del asistente (Vercel Node function).
 * POST { messages, state, channel: "text" | "voice" } → NDJSON (un evento por línea).
 * El modelo propone llamadas a herramientas; api/_tools.js las valida y ejecuta. El servidor confirma los pedidos. */
"use strict";
const { Tools, SCHEMAS, openaiTools } = require("./_tools.js");
const { STATIC, liveContext } = require("./_prompt.js");
const { pick } = require("./_persona.js");
const backend = require("./_backend.js");

const MAX_ROUNDS = 6;
const RATE = new Map(); // ip → [timestamps]  (best effort: por instancia)

function provider() {
  const forced = (process.env.ARRIERIA_PROVIDER || "").toLowerCase();
  if (forced === "nvidia" && process.env.NVIDIA_API_KEY) return "nvidia";
  if (forced === "anthropic" && process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (forced) return null;
  if (process.env.NVIDIA_API_KEY) return "nvidia";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  return null;
}

function rateLimited(ip) {
  const now = Date.now(), list = (RATE.get(ip) || []).filter((t) => now - t < 60000);
  list.push(now); RATE.set(ip, list);
  if (RATE.size > 5000) RATE.clear();
  return list.length > 15;
}

function cleanMessages(raw) {
  const out = [];
  for (const m of (Array.isArray(raw) ? raw : []).slice(-16)) {
    if (!m || !["user", "assistant"].includes(m.role) || typeof m.content !== "string") continue;
    const content = m.content.slice(0, 1200).trim(); if (!content) continue;
    if (out.length && out[out.length - 1].role === m.role) out[out.length - 1].content += "\n" + content;
    else out.push({ role: m.role, content });
  }
  while (out.length && out[0].role !== "user") out.shift();
  return out;
}

const YES = /^(s[ií]+|si+p?|dale|ok(a|ey)?|okay|listo|de una|confirm[oa]r?|confirmado|va|vale|perfecto|correcto|exacto|as[ií] es|claro|por supuesto|yes|yep|sure|go ahead|sounds good|mand[aá]lo|envi[aá]lo|hacelo|👍|✅)(?=\s|$)/i;
const NOT_YES = /\b(no|pero|cambi|quit|sac|agreg|sum[aá]|añad|espera|esper[aá]|mejor|but|change|remove|add|wait)/i;
function isYes(text) {
  const t = String(text || "").trim().toLowerCase().replace(/[!.¡¿?,]+/g, " ").trim();
  return t.length > 0 && t.length <= 60 && YES.test(t) && !NOT_YES.test(t.replace(/^s[ií]\b/, ""));
}

/** Coloca el pedido (tool + backend), con el manejo de errores de negocio. */
async function placeAndRecord(tools, token, log) {
  const r = tools.place_order({ token });
  if (!r.ok || r.duplicate) return r;
  const payload = tools._pending && tools._pending.backend;
  if (payload && backend.configured()) {
    const db = await backend.placeOrder(payload);
    if (db && db.error) {
      const reason = backend.businessReason(db.error);
      if (reason) return tools.undoPlacement(reason);
      log({ evt: "arrieria_backend_error", error: String(db.error).slice(0, 120) });
      tools.finalizePlacement(null);
    } else if (db && db.ok) tools.finalizePlacement(db);
    else { log({ evt: "arrieria_backend_offline", code: r.code }); tools.finalizePlacement(null); }
  } else tools.finalizePlacement(null);
  return { ...r, code: tools.st.placed ? tools.st.placed.code : r.code };
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ error: "method_not_allowed" }); }
  const prov = provider();
  if (!prov) return res.status(503).json({ error: "not_configured" });
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "?").split(",")[0].trim();
  if (rateLimited(ip)) return res.status(429).json({ error: "rate_limited" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch (_) { body = {}; } }
  body = body || {};
  const channel = body.channel === "voice" ? "voice" : "text";
  const messages = cleanMessages(body.messages);
  if (!messages.length) return res.status(400).json({ error: "empty" });

  res.writeHead(200, { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" });
  const send = (ev) => res.write(JSON.stringify(ev) + "\n");
  const log = (o) => console.log(JSON.stringify(o));
  const tools = new Tools(body.state, { backend, log });
  const flush = () => { for (const ev of tools.events.splice(0)) send(ev); };

  const lastUser = messages[messages.length - 1].role === "user" ? messages[messages.length - 1].content : "";
  const tokenAtStart = tools.st.stage === "awaiting_confirmation" ? tools.st.token : null;
  const yes = !!tokenAtStart && isYes(lastUser);

  try {
    // Guard 1: el "sí" lo procesa el servidor, antes y sin el modelo.
    if (yes) {
      const r = await placeAndRecord(tools, tokenAtStart, log);
      flush();
      if (r.ok) {
        send({ type: "text", text: pick("order_confirmed") });
        send({ type: "state", state: tools.st });
        return res.end();
      }
      // rechazo de negocio: el modelo explica y ofrece alternativa
      messages.push({ role: "assistant", content: "(sistema) No se pudo enviar: " + (r.error || "error") });
      messages.push({ role: "user", content: "¿Qué hacemos entonces?" });
    }

    // Guard 2: el modelo solo puede usar place_order con el token del inicio y un sí explícito.
    const guardedRun = async (name, args) => {
      if (name === "place_order") {
        if (!yes || !args || args.token !== tokenAtStart) return { error: "No envíes todavía: mostrá el resumen y esperá que el cliente diga que sí." };
        return placeAndRecord(tools, args.token, log);
      }
      return tools.run(name, args);
    };

    const live = () => liveContext(tools.st, new Date(), channel);
    const emitText = (t) => send({ type: "text", text: t });
    if (prov === "anthropic") await runAnthropic({ messages, channel, live, guardedRun, emitText, flush });
    else await runNvidia({ messages, channel, live, guardedRun, emitText, flush });
    flush();
    send({ type: "state", state: tools.st });
  } catch (e) {
    log({ evt: "arrieria_error", msg: String(e && e.message).slice(0, 200), status: e && e.status });
    flush();
    send({ type: "error", kind: e && e.status === 429 ? "rate_limited" : "upstream" });
  }
  res.end();
};

/* Separa rondas de texto con un párrafo solo si la anterior terminó una oración. */
function textJoiner(emitText) {
  let last = "", pendingBreak = false;
  return {
    round() { pendingBreak = /[.!?…)]\s*$/.test(last); },
    write(t) { if (!t) return; if (pendingBreak && last) { emitText("\n\n"); pendingBreak = false; } else pendingBreak = false; last += t; emitText(t); },
  };
}

/* ---------------- Claude ---------------- */
async function runAnthropic({ messages, channel, live, guardedRun, emitText, flush }) {
  const Anthropic = require("@anthropic-ai/sdk");
  const client = new Anthropic();
  const model = channel === "voice" ? (process.env.ARRIERIA_VOICE_MODEL || "claude-haiku-5-5") : (process.env.ARRIERIA_MODEL || "claude-sonnet-5-5");
  // Cuando haya una herramienta, cache en la última; el sistema estático también va cacheado.
  const toolDefs = SCHEMAS.map((s, i) => ({ name: s.name, description: s.description, input_schema: s.input_schema, eager_input_streaming: true,
    ...(i === SCHEMAS.length - 1 ? { cache_control: { type: "ephemeral" } } : {}) }));
  const msgs = messages.map((m) => ({ role: m.role, content: m.content }));
  const join = textJoiner(emitText);
  const useFallback = /^claude-sonnet-5-5|^claude-opus-5|^claude-fable/.test(model);

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const params = {
      model, max_tokens: channel === "voice" ? 2000 : 4000,
      output_config: { effort: "low" },
      system: [{ type: "text", text: STATIC, cache_control: { type: "ephemeral" } }, { type: "text", text: live() }],
      tools: toolDefs, tool_choice: { type: "auto" }, messages: msgs,
    };
    const stream = useFallback
      ? client.beta.messages.stream({ ...params, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" })
      : client.messages.stream(params);
    stream.on("text", (t) => join.write(t));
    const msg = await stream.finalMessage();

    if (msg.stop_reason === "refusal") {
      join.write("Eso no lo puedo responder, pero te ayudo con tu reserva o pedido 🙂");
      await guardedRun("handoff_to_human", { reason: "Consulta que el asistente no pudo responder" }); flush();
      return;
    }
    if (msg.stop_reason === "pause_turn") { msgs.push({ role: "assistant", content: msg.content }); continue; }
    const uses = msg.content.filter((b) => b.type === "tool_use");
    if (!uses.length) return;
    if (msg.stop_reason === "max_tokens") return;
    msgs.push({ role: "assistant", content: msg.content });
    const results = [];
    for (const u of uses) {
      const input = u.input && typeof u.input === "object" ? u.input : {};
      const out = await guardedRun(u.name, input);
      results.push({ type: "tool_result", tool_use_id: u.id, content: JSON.stringify(out), ...(out && out.error ? { is_error: true } : {}) });
    }
    flush();
    msgs.push({ role: "user", content: results });
    join.round();
  }
}

/* ---------------- NVIDIA NIM (API compatible con OpenAI) ---------------- */
async function runNvidia({ messages, channel, live, guardedRun, emitText, flush }) {
  const OpenAI = require("openai");
  const client = new OpenAI({ apiKey: process.env.NVIDIA_API_KEY, baseURL: "https://integrate.api.nvidia.com/v1" });
  const model = process.env.ARRIERIA_NVIDIA_MODEL || "nvidia/nemotron-3-ultra-550b-a55b";
  const msgs = [{ role: "system", content: STATIC + "\n\n" + live() }, ...messages.map((m) => ({ role: m.role, content: m.content }))];
  const join = textJoiner(emitText);
  for (let round = 0; round < MAX_ROUNDS; round++) {
    msgs[0].content = STATIC + "\n\n" + live();
    // Nemotron: el razonamiento ("reasoning_content") nunca se muestra al cliente. Por defecto sin "thinking" para responder rápido;
    // ARRIERIA_NVIDIA_THINKING=1 lo activa (más lento, a veces más preciso con herramientas).
    const thinking = process.env.ARRIERIA_NVIDIA_THINKING === "1";
    const stream = await client.chat.completions.create({ model, messages: msgs, tools: openaiTools(), tool_choice: "auto", stream: true,
      temperature: 0.3, top_p: 0.95, max_tokens: thinking ? 8192 : (channel === "voice" ? 700 : 1500),
      chat_template_kwargs: { enable_thinking: thinking } });
    const calls = []; let text = "";
    for await (const chunk of stream) {
      const d = chunk.choices && chunk.choices[0] && chunk.choices[0].delta; if (!d) continue;
      if (d.content) { text += d.content; join.write(d.content); }
      for (const tc of d.tool_calls || []) {
        const c = calls[tc.index] || (calls[tc.index] = { id: "", name: "", args: "" });
        if (tc.id) c.id = tc.id; if (tc.function && tc.function.name) c.name += tc.function.name;
        if (tc.function && tc.function.arguments) c.args += tc.function.arguments;
      }
    }
    const valid = calls.filter(Boolean);
    if (!valid.length) return;
    msgs.push({ role: "assistant", content: text || null, tool_calls: valid.map((c, i) => ({ id: c.id || "call_" + round + "_" + i, type: "function", function: { name: c.name, arguments: c.args || "{}" } })) });
    for (let i = 0; i < valid.length; i++) {
      let args = {}; try { args = JSON.parse(valid[i].args || "{}"); } catch (_) { args = {}; }
      const out = await guardedRun(valid[i].name, args);
      msgs.push({ role: "tool", tool_call_id: valid[i].id || "call_" + round + "_" + i, content: JSON.stringify(out) });
    }
    flush(); join.round();
  }
}

module.exports.isYes = isYes;
module.exports.cleanMessages = cleanMessages;
