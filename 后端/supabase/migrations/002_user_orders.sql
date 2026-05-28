-- 雷霆外卖 · 用户点菜记录表
-- 在 Supabase Dashboard → SQL Editor 中执行

create table if not exists public.user_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  dish_name text not null,
  dish_price numeric(10, 2),
  quantity integer not null default 1 check (quantity > 0),
  order_time timestamptz not null default timezone('utc'::text, now())
);

comment on table public.user_orders is '用户点菜记录';

create index if not exists user_orders_user_id_idx on public.user_orders (user_id);
create index if not exists user_orders_order_time_idx on public.user_orders (order_time desc);

alter table public.user_orders enable row level security;

drop policy if exists "user_orders_select_own" on public.user_orders;
create policy "user_orders_select_own"
  on public.user_orders for select
  using (auth.uid() = user_id);

drop policy if exists "user_orders_insert_own" on public.user_orders;
create policy "user_orders_insert_own"
  on public.user_orders for insert
  with check (auth.uid() = user_id);

-- 禁止用户修改/删除他人记录（后端 service role 仍可管理）
drop policy if exists "user_orders_update_own" on public.user_orders;
create policy "user_orders_update_own"
  on public.user_orders for update
  using (auth.uid() = user_id);

drop policy if exists "user_orders_delete_own" on public.user_orders;
create policy "user_orders_delete_own"
  on public.user_orders for delete
  using (auth.uid() = user_id);
