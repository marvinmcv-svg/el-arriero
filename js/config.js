/* Configuración pública del backend (UMD: window.ARRIERO_CONFIG / module.exports).
 * La clave "publishable" de Supabase es pública por diseño (RLS limita lo que puede hacer).
 * La clave service-role NUNCA va acá ni en ningún archivo del repo.
 * Mientras supabaseUrl esté vacío, el sitio funciona solo con WhatsApp (sin código de pedido ni seguimiento). */
(function (root, factory) {
  const c = factory();
  if (typeof module === "object" && module.exports) module.exports = c;
  else root.ARRIERO_CONFIG = c;
})(typeof self !== "undefined" ? self : this, function () {
  return {
    supabaseUrl: "",          // p. ej. https://<ref>.supabase.co
    supabaseKey: "",          // sb_publishable_…
    siteUrl: "",              // vacío = el dominio donde se sirve el sitio (links de seguimiento en WhatsApp)
    trackPath: "/seguimiento/",
    codePrefix: "EA",
  };
});
