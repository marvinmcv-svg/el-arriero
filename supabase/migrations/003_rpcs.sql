-- El Arriero · 003 · RPCs (lógica de negocio del lado de la base)

-- ---------- utilidades ----------
create or replace function private.status_rank(s public.order_status) returns int
language sql immutable set search_path = '' as $$
  select case s when 'new' then 0 when 'confirmed' then 1 when 'preparing' then 2 when 'grilling' then 3
    when 'ready' then 4 when 'out_for_delivery' then 5 when 'delivered' then 6 when 'cancelled' then 7 end
$$;

create or replace function private.new_code() returns text
language plpgsql volatile set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   -- sin 0/O/1/I/L
  c text;
begin
  loop
    c := 'EA-';
    for i in 1..5 loop c := c || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1); end loop;
    exit when not exists (select 1 from public.orders where code = c);
  end loop;
  return c;
end $$;

/* ¿La sucursal atiende en ese momento? Usa stores.hours (por día) o open_time/close_time. */
create or replace function private.store_open_at(st public.stores, ts timestamptz) returns boolean
language plpgsql stable set search_path = '' as $$
declare
  lt timestamp := ts at time zone 'America/La_Paz';
  d text := extract(dow from lt)::int::text;
  o time; c time;
begin
  if st.hours ? d then
    o := (st.hours->d->>0)::time; c := (st.hours->d->>1)::time;
  else
    o := st.open_time; c := st.close_time;
  end if;
  if o is null or c is null then return true; end if;
  return lt::time >= o and lt::time < c;
end $$;

-- ---------- place_order ----------
create or replace function public.place_order(payload jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_ref     text := nullif(btrim(payload->>'client_ref'), '');
  v_me      public.staff;
  v_staff   boolean := false;
  v_channel public.order_channel;
  v_service public.service_type;
  v_store   public.stores;
  v_phone   text;
  v_name    text := nullif(btrim(left(payload->>'customer_name', 80)), '');
  v_addr    text := nullif(btrim(left(payload->>'address', 300)), '');
  v_ref2    text := nullif(btrim(left(payload->>'reference', 300)), '');
  v_lat     double precision;
  v_lng     double precision;
  v_sched   timestamptz;
  v_day     date := (now() at time zone 'America/La_Paz')::date;
  v_cust    uuid;
  v_order   uuid;
  v_code    text;
  v_no      int;
  v_sub     numeric(10,2) := 0;
  v_fee     numeric(10,2) := 0;
  v_lines   int := 0;
  v_ex      public.orders;
  it        jsonb;
  m         public.menu_items;
  q         int;
  v_items   jsonb;
begin
  if v_ref is null or length(v_ref) > 160 then raise exception 'invalid_client_ref'; end if;

  -- 1. idempotencia
  select * into v_ex from public.orders where client_ref = v_ref;
  if found then
    select coalesce(jsonb_agg(jsonb_build_object('id', item_id, 'name', name, 'qty', qty, 'unit_price', unit_price, 'line_total', line_total)), '[]')
      into v_items from public.order_items where order_id = v_ex.id;
    return jsonb_build_object('ok', true, 'duplicate', true, 'code', v_ex.code, 'order_no', v_ex.order_no, 'tracking_token', v_ex.tracking_token,
      'subtotal', v_ex.subtotal, 'delivery_fee', v_ex.delivery_fee, 'total', v_ex.total, 'status', v_ex.status, 'store', v_ex.store_id,
      'store_whatsapp', (select whatsapp from public.stores where id = v_ex.store_id), 'items', v_items);
  end if;

  -- 2. quién llama
  select * into v_me from public.staff where user_id = auth.uid() and active;
  v_staff := found;
  begin
    v_channel := coalesce(nullif(payload->>'channel', ''), 'web')::public.order_channel;
    v_service := coalesce(nullif(payload->>'service', ''), 'pickup')::public.service_type;
  exception when invalid_text_representation then raise exception 'invalid_channel_or_service';
  end;
  if not v_staff and v_channel not in ('web', 'arrieria') then raise exception 'channel_not_allowed'; end if;

  -- 3. sucursal
  select * into v_store from public.stores where (id = payload->>'store' or lower(name) = lower(payload->>'store')) and active;
  if not found then raise exception 'unknown_store'; end if;
  if v_staff and v_me.role not in ('owner', 'admin') and v_me.store_id <> v_store.id then raise exception 'store_not_allowed'; end if;
  if v_store.is_paused and v_store.paused_until is not null and v_store.paused_until <= now() then
    update public.stores set is_paused = false, pause_reason = null, paused_until = null where id = v_store.id;
    v_store.is_paused := false;
  end if;
  if not v_staff then
    if v_store.is_paused then raise exception 'store_paused'; end if;
    if v_service = 'delivery' and not v_store.accepts_delivery then raise exception 'delivery_unavailable'; end if;
    if v_service = 'pickup' and not v_store.accepts_pickup then raise exception 'pickup_unavailable'; end if;
    if v_service = 'dine_in' then raise exception 'dine_in_not_allowed'; end if;
  end if;

  -- 4. cliente
  v_phone := public.normalize_phone(payload->>'customer_phone');
  if payload->>'customer_phone' is not null and v_phone is null then raise exception 'invalid_phone'; end if;
  if not v_staff and v_phone is null then raise exception 'invalid_phone'; end if;
  if v_name is null then raise exception 'missing_name'; end if;
  begin
    v_lat := nullif(payload->>'lat', '')::double precision;
    v_lng := nullif(payload->>'lng', '')::double precision;
  exception when others then v_lat := null; v_lng := null;
  end;
  if v_lat is not null and (abs(v_lat) > 90 or abs(v_lng) > 180) then v_lat := null; v_lng := null; end if;
  if v_service = 'delivery' and v_addr is null and v_lat is null then raise exception 'missing_address'; end if;

  -- 5. horario programado: HH:MM de hoy (hora local) o ISO
  if nullif(payload->>'scheduled_for', '') is not null then
    begin
      if payload->>'scheduled_for' ~ '^\d{1,2}:\d{2}$' then
        v_sched := ((v_day::text || ' ' || (payload->>'scheduled_for'))::timestamp) at time zone 'America/La_Paz';
      else
        v_sched := (payload->>'scheduled_for')::timestamptz;
      end if;
    exception when others then raise exception 'invalid_schedule';
    end;
  end if;
  if not v_staff then
    if v_sched is not null and v_sched < now() - interval '5 minutes' then raise exception 'invalid_schedule'; end if;
    if not private.store_open_at(v_store, coalesce(v_sched, now())) then raise exception 'store_closed'; end if;
  end if;

  -- 6. anti-abuso
  if v_phone is not null then
    if exists (select 1 from public.customers where phone = v_phone and blocked) then raise exception 'customer_blocked'; end if;
    if not v_staff and (select count(*) from public.orders where customer_phone = v_phone and channel in ('web', 'arrieria')
                        and created_at > now() - interval '10 minutes') >= 5 then raise exception 'rate_limited'; end if;
  end if;

  -- 7. platos: existen, activos, no agotados; precio desde menu_items
  if jsonb_typeof(payload->'items') <> 'array' or jsonb_array_length(payload->'items') = 0 then raise exception 'empty_order'; end if;
  if jsonb_array_length(payload->'items') > 30 then raise exception 'too_many_lines'; end if;
  for it in select * from jsonb_array_elements(payload->'items') loop
    select * into m from public.menu_items where id = it->>'id' and active;
    if not found then raise exception 'unknown_item:%', coalesce(it->>'id', '?'); end if;
    if exists (select 1 from public.store_item_availability a where a.store_id = v_store.id and a.item_id = m.id and not a.available) then
      raise exception 'sold_out:%', m.name;
    end if;
    q := least(50, greatest(1, coalesce(nullif(it->>'qty', '')::int, 1)));
    v_sub := v_sub + m.price * q;
  end loop;

  -- 8. upsert cliente + dirección
  if v_phone is not null then
    insert into public.customers (phone, name, preferred_store, nit, razon_social)
      values (v_phone, v_name, v_store.id, nullif(payload->>'invoice_nit', ''), nullif(payload->>'invoice_name', ''))
    on conflict (phone) do update set name = excluded.name, preferred_store = excluded.preferred_store,
      nit = coalesce(excluded.nit, public.customers.nit), razon_social = coalesce(excluded.razon_social, public.customers.razon_social)
    returning id into v_cust;
    if v_addr is not null then
      insert into public.customer_addresses (customer_id, address, reference, lat, lng)
        values (v_cust, v_addr, v_ref2, v_lat, v_lng)
      on conflict (customer_id, address) do update set reference = excluded.reference, lat = excluded.lat, lng = excluded.lng, last_used_at = now();
    end if;
  end if;

  -- 9–10. número diario por sucursal + pedido
  insert into public.store_daily_counters (store_id, day, last_no) values (v_store.id, v_day, 1)
    on conflict (store_id, day) do update set last_no = public.store_daily_counters.last_no + 1
    returning last_no into v_no;
  if v_service = 'delivery' then v_fee := coalesce(v_store.delivery_fee, 0); end if;
  v_code := private.new_code();
  insert into public.orders (code, client_ref, store_id, customer_id, channel, service, status, scheduled_for, customer_name, customer_phone,
                             address, reference, lat, lng, notes, subtotal, delivery_fee, created_by, order_no, business_day,
                             possible_duplicate, invoice_nit, invoice_name, payment_method)
  values (v_code, v_ref, v_store.id, v_cust, v_channel, v_service, 'new', v_sched, v_name, v_phone,
          v_addr, v_ref2, v_lat, v_lng, nullif(left(payload->>'notes', 500), ''), v_sub, v_fee, auth.uid(), v_no, v_day,
          v_phone is not null and exists (select 1 from public.orders o where o.customer_phone = v_phone and o.store_id = v_store.id
                                          and o.subtotal = v_sub and o.created_at > now() - interval '3 minutes'),
          nullif(payload->>'invoice_nit', ''), nullif(payload->>'invoice_name', ''),
          case when v_staff and nullif(payload->>'payment_method', '') is not null then (payload->>'payment_method')::public.payment_method end)
  returning id into v_order;

  for it in select * from jsonb_array_elements(payload->'items') loop
    select * into m from public.menu_items where id = it->>'id';
    q := least(50, greatest(1, coalesce(nullif(it->>'qty', '')::int, 1)));
    insert into public.order_items (order_id, item_id, name, unit_price, qty, line_total, notes)
      values (v_order, m.id, m.name, m.price, q, m.price * q, nullif(left(it->>'notes', 200), ''));
    v_lines := v_lines + 1;
  end loop;
  insert into public.order_events (order_id, status, note, actor) values (v_order, 'new', 'Pedido recibido (' || v_channel || ')', auth.uid());

  select coalesce(jsonb_agg(jsonb_build_object('id', item_id, 'name', name, 'qty', qty, 'unit_price', unit_price, 'line_total', line_total)), '[]')
    into v_items from public.order_items where order_id = v_order;
  return (select jsonb_build_object('ok', true, 'code', o.code, 'order_no', o.order_no, 'tracking_token', o.tracking_token,
            'subtotal', o.subtotal, 'delivery_fee', o.delivery_fee, 'total', o.total, 'status', o.status,
            'store', v_store.id, 'store_whatsapp', v_store.whatsapp, 'items', v_items)
          from public.orders o where o.id = v_order);
end $$;

-- ---------- track_order (público, sin teléfono ni dirección) ----------
create or replace function public.track_order(token uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'code', o.code, 'order_no', o.order_no, 'status', o.status, 'service', o.service,
    'first_name', split_part(btrim(o.customer_name), ' ', 1),
    'created_at', o.created_at, 'scheduled_for', o.scheduled_for, 'total', o.total, 'delivery_fee', o.delivery_fee,
    'cancel_reason', (select label from public.cancel_reasons where code = o.cancel_reason),
    'store', jsonb_build_object('name', s.name, 'whatsapp', s.whatsapp, 'prep_minutes', s.prep_minutes),
    'items', (select coalesce(jsonb_agg(jsonb_build_object('name', i.name, 'qty', i.qty) order by i.name), '[]') from public.order_items i where i.order_id = o.id),
    'events', (select coalesce(jsonb_agg(jsonb_build_object('status', e.status, 'at', e.created_at) order by e.created_at), '[]') from public.order_events e where e.order_id = o.id))
  from public.orders o join public.stores s on s.id = o.store_id
  where o.tracking_token = token
$$;

-- ---------- set_order_status ----------
create or replace function public.set_order_status(p_order uuid, p_status public.order_status, p_note text default null, p_cancel_reason text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me  public.staff;
  o   public.orders;
  rr  public.cancel_reasons;
  mgr boolean;
begin
  select * into me from public.staff where user_id = auth.uid() and active;
  if not found then raise exception 'not_staff'; end if;
  select * into o from public.orders where id = p_order for update;
  if not found then raise exception 'unknown_order'; end if;
  if me.role not in ('owner', 'admin') and me.store_id <> o.store_id then raise exception 'store_not_allowed'; end if;
  if o.status = p_status then return jsonb_build_object('ok', true, 'status', o.status, 'unchanged', true); end if;
  mgr := me.role in ('owner', 'admin', 'manager');

  if o.status in ('delivered', 'cancelled') and not mgr then raise exception 'reopen_needs_manager'; end if;
  if p_status = 'out_for_delivery' and o.service <> 'delivery' then raise exception 'not_delivery'; end if;
  if me.role = 'kitchen' and p_status not in ('confirmed', 'preparing', 'grilling', 'ready') then raise exception 'role_not_allowed'; end if;
  if me.role = 'rider' and p_status not in ('out_for_delivery', 'delivered') then raise exception 'role_not_allowed'; end if;
  if p_status <> 'cancelled' and o.status <> 'cancelled' and private.status_rank(p_status) < private.status_rank(o.status) and not mgr then
    raise exception 'recall_needs_manager';
  end if;
  if p_status = 'cancelled' then
    select * into rr from public.cancel_reasons where code = p_cancel_reason;
    if not found then raise exception 'cancel_reason_required'; end if;
    if rr.needs_note and nullif(btrim(coalesce(p_note, '')), '') is null then raise exception 'cancel_note_required'; end if;
    if private.status_rank(o.status) >= private.status_rank('preparing') and not mgr then raise exception 'cancel_needs_manager'; end if;
    if me.role in ('kitchen', 'rider') then raise exception 'role_not_allowed'; end if;
  end if;

  update public.orders set
    status        = p_status,
    cancel_reason = case when p_status = 'cancelled' then p_cancel_reason when o.status = 'cancelled' then null else cancel_reason end,
    confirmed_at  = case when p_status = 'confirmed' and confirmed_at is null then now() else confirmed_at end,
    started_at    = case when p_status = 'preparing' and started_at is null then now() else started_at end,
    grilling_at   = case when p_status = 'grilling' and grilling_at is null then now() else grilling_at end,
    ready_at      = case when p_status = 'ready' and ready_at is null then now() else ready_at end,
    dispatched_at = case when p_status = 'out_for_delivery' and dispatched_at is null then now() else dispatched_at end,
    delivered_at  = case when p_status = 'delivered' and delivered_at is null then now() else delivered_at end,
    cancelled_at  = case when p_status = 'cancelled' then now() else cancelled_at end,
    rider_id      = case when me.role = 'rider' then me.user_id else rider_id end
  where id = o.id;
  insert into public.order_events (order_id, status, note, actor) values (o.id, p_status, nullif(left(p_note, 300), ''), auth.uid());
  return jsonb_build_object('ok', true, 'status', p_status);
end $$;

-- ---------- personal ----------
create or replace function public.admin_create_staff(p_email text, p_password text, p_full_name text, p_role public.staff_role,
                                                     p_store text default null, p_phone text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare me public.staff; uid uuid := gen_random_uuid(); em text := lower(btrim(p_email));
begin
  select * into me from public.staff where user_id = auth.uid() and active and role in ('owner', 'admin');
  if not found then raise exception 'admin_only'; end if;
  if p_role = 'owner' and me.role <> 'owner' then raise exception 'owner_only'; end if;
  if length(coalesce(p_password, '')) < 8 then raise exception 'weak_password'; end if;
  if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'invalid_email'; end if;
  if exists (select 1 from auth.users where email = em) then raise exception 'email_taken'; end if;
  if p_role not in ('owner', 'admin') and p_store is null then raise exception 'store_required'; end if;
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
                          created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
  values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', em, extensions.crypt(p_password, extensions.gen_salt('bf')),
          now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', p_full_name), now(), now(), '', '', '', '');
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (uid::text, uid, jsonb_build_object('sub', uid::text, 'email', em, 'email_verified', true), 'email', now(), now(), now());
  insert into public.staff (user_id, full_name, email, phone, role, store_id)
  values (uid, btrim(p_full_name), em, p_phone, p_role, case when p_role in ('owner', 'admin') then p_store else p_store end);
  return uid;
end $$;

create or replace function public.admin_update_staff(p_user uuid, p_role public.staff_role, p_store text, p_active boolean, p_full_name text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare me public.staff; tgt public.staff;
begin
  select * into me from public.staff where user_id = auth.uid() and active and role in ('owner', 'admin');
  if not found then raise exception 'admin_only'; end if;
  select * into tgt from public.staff where user_id = p_user;
  if not found then raise exception 'unknown_staff'; end if;
  if (tgt.role = 'owner' or p_role = 'owner') and me.role <> 'owner' then raise exception 'owner_only'; end if;
  if p_user = me.user_id and (p_role <> me.role or not p_active) then raise exception 'cannot_demote_self'; end if;
  if p_role not in ('owner', 'admin') and p_store is null then raise exception 'store_required'; end if;
  update public.staff set role = p_role, store_id = p_store, active = p_active, full_name = coalesce(nullif(btrim(p_full_name), ''), full_name)
  where user_id = p_user;
end $$;

create or replace function public.admin_set_password(p_user uuid, p_password text)
returns void language plpgsql security definer set search_path = '' as $$
declare me public.staff; tgt public.staff;
begin
  select * into me from public.staff where user_id = auth.uid() and active and role in ('owner', 'admin');
  if not found then raise exception 'admin_only'; end if;
  select * into tgt from public.staff where user_id = p_user;
  if not found then raise exception 'unknown_staff'; end if;
  if tgt.role = 'owner' and me.role <> 'owner' then raise exception 'owner_only'; end if;
  if length(coalesce(p_password, '')) < 8 then raise exception 'weak_password'; end if;
  update auth.users set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')), updated_at = now() where id = p_user;
end $$;

-- ---------- reportes ----------
create or replace function public.report_summary(p_from date, p_to date, p_store text default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me public.staff; v_store text := p_store; res jsonb;
begin
  select * into me from public.staff where user_id = auth.uid() and active and role in ('owner', 'admin', 'manager', 'cashier');
  if not found then raise exception 'not_allowed'; end if;
  if me.role not in ('owner', 'admin') then v_store := me.store_id; end if;
  with o as (
    select * from public.orders
    where business_day between p_from and p_to and (v_store is null or store_id = v_store)
  ), ok as (select * from o where status <> 'cancelled'),
  firsts as (select customer_id, min(created_at) f from public.orders where customer_id is not null and status <> 'cancelled' group by customer_id)
  select jsonb_build_object(
    'orders', (select count(*) from o),
    'revenue', (select coalesce(sum(total), 0) from ok),
    'avg_ticket', (select coalesce(round(avg(total), 2), 0) from ok),
    'cancelled', (select count(*) from o where status = 'cancelled'),
    'cancelled_pct', (select case when count(*) = 0 then 0 else round(100.0 * count(*) filter (where status = 'cancelled') / count(*), 1) end from o),
    'customers', (select count(distinct customer_id) from ok),
    'new_customers', (select count(*) from firsts f where (f.f at time zone 'America/La_Paz')::date between p_from and p_to
                      and exists (select 1 from ok where ok.customer_id = f.customer_id)),
    'avg_prep_min', (select round(avg(extract(epoch from ready_at - confirmed_at) / 60)::numeric, 1) from ok where ready_at is not null and confirmed_at is not null),
    'avg_out_door_min', (select round(avg(extract(epoch from coalesce(dispatched_at, ready_at) - created_at) / 60)::numeric, 1) from ok where coalesce(dispatched_at, ready_at) is not null),
    'avg_delivery_min', (select round(avg(extract(epoch from delivered_at - created_at) / 60)::numeric, 1) from ok where delivered_at is not null),
    'late_pct', (select case when count(*) = 0 then 0 else round(100.0 * count(*) filter (where extract(epoch from coalesce(delivered_at, ready_at) - coalesce(scheduled_for, created_at)) > 2700) / count(*), 1) end
                 from ok where coalesce(delivered_at, ready_at) is not null),
    'by_day', (select coalesce(jsonb_agg(x order by x->>'day'), '[]') from (select jsonb_build_object('day', business_day, 'orders', count(*), 'revenue', sum(total)) x from ok group by business_day) t),
    'by_hour', (select coalesce(jsonb_agg(x order by (x->>'hour')::int), '[]') from (select jsonb_build_object('hour', h, 'orders', count(*), 'revenue', sum(total)) x from (select extract(hour from created_at at time zone 'America/La_Paz')::int h, total from ok) ok2 group by h) t),
    'by_store', (select coalesce(jsonb_agg(x), '[]') from (select jsonb_build_object('store', store_id, 'orders', count(*), 'revenue', sum(total)) x from ok group by store_id) t),
    'by_channel', (select coalesce(jsonb_agg(x), '[]') from (select jsonb_build_object('channel', channel, 'orders', count(*), 'revenue', sum(total)) x from ok group by channel) t),
    'by_service', (select coalesce(jsonb_agg(x), '[]') from (select jsonb_build_object('service', service, 'orders', count(*), 'revenue', sum(total)) x from ok group by service) t),
    'top_items', (select coalesce(jsonb_agg(x order by (x->>'qty')::int desc), '[]') from (
        select jsonb_build_object('item', i.name, 'qty', sum(i.qty), 'revenue', sum(i.line_total)) x
        from public.order_items i join ok on ok.id = i.order_id group by i.name order by sum(i.qty) desc limit 15) t),
    'cancel_reasons', (select coalesce(jsonb_agg(x), '[]') from (
        select jsonb_build_object('reason', reason, 'count', count(*)) x
        from (select coalesce(r.label, o.cancel_reason, '—') reason from o left join public.cancel_reasons r on r.code = o.cancel_reason
              where o.status = 'cancelled') c group by reason) t)
  ) into res;
  return res;
end $$;

-- ---------- permisos de ejecución ----------
revoke execute on all functions in schema public from public, anon;
grant execute on function public.place_order(jsonb), public.track_order(uuid), public.normalize_phone(text) to anon, authenticated;
grant execute on function public.set_order_status(uuid, public.order_status, text, text), public.admin_create_staff(text, text, text, public.staff_role, text, text),
  public.admin_update_staff(uuid, public.staff_role, text, boolean, text), public.admin_set_password(uuid, text),
  public.report_summary(date, date, text), public.touch_updated_at() to authenticated;
alter default privileges in schema public revoke execute on functions from public, anon;
