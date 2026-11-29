-- Generado por scripts/seed-sql.js desde js/data.js · 2026-11-29

begin;

insert into public.stores (id, name, whatsapp, address, plus_code, open_time, close_time, hours, sort, accepts_pickup, accepts_delivery)
values ('santa-cruz', 'El Arriero · Santa Cruz', '59177010006', 'Equipetrol, Av. San Martín esquina 4 Este, Santa Cruz de la Sierra', null, '11:30', '23:00', '{"0":["11:30","21:00"],"1":["11:30","23:00"],"2":["11:30","23:00"],"3":["11:30","23:00"],"4":["11:30","23:00"],"5":["11:30","23:00"],"6":["11:30","22:00"]}'::jsonb, 0,
        true, true)
on conflict (id) do update set name = excluded.name, whatsapp = excluded.whatsapp, address = excluded.address, plus_code = excluded.plus_code,
  open_time = excluded.open_time, close_time = excluded.close_time, hours = excluded.hours, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('empanada-criolla', 'Empanada criolla', 'main', 'entradas', null, 'Carne cortada a cuchillo', 6.00, false, true, 0)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('chorizo', 'Chorizo', 'main', 'entradas', null, null, 22.00, false, true, 1)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('morcilla', 'Morcilla', 'main', 'entradas', null, null, 16.00, false, true, 2)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('matambrito-cerdo', 'Matambrito de cerdo', 'main', 'entradas', null, 'Salsa chimichurri', 62.00, false, true, 3)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('rinones', 'Riñones a la parrilla', 'main', 'entradas', null, null, 48.00, false, true, 4)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('corazon', 'Corazón a la parrilla', 'main', 'entradas', null, null, 48.00, false, true, 5)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('mollejas', 'Mollejas seleccionadas', 'main', 'entradas', null, null, 64.00, false, false, 6)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('provolone', 'Queso provolone', 'main', 'entradas', null, 'Al orégano o al tomate', 62.00, true, true, 7)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('chinchulines', 'Chinchulines a la parrilla', 'main', 'entradas', null, null, 52.00, false, true, 8)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('ubre', 'Ubre a la parrilla', 'main', 'entradas', null, null, 48.00, false, true, 9)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('tuetano', 'Tuétano a la parrilla', 'main', 'entradas', null, 'Salsa chimichurri', 54.00, false, false, 10)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('carpaccio', 'Carpaccio de ternera', 'main', 'ensaladas', null, 'Rúcula, durazno & piñones', 76.00, false, true, 11)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('cesar', 'César', 'main', 'ensaladas', null, null, 52.00, false, true, 12)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('cesar-pollo', 'César con pollo', 'main', 'ensaladas', null, null, 64.00, false, true, 13)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('cesar-salmon', 'César con salmón', 'main', 'ensaladas', null, null, 82.00, false, true, 14)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('filet-coliflor', 'Filet de coliflor', 'main', 'ensaladas', null, 'Zucchini, salsa de albahaca', 48.00, true, false, 15)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('ensalada-rucula', 'Ensalada de rúcula', 'main', 'ensaladas', null, null, 44.00, true, true, 16)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('ensalada-kale', 'Ensalada de kale', 'main', 'ensaladas', null, 'Blue cheese, crutones & reducción de aceto balsámico', 54.00, true, true, 17)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('mix-lechugas', 'Mix de lechugas', 'main', 'ensaladas', null, null, 48.00, true, true, 18)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('mix-lechugas-pollo', 'Mix de lechugas con pollo', 'main', 'ensaladas', null, null, 58.00, false, true, 19)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('mix-lechugas-salmon', 'Mix de lechugas con salmón', 'main', 'ensaladas', null, null, 72.00, false, true, 20)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('provoleta-rucula', 'Provoleta con rúcula', 'main', 'ensaladas', null, 'Morrones al olio', 66.00, true, true, 21)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('vegetales-parrilla', 'Vegetales a la parrilla', 'main', 'ensaladas', null, null, 62.00, true, true, 22)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('zapallitos-roquefort', 'Zapallitos al roquefort', 'main', 'ensaladas', null, null, 58.00, true, true, 23)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('bife-chorizo', 'Bife de chorizo', 'main', 'parrilla', null, null, 228.00, false, false, 24)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('ojo-bife', 'Ojo de bife', 'main', 'parrilla', null, null, 238.00, false, false, 25)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('punta-s', 'Punta de S', 'main', 'parrilla', null, null, 192.00, false, true, 26)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('churrasco-filet', 'Churrasco de filet', 'main', 'parrilla', null, null, 184.00, false, true, 27)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('medio-lomo', 'Medio lomo en pieza', 'main', 'parrilla', null, null, 298.00, false, true, 28)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('colita-cuadril', 'Colita de cuadril', 'main', 'parrilla', null, null, 244.00, false, false, 29)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('entrana-limon', 'Entraña al limón', 'main', 'parrilla', null, 'Ocasionalmente', 172.00, false, false, 30)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('baby-picana', 'Baby picaña', 'main', 'parrilla', null, 'Ocasionalmente', 208.00, false, false, 31)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('bife-chorizo-brangus', 'Bife de chorizo Brangus', 'main', 'parrilla', null, 'Carne Brangus boliviana', 184.00, false, true, 32)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('ojo-bife-brangus', 'Ojo de bife Brangus', 'main', 'parrilla', null, 'Carne Brangus boliviana', 184.00, false, true, 33)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('asado-tira', 'Asado de tira', 'main', 'parrilla', null, 'El sabor de una tradición que se sirve todos los días', 238.00, false, false, 34)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('baby-beef', 'Baby beef', 'main', 'parrilla', null, null, 292.00, false, true, 35)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('tablita-arriero', 'Tablita El Arriero', 'main', 'parrilla', null, 'Asado de tira, corte del día & chorizo', 256.00, false, true, 36)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('mila-napo-ternera', 'Milanesa a la napolitana de ternera', 'main', 'milanesas', null, 'Queso, tomate fresco, salsa de la casa & orégano', 138.00, false, true, 37)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('mila-napo-pollo', 'Milanesa a la napolitana de pollo', 'main', 'milanesas', null, 'Queso, tomate fresco, salsa de la casa & orégano', 132.00, false, true, 38)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('mila-rucula-ternera', 'Milanesa con rúcula de ternera', 'main', 'milanesas', null, 'Queso, rúcula & salsa de la casa', 148.00, false, true, 39)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('mila-rucula-pollo', 'Milanesa con rúcula de pollo', 'main', 'milanesas', null, 'Queso, rúcula & salsa de la casa', 138.00, false, true, 40)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('mila-buffalo-ternera', 'Milanesa con salsa buffalo de ternera', 'main', 'milanesas', null, 'Queso & salsa buffalo (picante)', 138.00, false, true, 41)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('mila-buffalo-pollo', 'Milanesa con salsa buffalo de pollo', 'main', 'milanesas', null, 'Queso & salsa buffalo (picante)', 128.00, false, true, 42)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('mila-stroganoff-ternera', 'Milanesa a la stroganoff de ternera', 'main', 'milanesas', null, 'Queso, salsa de la casa, champiñones & cebolla caramelizada', 148.00, false, true, 43)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('mila-stroganoff-pollo', 'Milanesa a la stroganoff de pollo', 'main', 'milanesas', null, 'Queso, salsa de la casa, champiñones & cebolla caramelizada', 138.00, false, true, 44)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('mila-pollo', 'Milanesa de pollo', 'main', 'milanesas', null, null, 108.00, false, true, 45)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('mila-ternera', 'Milanesa de ternera', 'main', 'milanesas', null, null, 118.00, false, true, 46)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('matambre-parrilla', 'Matambre a la parrilla', 'main', 'milanesas', null, null, 112.00, false, true, 47)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('matambre-roquefort', 'Matambre al roquefort', 'main', 'milanesas', null, null, 128.00, false, false, 48)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('matambre-napo', 'Matambre a la napolitana', 'main', 'milanesas', null, 'Queso, tomate fresco, salsa de la casa & orégano', 124.00, false, false, 49)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('medio-pollo-limon', 'Medio pollo deshuesado al limón', 'main', 'otras', null, null, 98.00, false, true, 50)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('brochetas-pollo', 'Brochetas de pollo', 'main', 'otras', null, null, 98.00, false, true, 51)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('brochetas-lomo', 'Brochetas de lomo', 'main', 'otras', null, null, 154.00, false, true, 52)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('costillas-cerdo', 'Costillas de cerdo', 'main', 'otras', null, null, 114.00, false, true, 53)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('costillas-bbq', 'Costillas de cerdo con salsa barbacoa', 'main', 'otras', null, null, 118.00, false, true, 54)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('fajitas', 'Fajitas de carne o pollo', 'main', 'otras', null, 'Tortilla, pico de gallo, guacamole & frejol', 94.00, false, true, 55)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('trucha-salmonada', 'Trucha salmonada a la parrilla', 'main', 'pescados', null, null, 128.00, false, true, 56)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('trucha-diabla', 'Trucha a la diabla', 'main', 'pescados', null, 'Chorrellana fina & locoto al vapor · ocasionalmente', 134.00, false, false, 57)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('salmon-parrilla', 'Filet de salmón a la parrilla', 'main', 'pescados', null, null, 202.00, false, true, 58)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('paiche-parrilla', 'Filet de paiche a la parrilla', 'main', 'pescados', null, null, 102.00, false, true, 59)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('mila-paiche', 'Milanesa de paiche', 'main', 'pescados', null, null, 102.00, false, true, 60)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('brownie-helado', 'Brownie con helado de vainilla', 'dessert', 'postres', null, null, 38.00, false, true, 61)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('torta-helada', 'Torta helada', 'dessert', 'postres', null, 'Siempre hay lugar para ella', 36.00, false, true, 62)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('flan-ddl', 'Flan con dulce de leche', 'dessert', 'postres', null, null, 36.00, false, true, 63)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('mousse-maracuya', 'Mousse de maracuyá', 'dessert', 'postres', null, null, 36.00, false, false, 64)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('pie-limon', 'Pie de limón', 'dessert', 'postres', null, null, 36.00, false, true, 65)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('pie-manzana', 'Pie de manzana', 'dessert', 'postres', null, null, 40.00, false, true, 66)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('mini-viena', 'Mini viena', 'dessert', 'postres', null, null, 28.00, false, false, 67)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('helado-vainilla', 'Helado de vainilla', 'dessert', 'postres', null, null, 24.00, false, false, 68)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('papa-yuca', 'Papa & yuca frita', 'side', 'guarniciones', null, null, 20.00, true, true, 69)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('arroz-graneado', 'Arroz graneado', 'side', 'guarniciones', null, null, 20.00, true, true, 70)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('ensalada-mixta', 'Ensalada mixta', 'side', 'guarniciones', null, 'Lechuga, tomate & cebolla', 20.00, true, true, 71)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('pure-papa', 'Puré de papa', 'side', 'guarniciones', null, null, 22.00, true, true, 72)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('arroz-queso', 'Arroz con queso', 'side', 'guarniciones', null, null, 14.00, true, true, 73)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('papa-provenzal', 'Papa provenzal', 'side', 'guarniciones', null, 'Salteadas en ajo & perejil', 22.00, true, true, 74)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

insert into public.menu_items (id, name, kind, category, size, description, price, veg, active, sort)
values ('vegetales-salteados', 'Vegetales salteados', 'side', 'guarniciones', null, 'Vegetales de temporada salteados al wok', 56.00, true, true, 75)
on conflict (id) do update set name = excluded.name, kind = excluded.kind, category = excluded.category, size = excluded.size,
  description = excluded.description, price = excluded.price, veg = excluded.veg, active = excluded.active, sort = excluded.sort;

-- platos que ya no están en data.js quedan inactivos (no se borran: hay pedidos que los referencian)
update public.menu_items set active = false where id not in ('empanada-criolla', 'chorizo', 'morcilla', 'matambrito-cerdo', 'rinones', 'corazon', 'mollejas', 'provolone', 'chinchulines', 'ubre', 'tuetano', 'carpaccio', 'cesar', 'cesar-pollo', 'cesar-salmon', 'filet-coliflor', 'ensalada-rucula', 'ensalada-kale', 'mix-lechugas', 'mix-lechugas-pollo', 'mix-lechugas-salmon', 'provoleta-rucula', 'vegetales-parrilla', 'zapallitos-roquefort', 'bife-chorizo', 'ojo-bife', 'punta-s', 'churrasco-filet', 'medio-lomo', 'colita-cuadril', 'entrana-limon', 'baby-picana', 'bife-chorizo-brangus', 'ojo-bife-brangus', 'asado-tira', 'baby-beef', 'tablita-arriero', 'mila-napo-ternera', 'mila-napo-pollo', 'mila-rucula-ternera', 'mila-rucula-pollo', 'mila-buffalo-ternera', 'mila-buffalo-pollo', 'mila-stroganoff-ternera', 'mila-stroganoff-pollo', 'mila-pollo', 'mila-ternera', 'matambre-parrilla', 'matambre-roquefort', 'matambre-napo', 'medio-pollo-limon', 'brochetas-pollo', 'brochetas-lomo', 'costillas-cerdo', 'costillas-bbq', 'fajitas', 'trucha-salmonada', 'trucha-diabla', 'salmon-parrilla', 'paiche-parrilla', 'mila-paiche', 'brownie-helado', 'torta-helada', 'flan-ddl', 'mousse-maracuya', 'pie-limon', 'pie-manzana', 'mini-viena', 'helado-vainilla', 'papa-yuca', 'arroz-graneado', 'ensalada-mixta', 'pure-papa', 'arroz-queso', 'papa-provenzal', 'vegetales-salteados');

commit;


-- Primer dueño (una sola vez):
--   1. Supabase → Authentication → Users → "Add user" (correo + contraseña, "Auto confirm").
--   2. Ejecutá, con el correo que usaste:
--      insert into public.staff (user_id, full_name, email, role)
--      select id, 'Dueño El Arriero', email, 'owner' from auth.users where email = 'CORREO_DEL_DUENO';
--   El resto del equipo se crea desde /admin → Equipo.
