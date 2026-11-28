// Mi cuenta: resumen y cambio de contraseña propia
import { sb, S, esc, ROLE, storeName, toast, errMsg } from "../lib.js";

export async function render(el) {
  el.innerHTML = `<header class="vh"><div><h1>Mi cuenta</h1></div></header>
    <section class="panel"><p><b>${esc(S.me.full_name)}</b><br>${esc(S.user.email)}<br>${esc(ROLE[S.me.role])} · ${esc(S.me.store_id ? storeName(S.me.store_id) : "Todas las sucursales")}</p></section>
    <section class="panel"><h2>Cambiar contraseña</h2>
      <label>Nueva contraseña (mín. 8)<input class="input" type="password" id="ac-p1" autocomplete="new-password"></label>
      <label>Repetila<input class="input" type="password" id="ac-p2" autocomplete="new-password"></label>
      <button class="btn btn--dark" id="ac-go">Cambiar</button></section>
    <button class="btn btn--ghost" id="ac-out">Cerrar sesión</button>`;
  el.querySelector("#ac-out").onclick = async () => { await sb.auth.signOut(); location.hash = ""; location.reload(); };
  el.querySelector("#ac-go").onclick = async () => {
    const a = el.querySelector("#ac-p1").value, b = el.querySelector("#ac-p2").value;
    if (a.length < 8) return toast("Mínimo 8 caracteres.", "bad");
    if (a !== b) return toast("No coinciden.", "bad");
    const { error } = await sb.auth.updateUser({ password: a });
    if (error) return toast(errMsg(error), "bad");
    el.querySelector("#ac-p1").value = el.querySelector("#ac-p2").value = ""; toast("Contraseña cambiada", "ok");
  };
}
