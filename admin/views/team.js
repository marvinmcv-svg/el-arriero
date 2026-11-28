// Equipo (dueño/admin): lista, crear usuario, cambiar rol/sucursal/activo, resetear contraseña
import { sb, S, esc, ROLE, modal, closeOverlay, toast, errMsg, storeName, isRole } from "../lib.js";

export async function render(el) {
  el.innerHTML = `<header class="vh"><div><h1>Equipo</h1><p class="muted">Cada persona entra con su correo. Dueño y admin ven todas las sucursales.</p></div><div class="vh__tools"><button class="btn btn--primary" id="t-new">+ Nuevo usuario</button></div></header><div id="t-list"></div>`;
  const roles = Object.keys(ROLE).filter((r) => r !== "owner" || isRole("owner"));
  const storeOpts = (v) => `<option value="">— (todas)</option>` + S.stores.map((s) => `<option value="${esc(s.id)}" ${s.id === v ? "selected" : ""}>${esc(s.name)}</option>`).join("");
  async function load() {
    const { data, error } = await sb.from("staff").select("*").order("created_at");
    if (error) { el.querySelector("#t-list").innerHTML = `<p class="err">${esc(errMsg(error))}</p>`; return; }
    el.querySelector("#t-list").innerHTML = `<table class="tbl"><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Sucursal</th><th>Estado</th><th></th></tr></thead><tbody>
      ${(data || []).map((s) => `<tr data-u="${s.user_id}"><td><b>${esc(s.full_name)}</b></td><td>${esc(s.email || "")}</td><td>${esc(ROLE[s.role])}</td><td>${esc(s.store_id ? storeName(s.store_id) : "Todas")}</td>
        <td>${s.active ? '<span class="st st--delivered">Activo</span>' : '<span class="st st--cancelled">Inactivo</span>'}</td>
        <td class="r">${s.role === "owner" && !isRole("owner") ? "" : `<button class="btn btn--sm btn--ghost" data-edit>Editar</button> <button class="btn btn--sm btn--ghost" data-pw>Contraseña</button>`}</td></tr>`).join("")}</tbody></table>`;
    el._staff = data || [];
  }
  el.querySelector("#t-new").onclick = () => {
    const p = modal(`<h3>Nuevo usuario</h3><label>Nombre<input class="input" id="u-name"></label><label>Correo<input class="input" id="u-email" type="email"></label>
      <label>Contraseña temporal (mín. 8)<input class="input" id="u-pass" type="text" minlength="8"></label>
      <div class="grid2"><label>Rol<select class="input" id="u-role">${roles.map((r) => `<option value="${r}" ${r === "cashier" ? "selected" : ""}>${esc(ROLE[r])}</option>`).join("")}</select></label>
      <label>Sucursal<select class="input" id="u-store">${storeOpts(S.stores[0] && S.stores[0].id)}</select></label></div>
      <label>Teléfono (opcional)<input class="input" id="u-phone"></label>
      <div class="actions"><button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" id="u-ok">Crear</button></div>`);
    p.querySelector("#u-ok").onclick = async () => {
      const q = (s) => p.querySelector(s).value.trim();
      const { error } = await sb.rpc("admin_create_staff", { p_email: q("#u-email"), p_password: p.querySelector("#u-pass").value, p_full_name: q("#u-name"),
        p_role: q("#u-role"), p_store: q("#u-store") || null, p_phone: q("#u-phone") || null });
      if (error) return toast(errMsg(error), "bad");
      closeOverlay(); toast("Usuario creado. Pasale la contraseña temporal en privado.", "ok"); load();
    };
  };
  el.querySelector("#t-list").onclick = (e) => {
    const tr = e.target.closest("tr[data-u]"); if (!tr) return;
    const s = el._staff.find((x) => x.user_id === tr.dataset.u);
    if (e.target.closest("[data-edit]")) {
      const p = modal(`<h3>${esc(s.full_name)}</h3><label>Nombre<input class="input" id="e-name" value="${esc(s.full_name)}"></label>
        <div class="grid2"><label>Rol<select class="input" id="e-role">${roles.map((r) => `<option value="${r}" ${r === s.role ? "selected" : ""}>${esc(ROLE[r])}</option>`).join("")}</select></label>
        <label>Sucursal<select class="input" id="e-store">${storeOpts(s.store_id)}</select></label></div>
        <label class="switchl"><input type="checkbox" id="e-active" ${s.active ? "checked" : ""}> Activo</label>
        <div class="actions"><button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" id="e-ok">Guardar</button></div>`);
      p.querySelector("#e-ok").onclick = async () => {
        const { error } = await sb.rpc("admin_update_staff", { p_user: s.user_id, p_role: p.querySelector("#e-role").value, p_store: p.querySelector("#e-store").value || null,
          p_active: p.querySelector("#e-active").checked, p_full_name: p.querySelector("#e-name").value.trim() });
        if (error) return toast(errMsg(error), "bad");
        closeOverlay(); toast("Guardado", "ok"); load();
      };
    }
    if (e.target.closest("[data-pw]")) {
      const p = modal(`<h3>Nueva contraseña para ${esc(s.full_name)}</h3><label>Contraseña (mín. 8)<input class="input" id="pw" type="text" minlength="8"></label>
        <div class="actions"><button class="btn btn--ghost" data-close>Cancelar</button><button class="btn btn--primary" id="pw-ok">Cambiar</button></div>`);
      p.querySelector("#pw-ok").onclick = async () => {
        const { error } = await sb.rpc("admin_set_password", { p_user: s.user_id, p_password: p.querySelector("#pw").value });
        if (error) return toast(errMsg(error), "bad");
        closeOverlay(); toast("Contraseña cambiada", "ok");
      };
    }
  };
  await load();
}
