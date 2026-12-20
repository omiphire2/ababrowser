create table if not exists public.news_likes (
  news_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (news_id, user_id)
);

create table if not exists public.news_comments (
  id uuid primary key default gen_random_uuid(),
  news_id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  user_email text,
  body text not null check (char_length(trim(body)) > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.news_comment_likes (
  comment_id uuid not null references public.news_comments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

create table if not exists public.hidden_news (
  user_id uuid not null references auth.users(id) on delete cascade,
  news_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, news_id)
);

create table if not exists public.news_reports (
  id uuid primary key default gen_random_uuid(),
  news_id text not null,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null default 'user_reported',
  created_at timestamptz not null default now()
);

create index if not exists idx_news_comments_news_id on public.news_comments(news_id, created_at asc);

alter table public.news_likes enable row level security;
alter table public.news_comments enable row level security;
alter table public.news_comment_likes enable row level security;
alter table public.hidden_news enable row level security;
alter table public.news_reports enable row level security;

drop policy if exists "news_likes_select_all" on public.news_likes;
create policy "news_likes_select_all" on public.news_likes for select using (true);
drop policy if exists "news_likes_own" on public.news_likes;
create policy "news_likes_own" on public.news_likes for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "news_comments_select_all" on public.news_comments;
create policy "news_comments_select_all" on public.news_comments for select using (true);
drop policy if exists "news_comments_insert_own" on public.news_comments;
create policy "news_comments_insert_own" on public.news_comments for insert
  with check (auth.uid() = user_id);
drop policy if exists "news_comments_delete_own" on public.news_comments;
create policy "news_comments_delete_own" on public.news_comments for delete
  using (auth.uid() = user_id);

drop policy if exists "news_comment_likes_select_all" on public.news_comment_likes;
create policy "news_comment_likes_select_all" on public.news_comment_likes for select using (true);
drop policy if exists "news_comment_likes_own" on public.news_comment_likes;
create policy "news_comment_likes_own" on public.news_comment_likes for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "hidden_news_own" on public.hidden_news;
create policy "hidden_news_own" on public.hidden_news for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "news_reports_insert_own" on public.news_reports;
create policy "news_reports_insert_own" on public.news_reports for insert
  with check (auth.uid() = reporter_id);

do $$
begin
  alter publication supabase_realtime add table public.news_likes;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.news_comments;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.news_comment_likes;
exception when duplicate_object then null;
end $$;

notify pgrst, 'reload schema';
