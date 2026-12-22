-- Vbala Atomic Stock & Order RPCs (Phase 3)
-- Prevents negative stock and handles duplicate Razorpay webhooks idempotently.

create or replace function public.decrement_stock_for_order(p_order_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item record;
  v_rows integer;
begin
  -- Lock order row first
  perform 1 from public.orders where id = p_order_id for update;

  for v_item in
    select product_id, quantity
    from public.order_items
    where order_id = p_order_id
    order by product_id
  loop
    update public.products
    set stock = stock - v_item.quantity
    where id = v_item.product_id
      and stock >= v_item.quantity;

    get diagnostics v_rows = row_count;
    if v_rows = 0 then
      raise exception 'Insufficient stock for product %', v_item.product_id;
    end if;
  end loop;

  return true;
end;
$$;

create or replace function public.confirm_razorpay_payment_atomic(
  p_order_id uuid,
  p_razorpay_payment_id text,
  p_event_id text,
  p_event_type text,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
begin
  -- Idempotency check on event_id
  if p_event_id is not null and exists (
    select 1 from public.payment_events where razorpay_event_id = p_event_id
  ) then
    return jsonb_build_object('status', 'duplicate_ignored');
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order % not found', p_order_id;
  end if;

  -- Already paid? Record event if provided and return idempotently
  if v_order.payment_status = 'paid' then
    if p_event_id is not null then
      insert into public.payment_events (razorpay_event_id, event_type, order_id, payload)
      values (p_event_id, p_event_type, p_order_id, p_payload)
      on conflict (razorpay_event_id) do nothing;
    end if;
    return jsonb_build_object('status', 'already_paid');
  end if;

  -- Atomically decrement stock
  perform public.decrement_stock_for_order(p_order_id);

  update public.orders
  set
    payment_status = 'paid',
    status = case when status = 'pending' then 'confirmed' else status end,
    razorpay_payment_id = coalesce(p_razorpay_payment_id, razorpay_payment_id)
  where id = p_order_id;

  if p_event_id is not null then
    insert into public.payment_events (razorpay_event_id, event_type, order_id, payload)
    values (p_event_id, p_event_type, p_order_id, p_payload)
    on conflict (razorpay_event_id) do nothing;
  end if;

  return jsonb_build_object('status', 'confirmed');
end;
$$;
