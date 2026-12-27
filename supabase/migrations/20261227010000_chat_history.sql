-- NSRIT Examination Management System (EMS)
-- Persistent Per-User Chatbot History Migration (Idempotent)
-- Do not run automatically unless directed; apply in Supabase SQL Editor.

create table if not exists public.chat_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('student', 'staff', 'coe')),
  title text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_chat_conversations_user_updated
  on public.chat_conversations(user_id, updated_at desc);

create index if not exists idx_chat_messages_conversation_created
  on public.chat_messages(conversation_id, created_at asc);

create index if not exists idx_chat_messages_user_id
  on public.chat_messages(user_id);

drop trigger if exists trg_chat_conversations_touch_updated_at on public.chat_conversations;
create trigger trg_chat_conversations_touch_updated_at
  before update on public.chat_conversations
  for each row
  execute function public.touch_updated_at();

alter table public.chat_conversations enable row level security;
alter table public.chat_messages enable row level security;

revoke all on table public.chat_conversations from public, anon, authenticated;
revoke all on table public.chat_messages from public, anon, authenticated;
grant all on table public.chat_conversations to service_role;
grant all on table public.chat_messages to service_role;

/*
  SECURITY NOTE:
  Row Level Security is enabled on both public.chat_conversations and public.chat_messages
  with zero policies for anon or authenticated and privileges granted exclusively to
  service_role. All reads and writes go through the authenticated Express API which enforces
  user_id = authProfile.id and role = authProfile.role on every query.
*/
