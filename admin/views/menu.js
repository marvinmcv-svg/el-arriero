// Carta (dueño/admin): nombre, descripción, precio, activo, sin carne. Recordatorio de sincronizar js/data.js.
import { sb, S, esc, money, toast, errMsg } from "../lib.js";

export async function render(el) {
  el.innerHTML = `<header class="vh"><div><h1>Carta</h1><p class="muted">Lo que cobra el sistema. El sitio muestra js/data.js: después de cambiar un precio acá, actualizalo también ahí (o regenerá el seed).</p></div>
    <div class="vh__tools"><input class="input" id="m-q" type="search" placeholder="Buscar…"></div></header><div id="m-list"></div>`;
  const $ = (s) => el.querySelector(s);
  async function load() { const { data } = await sb.from("menu_items").select("*").order("sort"); S.menu = data || []; paint(); }
  function paint() {
    const q = $("#m-q").value.toLowerCase();
    const list = S.menu.filter((m) => !q || m.name.toLowerCase().includes(q) || m.category.includes(q));
    $("#m-list").innerHTML = `<table class="tbl tbl--edit"><thead><tr><th>Plato</th><th>Descripción</th><th class="r">Precio (Bs)</th><th>Sin carne</th><th>Activo</th><th></th></tr></thead><tbody>
      ${list.map((m) => `<tr data-id="${esc(m.id)}"><td><input class="input" data-f="name" value="${esc(m.name)}"><small class="muted">${esc(m.category)} · ${esc(m.id)}</small></td>
        <td><input class="input" data-f="description" value="${esc(m.description || "")}"></td>
        <td class="r"><input class="input input--num" data-f="price" type="number" min="0" step="1" value="${esc(+m.price)}"></td>
        <td><input type="checkbox" data-f="veg" ${m.veg ? "checked" : ""} aria-label="Sin carne"></td><td><input type="checkbox" data-f="active" ${m.active ? "checked" : ""} aria-label="Activo"></td>
        <td><button class="btn btn--sm btn--dark" data-save>Guardar</button></td></tr>`).join("")}</tbody></table>`;
  }
  $("#m-q").oninput = paint;
  $("#m-list").onclick = async (e) => {
    const b = e.target.closest("[data-save]"); if (!b) return;
    const tr = b.closest("tr"), f = (k) => tr.querySelector(`[data-f="${k}"]`), old = S.menu.find((m) => m.id === tr.dataset.id);
    const price = Math.max(0, +f("price").value);
    const patch = { name: f("name").value.trim() || old.name, description: f("description").value.trim() || null, price, veg: f("veg").checked, active: f("active").checked };
    const { error } = await sb.from("menu_items").update(patch).eq("id", tr.dataset.id);
    if (error) return toast(errMsg(error), "bad");
    toast(+old.price !== price ? `Precio: ${money(old.price)} → ${money(price)}. Actualizá js/data.js.` : "Guardado", "ok");
    Object.assign(old, patch);
  };
  await load();
}
