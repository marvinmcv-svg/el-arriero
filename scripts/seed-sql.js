#!/usr/bin/env node
/* Genera supabase/seed.sql desde js/data.js (nunca editar seed.sql a mano).
 *   node scripts/seed-sql.js > supabase/seed.sql */
"use strict";
const D = require("../js/data.js");
const q = (v) => (v == null ? "null" : "'" + String(v).replace(/'/g, "''") + "'");
const out = [];
out.push("-- Generado por scripts/seed-sql.js desde js/data.js · " + new Date().toISOString().slice(0, 10));
out.push("begin;");

D.branches.forEach((b, i) => {
  const hrs = b.hours || {};
  const ref = hrs[1] || Object.values(hrs)[0] || [null, null];
  out.push(`insert into public.stores (id, name, whatsapp, address, plus_code, open_time, close_time, hours, sort, accepts_pickup, accepts_delivery)
values (${q(b.id)}, ${q(b.name)}, ${q(b.whatsapp)}, ${q(b.address)}, ${q(b.plus)}, ${q(ref[0])}, ${q(ref[1])}, ${q(JSON.stringify(hrs))}::jsonb, ${i},
        ${D.config.services.pickup ? "true" : "false"}, ${D.config.services.delivery ? "true" : "false"})
on conflict (id) do update set name = excluded.name, whatsapp = excluded.whatsapp, address = excluded.address, plus_code = excluded.plus_code,
  open_time = excluded.open_time, close_time = excluded.close_time, hours = excluded.hours, sort = excluded.sort;`);
});

// La base solo recibe pedidos (para llevar/delivery): precio = carta de pedidos [PED]; los platos solo de salón quedan inactivos.
const cat = D.catalog();
Object.values(cat).forEach((it, i) => {
  out.push(`insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values (${q(it.id)}, ${q(it.name)}, ${q(it.kind)}, ${q(it.cat)}, ${q(it.size)}, ${q(it.desc || null)}, ${Number(it.orderPrice).toFixed(2)}, ${it.veg}, ${!it.dineInOnly}, ${i})
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;`);
});
const ids = Object.keys(cat).map(q).join(", ");
out.push(`-- platos que ya no están en data.js quedan inactivos (no se borran: hay pedidos que los referencian)
update public.menu_items set active = false where id not in (${ids});`);
out.push("commit;");
out.push(`
-- Primer dueño (una sola vez):
--   1. Supabase → Authentication → Users → "Add user" (correo + contraseña, "Auto confirm").
--   2. Ejecutá, con el correo que usaste:
--      insert into public.staff (user_id, full_name, email, role)
--      select id, 'Dueño El Arriero', email, 'owner' from auth.users where email = 'CORREO_DEL_DUENO';
--   El resto del equipo se crea desde /admin → Equipo.`);
process.stdout.write(out.join("\n\n") + "\n");
