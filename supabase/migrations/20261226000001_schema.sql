-- Dulty MVP schema.
-- "Credits" is the internal word. The UI always shows "יצירות".

-- Admins carry {"role":"admin"} in auth.users.raw_app_meta_data (users cannot edit app metadata).
create function public.is_admin() returns boolean
language sql stable set search_path = '' as $$
  select coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') = 'admin'
$$;

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '' check (char_length(name) <= 60),
  address text not null default 'n' check (address in ('m', 'f', 'n')),
  role text check (role in ('employee', 'self_employed', 'manager', 'retired', 'other')),
  current_tools text[] not null default '{}' check (cardinality(current_tools) <= 30),
  interests text[] not null default '{}' check (
    cardinality(interests) <= 3
    and interests <@ array['image', 'write', 'video', 'time', 'news', 'learn']
  ),
  update_channel text not null default 'whatsapp' check (update_channel in ('whatsapp', 'email')),
  update_contact text check (char_length(update_contact) <= 200),
  update_slot text not null default 'sun_morning'
    check (update_slot in ('sun_morning', 'thu_evening', 'fri_morning')),
  onboarded_at timestamptz,
  -- Billing fields: written by the server only (see the column grants below).
  plan text not null default 'trial' check (plan in ('trial', 'basic', 'plus')),
  monthly_credits int not null default 10 check (monthly_credits >= 0),
  renews_at timestamptz not null default now() + interval '7 days',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- catalog of external tools
create table public.tools (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  category text not null,                       -- short Hebrew label, e.g. "עורך סרטונים"
  tags text[] not null default '{}',            -- interests + work / business / leisure
  keywords text[] not null default '{}',        -- Hebrew words used to match requests
  description text not null,                    -- one plain sentence: what it gives you
  price text not null,
  difficulty smallint not null default 1 check (difficulty between 1 and 3),
  hebrew_support text not null default 'partial' check (hebrew_support in ('yes', 'partial', 'no')),
  url text not null check (url ~ '^https://'),
  guide_minutes smallint not null default 10,
  guide_steps text[] not null default '{}',
  status text not null default 'candidate' check (status in ('candidate', 'approved', 'hidden')),
  last_verified date,                           -- when a person last checked price and link
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- models Dulty runs itself
create table public.models (
  id text primary key,                          -- the id at the gateway, e.g. "vendor/name"
  gateway text not null check (gateway in ('openrouter', 'images')),
  category text not null check (category in ('text', 'image')),
  display_name text,
  cost_per_call numeric(12, 6),                 -- estimated USD
  credits_charged int not null default 0 check (credits_charged >= 0), -- per image for images
  status text not null default 'candidate' check (status in ('candidate', 'approved', 'hidden')),
  is_default boolean not null default false,
  needs_review boolean not null default false,  -- set by the sync when the cost changes
  synced_at timestamptz,
  created_at timestamptz not null default now(),
  check (not is_default or status = 'approved')
);
create unique index models_one_default on public.models (category) where is_default;

-- ---------------------------------------------------------------- weekly update
create table public.weekly_updates (
  id uuid primary key default gen_random_uuid(),
  week_start date not null unique,
  tool_slugs text[] not null check (cardinality(tool_slugs) >= 3), -- pool; each user sees 3 of it
  status text not null default 'draft' check (status in ('draft', 'approved')),
  created_at timestamptz not null default now()
);

create table public.update_feedback (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  tool_id uuid not null references public.tools (id) on delete cascade,
  value text not null check (value in ('tried', 'not_relevant')),
  created_at timestamptz not null default now(),
  primary key (user_id, tool_id)
);

create table public.saved_tools (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  tool_id uuid not null references public.tools (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, tool_id)
);

-- ---------------------------------------------------------------- chat
create table public.conversations (
  id uuid primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  created_at timestamptz not null default now()
);
create index conversations_user on public.conversations (user_id, created_at desc);

create table public.messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  reply jsonb,                                  -- structured answer (kind, tools, create)
  helpful boolean,
  created_at timestamptz not null default now()
);
create index messages_conversation on public.messages (conversation_id, id);
create index messages_user_day on public.messages (user_id, created_at);

-- ---------------------------------------------------------------- image studio + credits
create table public.generations (
  id uuid primary key,                          -- chosen by the client, makes requests idempotent
  user_id uuid not null references public.profiles (id) on delete cascade,
  template text not null,
  style text not null,
  description text not null,
  wording text,                                 -- what was sent to the image service
  tip text,                                     -- the same wording in Hebrew, for the user
  model_id text references public.models (id) on update cascade on delete set null,
  image_count smallint not null check (image_count between 1 and 4),
  credits_per_image int not null check (credits_per_image >= 0),
  status text not null default 'pending' check (status in ('pending', 'done', 'failed')),
  image_paths text[] not null default '{}',
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index generations_user on public.generations (user_id, created_at desc);
create index generations_pending on public.generations (created_at) where status = 'pending';

create table public.credit_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  delta int not null check (delta <> 0),
  reason text not null check (reason in ('trial', 'renewal', 'pack', 'generation', 'refund', 'adjustment')),
  generation_id uuid references public.generations (id) on delete cascade,
  external_ref text unique,                     -- payment id, so a webhook can safely repeat
  balance_after int not null check (balance_after >= 0),
  created_at timestamptz not null default now()
);
create index credit_ledger_user on public.credit_ledger (user_id, id desc);
-- A generation is charged once and refunded at most once.
create unique index credit_ledger_generation on public.credit_ledger (generation_id, reason)
  where generation_id is not null;

-- ================================================================ row level security
alter table public.profiles enable row level security;
alter table public.tools enable row level security;
alter table public.models enable row level security;
alter table public.weekly_updates enable row level security;
alter table public.update_feedback enable row level security;
alter table public.saved_tools enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.generations enable row level security;
alter table public.credit_ledger enable row level security;

-- Start from zero, then grant exactly what the app needs. Everything else goes through
-- edge functions using the service role.
revoke all on all tables in schema public from anon, authenticated;
grant all on all tables in schema public to service_role;
grant usage on all sequences in schema public to service_role;

grant select on public.profiles to authenticated;
grant update (name, address, role, current_tools, interests, update_channel, update_contact,
  update_slot, onboarded_at) on public.profiles to authenticated;
create policy "own profile: read" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy "own profile: update" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

grant select, insert, update, delete on public.tools, public.models, public.weekly_updates to authenticated;
create policy "approved tools: read" on public.tools for select to authenticated
  using (status = 'approved');
create policy "tools: admin" on public.tools for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "models: admin" on public.models for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "approved updates: read" on public.weekly_updates for select to authenticated
  using (status = 'approved');
create policy "updates: admin" on public.weekly_updates for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

grant select, insert, update, delete on public.update_feedback to authenticated;
create policy "own feedback" on public.update_feedback for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.saved_tools to authenticated;
create policy "own saved tools" on public.saved_tools for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select on public.conversations to authenticated;
create policy "own conversations: read" on public.conversations for select to authenticated
  using (user_id = (select auth.uid()));
grant select on public.messages to authenticated;
grant update (helpful) on public.messages to authenticated;
create policy "own messages: read" on public.messages for select to authenticated
  using (user_id = (select auth.uid()));
create policy "own messages: rate" on public.messages for update to authenticated
  using (user_id = (select auth.uid()) and role = 'assistant')
  with check (user_id = (select auth.uid()) and role = 'assistant');

grant select on public.generations to authenticated;
create policy "own generations: read" on public.generations for select to authenticated
  using (user_id = (select auth.uid()));
grant select on public.credit_ledger to authenticated;
create policy "own ledger: read" on public.credit_ledger for select to authenticated
  using (user_id = (select auth.uid()));
