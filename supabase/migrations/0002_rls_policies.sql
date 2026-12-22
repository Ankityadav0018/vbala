-- Vbala Row Level Security (Phase 3)
-- Enable RLS on EVERY table
alter table public.profiles enable row level security;
alter table public.addresses enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.wishlists enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payment_events enable row level security;
alter table public.reviews enable row level security;
alter table public.enquiries enable row level security;
alter table public.newsletter_subscribers enable row level security;

-- Security-definer helper for server-side & RLS admin checks
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Profiles
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Users can update own profile without escalating role"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

-- Addresses
create policy "Users manage own addresses"
  on public.addresses for all
  using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id);

-- Categories (public read, admin write)
create policy "Public can read categories"
  on public.categories for select
  using (true);

create policy "Admins manage categories"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- Products (public read active, admin full access)
create policy "Public can read active products"
  on public.products for select
  using (is_active = true or public.is_admin());

create policy "Admins manage products"
  on public.products for all
  using (public.is_admin())
  with check (public.is_admin());

-- Wishlists
create policy "Users manage own wishlists"
  on public.wishlists for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Cart items
create policy "Users manage own cart items"
  on public.cart_items for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Orders (users read own, admins read/update all; inserts happen via server/RPC)
create policy "Users read own orders"
  on public.orders for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Admins update orders"
  on public.orders for update
  using (public.is_admin())
  with check (public.is_admin());

-- Order items
create policy "Users read own order items"
  on public.order_items for select
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
    )
  );

-- Payment events (admin only; service role bypasses RLS)
create policy "Admins read payment events"
  on public.payment_events for select
  using (public.is_admin());

-- Reviews (public read, verified-buyer-only insert)
create policy "Public can read reviews"
  on public.reviews for select
  using (true);

create policy "Verified buyers can insert review"
  on public.reviews for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.orders o
      join public.order_items oi on oi.order_id = o.id
      where o.id = order_id
        and o.user_id = auth.uid()
        and o.status = 'delivered'
        and oi.product_id = product_id
    )
  );

create policy "Users can delete own reviews or admin"
  on public.reviews for delete
  using (auth.uid() = user_id or public.is_admin());

-- Enquiries (anyone can submit, admin reads/updates)
create policy "Anyone can submit enquiry"
  on public.enquiries for insert
  with check (true);

create policy "Admins manage enquiries"
  on public.enquiries for select
  using (public.is_admin());

create policy "Admins update enquiries"
  on public.enquiries for update
  using (public.is_admin())
  with check (public.is_admin());

-- Newsletter subscribers (anyone can subscribe, admin reads)
create policy "Anyone can subscribe to newsletter"
  on public.newsletter_subscribers for insert
  with check (true);

create policy "Admins read newsletter subscribers"
  on public.newsletter_subscribers for select
  using (public.is_admin());

-- Storage policies for product-images bucket
create policy "Public read product images"
  on storage.objects for select
  using (bucket_id = 'product-images');

create policy "Admins upload product images"
  on storage.objects for insert
  with check (bucket_id = 'product-images' and public.is_admin());

create policy "Admins update product images"
  on storage.objects for update
  using (bucket_id = 'product-images' and public.is_admin());

create policy "Admins delete product images"
  on storage.objects for delete
  using (bucket_id = 'product-images' and public.is_admin());
