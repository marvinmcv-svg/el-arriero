-- El Arriero · 002 · operación, seguridad (RLS) y auditoría

-- ---------- columnas operativas ----------
alter table public.stores
  add column paused_until     timestamptz,
  add column accepts_delivery boolean not null default false,   -- delivery no publicado
  add column accepts_pickup   boolean not null default true,
  add column prep_minutes     int not null default 20 check (prep_minutes between 1 and 240);

alter table public.customers
  add column alt_phone      text,
  add column nit            text,          -- NIT / CI para factura
  add column razon_social   text,
  add column allergies      text,
  add column blocked        boolean not null default false,
  add column opt_in_at      timestamptz,
  add column opt_in_source  text;

alter table public.customer_addresses
  add column zona        text,             -- barrio / zona
  add column anillo      text;             -- anillo de Santa Cruz (1er, 2do, …)

alter table public.orders
  add column tracking_token     uuid not null default gen_random_uuid() unique,
  add column order_no           int,
  add column business_day       date not null default ((now() at time zone 'America/La_Paz')::date),
  add column possible_duplicate boolean not null default false,
  add column invoice_nit        text,
  add column invoice_name       text,
  add column courier            text check (courier is null or courier in ('own')),
  add column courier_ref        text,
  add column courier_cost       numeric(10,2),
  add column started_at         timestamptz,
  add column grilling_at        timestamptz;
create index orders_day_store_idx on public.orders (business_day, store_id);
create index orders_rider_idx on public.orders (rider_id);

create table public.store_daily_counters (
  store_id text not null references public.stores(id) on delete cascade,
  day      date not null,
  last_no  int not null default 0,
  primary key (store_id, day)
);

create table public.cancel_reasons (
  code       text primary key,
  label      text not null,
  needs_note boolean not null default false,
  sort       int not null default 0
);
insert into public.cancel_reasons (code, label, needs_note, sort) values
  ('changed_mind',    'El cliente cambió de idea', false, 1),
  ('no_answer',       'El cliente no contesta', false, 2),
  ('duplicate',       'Pedido duplicado', false, 3),
  ('fake',            'Pedido falso / broma', false, 4),
  ('out_of_zone',     'Fuera de zona de entrega', false, 5),
  ('sold_out',        'Se acabó un plato', false, 6),
  ('store_busy',      'Sucursal cerrada o saturada', false, 7),
  ('delay',           'Demora excesiva', false, 8),
  ('taking_error',    'Error al tomar el pedido', false, 9),
  ('payment',         'Pago no confirmado', false, 10),
  ('wrong_address',   'Dirección equivocada', false, 11),
  ('absent',          'Cliente ausente al entregar', false, 12),
  ('courier',         'Problema con el repartidor', false, 13),
  ('other',           'Otro motivo', true, 99);

-- ---------- helpers privados (no expuestos por la API) ----------
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated, anon;

create or replace function private.my_staff() returns public.staff
language sql stable security definer set search_path = '' as $$
  select s.* from public.staff s where s.user_id = auth.uid() and s.active
$$;
create or replace function private.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff s where s.user_id = auth.uid() and s.active)
$$;
create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff s where s.user_id = auth.uid() and s.active and s.role in ('owner', 'admin'))
$$;
create or replace function private.has_role(roles public.staff_role[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff s where s.user_id = auth.uid() and s.active and s.role = any (roles))
$$;
create or replace function private.can_store(p_store text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff s where s.user_id = auth.uid() and s.active
                 and (s.role in ('owner', 'admin') or s.store_id = p_store))
$$;
revoke all on all functions in schema private from public;
grant execute on all functions in schema private to authenticated, anon;

create or replace function public.normalize_phone(p text) returns text
language sql immutable set search_path = '' as $$
  select case
    when p is null then null
    when regexp_replace(p, '\D', '', 'g') ~ '^591[67][0-9]{7}$' then '+' || regexp_replace(p, '\D', '', 'g')
    when regexp_replace(p, '\D', '', 'g') ~ '^[67][0-9]{7}$' then '+591' || regexp_replace(p, '\D', '', 'g')
    else null end
$$;

-- ---------- triggers ----------
create or replace function private.order_totals() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.total := greatest(0, coalesce(new.subtotal, 0) + coalesce(new.delivery_fee, 0) - coalesce(new.discount, 0));
  return new;
end $$;
create trigger orders_totals before insert or update of subtotal, delivery_fee, discount on public.orders
  for each row execute function private.order_totals();

create or replace function private.refresh_customer_stats() returns trigger
language plpgsql security definer set search_path = '' as $$
declare cid uuid;
begin
  foreach cid in array array[new.customer_id, case when tg_op = 'UPDATE' then old.customer_id end] loop
    continue when cid is null;
    update public.customers c set
      orders_count   = s.n,
      total_spent    = s.spent,
      first_order_at = s.first_at,
      last_order_at  = s.last_at
    from (select count(*) n, coalesce(sum(total), 0) spent, min(created_at) first_at, max(created_at) last_at
          from public.orders where customer_id = cid and status <> 'cancelled') s
    where c.id = cid;
  end loop;
  return null;
end $$;
create trigger orders_customer_stats after insert or update of status, total, customer_id on public.orders
  for each row execute function private.refresh_customer_stats();

create or replace function private.audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  rid text;
  d jsonb;
begin
  if tg_op = 'DELETE' then
    rid := coalesce(to_jsonb(old)->>'id', to_jsonb(old)->>'user_id', (to_jsonb(old)->>'store_id') || ':' || (to_jsonb(old)->>'item_id'));
    d := jsonb_build_object('old', to_jsonb(old));
  else
    rid := coalesce(to_jsonb(new)->>'id', to_jsonb(new)->>'user_id', (to_jsonb(new)->>'store_id') || ':' || (to_jsonb(new)->>'item_id'));
    d := case when tg_op = 'UPDATE' then jsonb_build_object('old', to_jsonb(old), 'new', to_jsonb(new)) else jsonb_build_object('new', to_jsonb(new)) end;
  end if;
  insert into public.audit_log (actor, action, entity, entity_id, data) values (auth.uid(), lower(tg_op), tg_table_name, rid, d);
  return null;
end $$;
create trigger stores_audit after insert or update or delete on public.stores for each row execute function private.audit();
create trigger menu_items_audit after insert or update or delete on public.menu_items for each row execute function private.audit();
create trigger availability_audit after insert or update or delete on public.store_item_availability for each row execute function private.audit();
create trigger staff_audit after insert or update or delete on public.staff for each row execute function private.audit();
create trigger orders_audit after update on public.orders for each row
  when (old.status is distinct from new.status or old.cancel_reason is distinct from new.cancel_reason
     or old.discount is distinct from new.discount or old.delivery_fee is distinct from new.delivery_fee
     or old.payment_method is distinct from new.payment_method or old.payment_status is distinct from new.payment_status
     or old.total is distinct from new.total or old.rider_id is distinct from new.rider_id)
  execute function private.audit();

-- ---------- RLS ----------
alter table public.stores                  enable row level security;
alter table public.menu_items              enable row level security;
alter table public.store_item_availability enable row level security;
alter table public.staff                   enable row level security;
alter table public.customers               enable row level security;
alter table public.customer_addresses      enable row level security;
alter table public.orders                  enable row level security;
alter table public.order_items             enable row level security;
alter table public.order_events            enable row level security;
alter table public.audit_log               enable row level security;
alter table public.store_daily_counters    enable row level security;
alter table public.cancel_reasons          enable row level security;

-- lectura pública (sin datos personales)
create policy stores_read on public.stores for select to anon, authenticated using (true);
create policy menu_read on public.menu_items for select to anon, authenticated using (true);
create policy avail_read on public.store_item_availability for select to anon, authenticated using (true);
create policy cancel_reasons_read on public.cancel_reasons for select to anon, authenticated using (true);

-- sucursales
create policy stores_update on public.stores for update to authenticated
  using ((select private.is_admin()) or ((select private.has_role(array['manager']::public.staff_role[])) and (select private.can_store(id))))
  with check ((select private.is_admin()) or ((select private.has_role(array['manager']::public.staff_role[])) and (select private.can_store(id))));
create policy stores_insert on public.stores for insert to authenticated with check ((select private.is_admin()));

-- carta: solo admin
create policy menu_write on public.menu_items for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

-- disponibilidad: personal de esa sucursal
create policy avail_write on public.store_item_availability for all to authenticated
  using ((select private.has_role(array['owner','admin','manager','cashier','kitchen']::public.staff_role[])) and (select private.can_store(store_id)))
  with check ((select private.has_role(array['owner','admin','manager','cashier','kitchen']::public.staff_role[])) and (select private.can_store(store_id)));

-- personal
create policy staff_read on public.staff for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin())
         or ((select private.has_role(array['manager']::public.staff_role[])) and store_id = (select (private.my_staff()).store_id)));

-- CRM
create policy customers_rw on public.customers for all to authenticated
  using ((select private.has_role(array['owner','admin','manager','cashier']::public.staff_role[])))
  with check ((select private.has_role(array['owner','admin','manager','cashier']::public.staff_role[])));
create policy addresses_read on public.customer_addresses for select to authenticated
  using ((select private.has_role(array['owner','admin','manager','cashier','rider']::public.staff_role[])));
create policy addresses_write on public.customer_addresses for all to authenticated
  using ((select private.has_role(array['owner','admin','manager','cashier']::public.staff_role[])))
  with check ((select private.has_role(array['owner','admin','manager','cashier']::public.staff_role[])));

-- pedidos
create policy orders_read on public.orders for select to authenticated using ((select private.can_store(store_id)));
create policy orders_update on public.orders for update to authenticated
  using ((select private.can_store(store_id))) with check ((select private.can_store(store_id)));
create policy order_items_read on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (select private.can_store(o.store_id))));
create policy order_events_read on public.order_events for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and (select private.can_store(o.store_id))));

-- auditoría: solo admin
create policy audit_read on public.audit_log for select to authenticated using ((select private.is_admin()));

-- ---------- privilegios por columna ----------
revoke all on public.customers, public.customer_addresses, public.orders, public.order_items, public.order_events,
              public.audit_log, public.staff, public.store_daily_counters from anon;
revoke insert, update, delete, truncate on public.orders, public.order_items, public.order_events, public.audit_log,
              public.staff, public.store_daily_counters from authenticated;
revoke insert, update, delete, truncate on public.stores, public.menu_items, public.store_item_availability, public.cancel_reasons from anon;
grant select on public.stores, public.menu_items, public.store_item_availability, public.cancel_reasons to anon, authenticated;
grant select on public.orders, public.order_items, public.order_events, public.audit_log, public.staff to authenticated;
-- el personal solo actualiza columnas operativas; estado y precios cambian solo por RPC
grant update (payment_method, payment_status, cash_change_for, rider_id, notes, delivery_fee, discount, address, reference,
              courier, courier_ref, courier_cost, invoice_nit, invoice_name, scheduled_for) on public.orders to authenticated;
grant select, insert, update, delete on public.customers, public.customer_addresses to authenticated;
grant insert, update on public.stores, public.menu_items, public.store_item_availability to authenticated;
grant delete on public.store_item_availability to authenticated;

-- ---------- realtime ----------
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.orders, public.order_events, public.stores, public.store_item_availability;
  end if;
end $$;
