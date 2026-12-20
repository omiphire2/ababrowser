alter table public.news_posts
  add column if not exists is_spotlight boolean not null default false,
  add column if not exists spotlight_only boolean not null default false,
  add column if not exists spotlight_order integer not null default 0;

create index if not exists idx_news_posts_spotlight
  on public.news_posts (is_spotlight, spotlight_order asc, created_at desc);

notify pgrst, 'reload schema';
