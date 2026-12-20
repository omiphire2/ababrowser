-- Posts (supports reposts via repost_of_id)
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  author_email text,
  content text not null check (char_length(trim(content)) > 0),
  media_url text,
  repost_of_id uuid references public.posts(id) on delete set null,
  shares_count integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.posts
  add column if not exists author_id uuid references auth.users(id) on delete cascade,
  add column if not exists author_email text,
  add column if not exists media_url text,
  add column if not exists repost_of_id uuid references public.posts(id) on delete set null,
  add column if not exists shares_count integer not null default 0,
  add column if not exists created_at timestamptz not null default now();

-- Likes
create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- Comments (matches existing user_id / user_email schema)
create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  user_email text,
  body text not null check (char_length(trim(body)) > 0),
  created_at timestamptz not null default now()
);

alter table public.post_comments
  add column if not exists user_id uuid references auth.users(id) on delete cascade,
  add column if not exists user_email text,
  add column if not exists body text,
  add column if not exists created_at timestamptz not null default now();

-- Direct Messages
create table if not exists public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(trim(body)) > 0),
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint dm_no_self check (sender_id <> recipient_id)
);

create index if not exists idx_posts_created_at on public.posts(created_at desc);
create index if not exists idx_post_comments_post_id on public.post_comments(post_id, created_at asc);
create index if not exists idx_dm_pair_time on public.direct_messages(sender_id, recipient_id, created_at asc);

-- Helper RPC to safely increment share counter
create or replace function public.increment_post_shares(target_post_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_count integer;
begin
  update public.posts
  set shares_count = shares_count + 1
  where id = target_post_id
  returning shares_count into new_count;
  return coalesce(new_count, 0);
end;
$$;

-- Row Level Security
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_comments enable row level security;
alter table public.direct_messages enable row level security;

-- Posts policies
drop policy if exists "posts_select_all" on public.posts;
create policy "posts_select_all" on public.posts for select using (true);

drop policy if exists "posts_insert_auth" on public.posts;
create policy "posts_insert_auth" on public.posts for insert
  with check (auth.uid() = author_id);

drop policy if exists "posts_delete_own" on public.posts;
create policy "posts_delete_own" on public.posts for delete
  using (auth.uid() = author_id);

-- Likes policies
drop policy if exists "likes_select_all" on public.post_likes;
create policy "likes_select_all" on public.post_likes for select using (true);

drop policy if exists "likes_insert_own" on public.post_likes;
create policy "likes_insert_own" on public.post_likes for insert
  with check (auth.uid() = user_id);

drop policy if exists "likes_delete_own" on public.post_likes;
create policy "likes_delete_own" on public.post_likes for delete
  using (auth.uid() = user_id);

-- Comments policies (using user_id)
drop policy if exists "comments_select_all" on public.post_comments;
create policy "comments_select_all" on public.post_comments for select using (true);

drop policy if exists "comments_insert_own" on public.post_comments;
create policy "comments_insert_own" on public.post_comments for insert
  with check (auth.uid() = user_id);

drop policy if exists "comments_delete_own" on public.post_comments;
create policy "comments_delete_own" on public.post_comments for delete
  using (auth.uid() = user_id);

-- Direct messages policies (participants only)
drop policy if exists "dm_select_participants" on public.direct_messages;
create policy "dm_select_participants" on public.direct_messages for select
  using (auth.uid() = sender_id or auth.uid() = recipient_id);

drop policy if exists "dm_insert_sender" on public.direct_messages;
create policy "dm_insert_sender" on public.direct_messages for insert
  with check (auth.uid() = sender_id);

drop policy if exists "dm_update_recipient_read" on public.direct_messages;
create policy "dm_update_recipient_read" on public.direct_messages for update
  using (auth.uid() = recipient_id)
  with check (auth.uid() = recipient_id);

-- Realtime publication for live feed & DMs
do $$
begin
  alter publication supabase_realtime add table public.posts;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.post_likes;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.post_comments;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.direct_messages;
exception when duplicate_object then null;
end $$;

notify pgrst, 'reload schema';
