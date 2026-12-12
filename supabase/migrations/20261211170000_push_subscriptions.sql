create table if not exists public.push_subscriptions (
  endpoint text primary key,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_org_user on public.push_subscriptions (organization_id, user_id);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
