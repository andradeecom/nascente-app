create table if not exists public.research_email_sends (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('free', 'pro')),
  sent_at timestamptz not null default now(),
  primary key (user_id, kind)
);

create table if not exists public.research_email_optouts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.research_email_sends enable row level security;
alter table public.research_email_optouts enable row level security;

create or replace function public.research_email_candidates(p_kind text, p_limit int default 50)
returns table (user_id uuid, email text, locale text, first_name text)
language sql
security definer
set search_path = public, auth
as $$
  select
    u.id,
    u.email::text,
    u.raw_user_meta_data ->> 'locale',
    split_part(coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', ''), ' ', 1)
  from auth.users u
  join public.profiles p on p.id = u.id
  where u.email is not null
    and u.email_confirmed_at is not null
    and not coalesce(u.is_anonymous, false)
    and not exists (select 1 from public.research_email_optouts o where o.user_id = u.id)
    and not exists (select 1 from public.research_email_sends s where s.user_id = u.id and s.kind = p_kind)
    and (
      (p_kind = 'free' and p.tier = 'free' and u.created_at <= now() - interval '3 days')
      or
      (p_kind = 'pro' and p.tier = 'pro' and coalesce(p.pro_since, p.updated_at) <= now() - interval '7 days')
    )
  order by u.created_at
  limit p_limit;
$$;

revoke all on function public.research_email_candidates(text, int) from public, anon, authenticated;
grant execute on function public.research_email_candidates(text, int) to service_role;
grant select, insert, delete on public.research_email_sends to service_role;
grant select, insert on public.research_email_optouts to service_role;
