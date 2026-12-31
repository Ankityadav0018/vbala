-- Vbala Admin Roles, Invites, User Blocking, and Immutable Audit Log

-- 1. Expand profiles for super_admin, invite lineage, and user blocking
alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('customer', 'admin', 'super_admin'));

alter table public.profiles
  add column if not exists invited_by uuid references public.profiles(id) on delete set null,
  add column if not exists is_blocked boolean not null default false,
  add column if not exists blocked_at timestamptz;

-- 2. Security-definer role helpers (blocked users never count as admin)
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
    where id = auth.uid()
      and role in ('admin', 'super_admin')
      and is_blocked = false
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'super_admin'
      and is_blocked = false
  );
$$;

-- 3. Prevent users from changing their own role, invited_by, or block status
drop policy if exists "Users can update own profile without escalating role" on public.profiles;

create policy "Users can update own profile without escalating role"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
    and is_blocked = (select p.is_blocked from public.profiles p where p.id = auth.uid())
    and invited_by is not distinct from (select p.invited_by from public.profiles p where p.id = auth.uid())
  );

-- 4. Protect the last super_admin from removal or demotion
create or replace function public.protect_last_super_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  remaining_super_admins integer;
begin
  if tg_op = 'DELETE' then
    if old.role = 'super_admin' then
      select count(*) into remaining_super_admins
      from public.profiles
      where role = 'super_admin' and id <> old.id;
      if remaining_super_admins = 0 then
        raise exception 'Cannot delete the last super_admin';
      end if;
    end if;
    return old;
  end if;

  if tg_op = 'UPDATE' then
    if old.role = 'super_admin' and new.role <> 'super_admin' then
      select count(*) into remaining_super_admins
      from public.profiles
      where role = 'super_admin' and id <> old.id;
      if remaining_super_admins = 0 then
        raise exception 'Cannot demote the last super_admin';
      end if;
    end if;
    return new;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_last_super_admin on public.profiles;
create trigger trg_protect_last_super_admin
  before update or delete on public.profiles
  for each row execute function public.protect_last_super_admin();

-- 5. Admin Invites (24-hour expiring, hashed token)
create table if not exists public.admin_invites (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  role text not null check (role in ('admin', 'super_admin')),
  token_hash text not null unique,
  invited_by uuid not null references public.profiles(id) on delete cascade,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_invites_email on public.admin_invites(lower(email));

alter table public.admin_invites enable row level security;

create policy "Admins read admin invites"
  on public.admin_invites for select
  using (public.is_admin());

create policy "Admins create admin invites within role scope"
  on public.admin_invites for insert
  with check (
    public.is_admin()
    and invited_by = auth.uid()
    and (role = 'admin' or public.is_super_admin())
  );

create policy "Admins revoke invites they created or super_admin revokes any"
  on public.admin_invites for update
  using (
    public.is_super_admin()
    or (public.is_admin() and invited_by = auth.uid())
  )
  with check (
    public.is_super_admin()
    or (public.is_admin() and invited_by = auth.uid())
  );

-- 6. Immutable Admin Audit Log
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_email text,
  actor_role text,
  action text not null,
  target_type text,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_logs_created_at
  on public.admin_audit_logs(created_at desc);

alter table public.admin_audit_logs enable row level security;

create policy "Admins can read audit logs"
  on public.admin_audit_logs for select
  using (public.is_admin());

-- Prevent any modification or deletion of audit logs (even by admins or service role)
create or replace function public.prevent_audit_log_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'admin_audit_logs is immutable and cannot be updated or deleted';
end;
$$;

drop trigger if exists trg_immutable_audit_logs on public.admin_audit_logs;
create trigger trg_immutable_audit_logs
  before update or delete on public.admin_audit_logs
  for each row execute function public.prevent_audit_log_mutation();
