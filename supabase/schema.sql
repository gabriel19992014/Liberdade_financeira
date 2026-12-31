create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  name text not null,
  security_question text not null,
  security_answer_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id text primary key,
  user_id uuid not null references public.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense', 'savings')),
  classification text,
  category text not null,
  amount numeric(14, 2) not null,
  description text,
  date date not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_transactions_user_id on public.transactions(user_id);
create index if not exists idx_transactions_date on public.transactions(date);

create or replace function public.replace_user_transactions(
  p_user_id uuid,
  p_transactions jsonb
)
returns void
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
begin
  if jsonb_typeof(p_transactions) is distinct from 'array' then
    raise exception 'Transactions payload must be a JSON array';
  end if;

  delete from public.transactions
  where user_id = p_user_id;

  insert into public.transactions (
    id,
    user_id,
    type,
    classification,
    category,
    amount,
    description,
    date
  )
  select
    item.id,
    p_user_id,
    item.type,
    item.classification,
    item.category,
    item.amount,
    item.description,
    item.date
  from jsonb_to_recordset(p_transactions) as item(
    id text,
    type text,
    classification text,
    category text,
    amount numeric,
    description text,
    date date
  );
end;
$$;

revoke all on function public.replace_user_transactions(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.replace_user_transactions(uuid, jsonb) to service_role;
