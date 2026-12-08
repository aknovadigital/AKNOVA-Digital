-- AKNOVA Business Manager — run this in the SQL Editor of a NEW, AKNOVA-only Supabase project.
-- Do NOT run this in a client's Supabase project.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'AKNOVA Owner',
  role text not null default 'owner' check (role = 'owner'),
  created_at timestamptz not null default now()
);

create or replace function public.is_aknova_owner()
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'owner');
$$;

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  company text,
  email text,
  phone text,
  address text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id) on delete set null,
  name text not null,
  description text,
  status text not null default 'in_progress' check (status in ('lead','in_progress','on_hold','completed','cancelled')),
  start_date date,
  due_date date,
  completed_date date,
  quoted_amount numeric(12,2) not null default 0 check (quoted_amount >= 0),
  domain_cost numeric(12,2) not null default 0,
  hosting_cost numeric(12,2) not null default 0,
  other_cost numeric(12,2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete set null,
  client_id uuid references public.clients(id) on delete set null,
  amount numeric(12,2) not null check (amount > 0),
  payment_method text not null check (payment_method in ('cash','upi','bank')),
  payment_date date not null default current_date,
  transaction_reference text,
  notes text,
  receipt_number text not null unique default ('AKN-R-' || to_char(now(),'YYYY') || '-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8))),
  created_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete set null,
  title text not null,
  category text not null default 'Other',
  amount numeric(12,2) not null check (amount >= 0),
  expense_date date not null default current_date,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  client_id uuid references public.clients(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  issue_date date not null default current_date,
  due_date date,
  description text not null,
  subtotal numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  status text not null default 'unpaid' check (status in ('unpaid','partially_paid','paid','cancelled')),
  notes text,
  created_at timestamptz not null default now()
);

-- Enable RLS on every business table.
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.projects enable row level security;
alter table public.payments enable row level security;
alter table public.expenses enable row level security;
alter table public.invoices enable row level security;

-- Owner profile can read only their own row. The owner row is inserted manually after signup.
drop policy if exists "owner reads own profile" on public.profiles;
create policy "owner reads own profile" on public.profiles for select to authenticated using (id = auth.uid() and role = 'owner');

do $$
declare t text;
begin
  foreach t in array array['clients','projects','payments','expenses','invoices'] loop
    execute format('drop policy if exists "owner full access" on public.%I', t);
    execute format('create policy "owner full access" on public.%I for all to authenticated using (public.is_aknova_owner()) with check (public.is_aknova_owner())', t);
  end loop;
end $$;

-- Optional: restrict Auth signups in Supabase Dashboard after creating the owner login.
-- Authentication > Providers > Email: disable public signups once your owner account exists.
