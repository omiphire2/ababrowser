alter table public.posts
  add column if not exists quote_content text;

create table if not exists public.post_comment_likes (
  comment_id uuid not null references public.post_comments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

create table if not exists public.hidden_posts (
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

create table if not exists public.post_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null default 'spam_or_abuse',
  created_at timestamptz not null default now()
);

alter table public.post_comment_likes enable row level security;
alter table public.hidden_posts enable row level security;
alter table public.post_reports enable row level security;

drop policy if exists "comment_likes_select_all" on public.post_comment_likes;
create policy "comment_likes_select_all" on public.post_comment_likes for select using (true);

drop policy if exists "comment_likes_insert_own" on public.post_comment_likes;
create policy "comment_likes_insert_own" on public.post_comment_likes for insert
  with check (auth.uid() = user_id);

drop policy if exists "comment_likes_delete_own" on public.post_comment_likes;
create policy "comment_likes_delete_own" on public.post_comment_likes for delete
  using (auth.uid() = user_id);

drop policy if exists "hidden_posts_own" on public.hidden_posts;
create policy "hidden_posts_own" on public.hidden_posts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "post_reports_insert_own" on public.post_reports;
create policy "post_reports_insert_own" on public.post_reports for insert
  with check (auth.uid() = reporter_id);

notify pgrst, 'reload schema';
