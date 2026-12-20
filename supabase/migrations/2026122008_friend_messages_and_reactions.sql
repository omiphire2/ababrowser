create table if not exists public.friend_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  body text,
  media_url text,
  media_type text check (media_type in ('image', 'video') or media_type is null),
  media_name text,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz,
  constraint sender_not_recipient check (sender_id <> recipient_id)
);

create index if not exists idx_friend_messages_pair_time
  on public.friend_messages (sender_id, recipient_id, created_at desc);

create table if not exists public.friend_message_reactions (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.friend_messages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reaction text not null,
  created_at timestamptz not null default now(),
  unique (message_id, user_id, reaction)
);

-- Helper: checks accepted friendship in either direction if a friends table exists
create or replace function public.are_friends(a uuid, b uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  matched boolean := false;
begin
  if a is null or b is null or a = b then
    return false;
  end if;

  if to_regclass('public.friendships') is not null then
    execute $q$
      select exists (
        select 1 from public.friendships
        where ((requester_id = $1 and addressee_id = $2) or (requester_id = $2 and addressee_id = $1))
          and coalesce(status, 'accepted') in ('accepted', 'friends')
      )
    $q$ into matched using a, b;
    if matched then return true; end if;
  end if;

  if to_regclass('public.friends') is not null then
    execute $q$
      select exists (
        select 1 from public.friends
        where ((user_id = $1 and friend_id = $2) or (user_id = $2 and friend_id = $1))
          and coalesce(status, 'accepted') in ('accepted', 'friends')
      )
    $q$ into matched using a, b;
    if matched then return true; end if;
  end if;

  return false;
end;
$$;

grant execute on function public.are_friends(uuid, uuid) to authenticated;

alter table public.friend_messages enable row level security;
alter table public.friend_message_reactions enable row level security;

drop policy if exists "Friends can read direct messages" on public.friend_messages;
create policy "Friends can read direct messages"
on public.friend_messages
for select to authenticated
using (
  (auth.uid() = sender_id or auth.uid() = recipient_id)
  and public.are_friends(sender_id, recipient_id)
);

drop policy if exists "Friends can send direct messages" on public.friend_messages;
create policy "Friends can send direct messages"
on public.friend_messages
for insert to authenticated
with check (
  auth.uid() = sender_id
  and public.are_friends(sender_id, recipient_id)
);

drop policy if exists "Sender can edit or soft-delete own message" on public.friend_messages;
create policy "Sender can edit or soft-delete own message"
on public.friend_messages
for update to authenticated
using (auth.uid() = sender_id)
with check (auth.uid() = sender_id);

drop policy if exists "Thread participants can read message reactions" on public.friend_message_reactions;
create policy "Thread participants can read message reactions"
on public.friend_message_reactions
for select to authenticated
using (
  exists (
    select 1 from public.friend_messages m
    where m.id = message_id
      and (m.sender_id = auth.uid() or m.recipient_id = auth.uid())
      and public.are_friends(m.sender_id, m.recipient_id)
  )
);

drop policy if exists "Thread participants can toggle own message reactions" on public.friend_message_reactions;
create policy "Thread participants can toggle own message reactions"
on public.friend_message_reactions
for all to authenticated
using (
  auth.uid() = user_id
  and exists (
    select 1 from public.friend_messages m
    where m.id = message_id
      and (m.sender_id = auth.uid() or m.recipient_id = auth.uid())
  )
)
with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.friend_messages m
    where m.id = message_id
      and (m.sender_id = auth.uid() or m.recipient_id = auth.uid())
  )
);

-- Storage bucket for friend chat images & videos (50MB cap)
insert into storage.buckets (id, name, public, file_size_limit)
values ('chat-media', 'chat-media', true, 52428800)
on conflict (id) do nothing;

drop policy if exists "Auth upload chat media" on storage.objects;
create policy "Auth upload chat media"
on storage.objects for insert to authenticated
with check (bucket_id = 'chat-media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Public read chat media" on storage.objects;
create policy "Public read chat media"
on storage.objects for select to anon, authenticated
using (bucket_id = 'chat-media');

notify pgrst, 'reload schema';
