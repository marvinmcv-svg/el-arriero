// Agotados ("86"): botones grandes por plato y sucursal. Bloquea al instante los pedidos web y de ArrierIA.
import { sb, S, esc, storeSelect, toast, errMsg, isAdmin } from "../lib.js";

const CATS = { entradas: "Entradas", ensaladas: "Ensaladas", parrilla: "Parrilla", milanesas: "Milanesas y matambres", otras: "Otras carnes", pescados: "Pescados", postres: "Postres", guarniciones: "Para acompañar" };

export async function render(el) {
  let store = isAdmin() ? (S.storeFilter || (S.stores[0] || {}).id) : S.me.store_id;
  let off = new Set();
  el.innerHTML = `<header class="vh"><div><h1>Agotados</h1><p class="muted">Tocá un plato para marcarlo agotado en la sucursal. Se aplica al instante.</p></div><div class="vh__tools">${storeSelect("a-store", store, false)}<input class="input" id="a-q" type="search" placeholder="Buscar…"></div></header><div id="a-grid"></div>`;
  const $ = (s) => el.querySelector(s);
  async function load() {
    const { data } = await sb.from("store_item_availability").select("item_id, available").eq("store_id", store);
    off = new Set((data || []).filter((r) => !r.available).map((r) => r.item_id));
    paint();
  }
  function paint() {
    const q = $("#a-q").value.toLowerCase();
    const items = S.menu.filter((m) => m.active && (!q || m.name.toLowerCase().includes(q)));
    const groups = [...new Set(items.map((m) => m.category))];
    $("#a-grid").innerHTML = `<p class="muted">${off.size} agotado${off.size === 1 ? "" : "s"} ahora.</p>` + groups.map((g) => `<h2>${esc(CATS[g] || g)}</h2><div class="avgrid">
      ${items.filter((m) => m.category === g).map((m) => `<button class="av ${off.has(m.id) ? "av--off" : ""}" data-id="${esc(m.id)}" aria-pressed="${off.has(m.id)}"><b>${esc(m.name)}</b><span>${off.has(m.id) ? "AGOTADO" : "Disponible"}</span></button>`).join("")}</div>`).join("");
  }
  $("#a-store") && ($("#a-store").onchange = (e) => { store = e.target.value; load(); });
  $("#a-q").oninput = paint;
  $("#a-grid").onclick = async (e) => {
    const b = e.target.closest("[data-id]"); if (!b) return;
    const id = b.dataset.id, available = off.has(id);
    b.disabled = true;
    const { error } = await sb.from("store_item_availability").upsert({ store_id: store, item_id: id, available, updated_at: new Date().toISOString(), updated_by: S.me.user_id });
    if (error) { toast(errMsg(error), "bad"); b.disabled = false; return; }
    if (available) off.delete(id); else off.add(id);
    toast((available ? "Disponible: " : "Agotado: ") + (S.menu.find((m) => m.id === id) || {}).name, available ? "ok" : "bad"); paint();
  };
  await load();
  const ch = sb.channel("avail").on("postgres_changes", { event: "*", schema: "public", table: "store_item_availability" }, load).subscribe();
  return () => sb.removeChannel(ch);
}
