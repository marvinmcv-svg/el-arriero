// El Arriero · backoffice · login, navegación por rol, router con vistas perezosas
import { sb, S, configured, esc, ROLE, errMsg, toast, closeOverlay } from "./lib.js";

const ROUTES = [
  { id: "",             label: "Hoy",           icon: "☀️", roles: ["owner", "admin", "manager"], view: "home" },
  { id: "pedidos",      label: "Pedidos",       icon: "🔥", roles: ["owner", "admin", "manager", "cashier", "kitchen", "rider"], view: "orders" },
  { id: "nuevo",        label: "Nuevo pedido",  icon: "➕", roles: ["owner", "admin", "manager", "cashier"], view: "neworder" },
  { id: "clientes",     label: "Clientes",      icon: "👥", roles: ["owner", "admin", "manager", "cashier"], view: "customers" },
  { id: "sucursales",   label: "Sucursal",      icon: "🏠", roles: ["owner", "admin", "manager"], view: "stores" },
  { id: "disponibilidad", label: "Agotados",    icon: "🚫", roles: ["owner", "admin", "manager", "cashier", "kitchen"], view: "availability" },
  { id: "carta",        label: "Carta",         icon: "📖", roles: ["owner", "admin"], view: "menu" },
  { id: "reportes",     label: "Reportes",      icon: "📊", roles: ["owner", "admin", "manager", "cashier"], view: "reports" },
  { id: "equipo",       label: "Equipo",        icon: "🧑‍🍳", roles: ["owner", "admin"], view: "team" },
  { id: "auditoria",    label: "Auditoría",     icon: "🕵️", roles: ["owner", "admin"], view: "audit" },
  { id: "cuenta",       label: "Mi cuenta",     icon: "⚙️", roles: ["owner", "admin", "manager", "cashier", "kitchen", "rider"], view: "account" },
];
let cleanup = null, routing = 0;
const allowed = () => ROUTES.filter((r) => r.roles.includes(S.me.role));

function showLogin(msg) {
  document.getElementById("app").hidden = true;
  const l = document.getElementById("login"); l.hidden = false;
  document.getElementById("lg-msg").textContent = msg || "";
}
document.getElementById("loginform").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector("button"); btn.disabled = true;
  const { error } = await sb.auth.signInWithPassword({ email: document.getElementById("lg-email").value.trim(), password: document.getElementById("lg-pass").value });
  btn.disabled = false;
  if (error) document.getElementById("lg-msg").textContent = errMsg(error); else boot();
});

async function boot() {
  if (!configured) return showLogin("El backend todavía no está configurado (js/config.js).");
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return showLogin();
  S.user = session.user;
  const { data: me } = await sb.from("staff").select("*").eq("user_id", S.user.id).maybeSingle();
  if (!me || !me.active) { await sb.auth.signOut(); return showLogin("Tu usuario no tiene acceso al backoffice."); }
  S.me = me;
  const [st, mn, rs] = await Promise.all([
    sb.from("stores").select("*").order("sort"), sb.from("menu_items").select("*").order("sort"), sb.from("cancel_reasons").select("*").order("sort"),
  ]);
  S.stores = st.data || []; S.menu = mn.data || []; S.reasons = rs.data || [];
  document.getElementById("login").hidden = true; document.getElementById("app").hidden = false;
  document.getElementById("me").innerHTML = `<b>${esc(me.full_name)}</b><span>${esc(ROLE[me.role])}</span><button class="linkbtn" id="logout">Salir</button>`;
  document.getElementById("logout").onclick = async () => { await sb.auth.signOut(); location.hash = ""; location.reload(); };
  route();
}

function renderNav(cur) {
  document.getElementById("nav").innerHTML = allowed().map((r) =>
    `<a href="#/${r.id}" class="${r.id === cur ? "on" : ""}" ${r.id === cur ? 'aria-current="page"' : ""}><span aria-hidden="true">${r.icon}</span><em>${esc(r.label)}</em>${r.id === "pedidos" ? '<b class="navbadge" id="navbadge" hidden></b>' : ""}</a>`).join("");
}

async function route() {
  if (!S.me) return;
  const my = ++routing;
  const id = location.hash.replace(/^#\/?/, "").split("?")[0];
  let r = allowed().find((x) => x.id === id);
  if (!r) { r = allowed()[0]; if (location.hash.replace(/^#\/?/, "") !== r.id) { location.hash = "#/" + r.id; return; } }
  closeOverlay();
  if (cleanup) { try { cleanup(); } catch (_) {} cleanup = null; }
  sb.getChannels().forEach((c) => sb.removeChannel(c));
  renderNav(r.id);
  const host = document.getElementById("view");
  const el = document.createElement("section"); el.className = "view";       // vista nueva: sin listeners viejos
  host.replaceChildren(el);
  try {
    const mod = await import(`./views/${r.view}.js`);
    if (my !== routing) return;
    cleanup = (await mod.render(el)) || null;
  } catch (e) { console.error(e); el.innerHTML = `<p class="err">No se pudo cargar esta sección. ${esc(errMsg(e))}</p>`; }
  document.title = r.label + " · El Arriero";
}
addEventListener("hashchange", route);
if (sb) sb.auth.onAuthStateChange((ev) => { if (ev === "SIGNED_OUT") showLogin(); });
boot().catch((e) => { console.error(e); toast(errMsg(e), "bad"); showLogin(); });
