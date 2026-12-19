-- NSRIT Examination Management System (EMS)
-- Core Supabase PostgreSQL Schema (Idempotent)

-- ============================================================================
-- 1. TABLES
-- ============================================================================

create table if not exists public.branches (
  code text primary key,
  name text not null
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  role text not null default 'student' check (role in ('student', 'staff', 'coe')),
  roll_number text unique,
  branch_code text references public.branches(code),
  phone text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.student_roster (
  roll_number text primary key,
  full_name text not null,
  branch_code text references public.branches(code),
  batch text,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

create table if not exists public.services (
  code text primary key,
  name text not null,
  category text not null,
  fee numeric not null default 0,
  active boolean not null default true,
  description text
);

create table if not exists public.service_fields (
  id uuid primary key default gen_random_uuid(),
  service_code text not null references public.services(code) on delete cascade,
  key text not null,
  label text not null,
  type text not null,
  required boolean not null default false,
  sort_order integer not null default 0,
  unique (service_code, key)
);

create table if not exists public.service_documents (
  id uuid primary key default gen_random_uuid(),
  service_code text not null references public.services(code) on delete cascade,
  doc_key text not null,
  label text not null,
  required boolean not null default true,
  unique (service_code, doc_key)
);

create table if not exists public.applications (
  id text primary key,
  student_id uuid not null references public.profiles(id),
  service_code text not null references public.services(code),
  status text not null default 'submitted' check (
    status in (
      'submitted',
      'resubmitted',
      'correction_requested',
      'college_approved',
      'forwarded',
      'issued',
      'rejected'
    )
  ),
  details jsonb not null default '{}'::jsonb,
  delivery_mode text not null default 'collection' check (delivery_mode in ('collection', 'post')),
  delivery_state text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.application_documents (
  id uuid primary key default gen_random_uuid(),
  application_id text not null references public.applications(id) on delete cascade,
  doc_key text not null,
  label text not null,
  unique (application_id, doc_key)
);

create table if not exists public.document_versions (
  id uuid primary key default gen_random_uuid(),
  application_document_id uuid not null references public.application_documents(id) on delete cascade,
  version integer not null default 1,
  storage_path text not null,
  file_name text not null,
  mime_type text,
  size_bytes bigint,
  review_status text not null default 'pending' check (
    review_status in ('pending', 'approved', 'changes_requested')
  ),
  review_note text,
  reviewed_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (application_document_id, version)
);

create table if not exists public.application_events (
  id uuid primary key default gen_random_uuid(),
  application_id text not null references public.applications(id) on delete cascade,
  actor_id uuid references public.profiles(id),
  actor_name text not null,
  action text not null,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  certificate_no text not null unique,
  application_id text not null references public.applications(id),
  type text not null,
  holder_name text not null,
  roll_number text not null,
  issued_at timestamptz not null default now(),
  status text not null default 'valid' check (status in ('valid', 'revoked')),
  prev_hash text,
  hash text not null
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  link text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  category text not null,
  branch_code text references public.branches(code),
  pinned boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  application_id text references public.applications(id) on delete set null,
  subject text not null,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

create table if not exists public.ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  sender_id uuid not null references public.profiles(id),
  message text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.collection_bookings (
  id uuid primary key default gen_random_uuid(),
  application_id text not null unique references public.applications(id) on delete cascade,
  slot_date date not null,
  slot_time text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  actor_name text not null,
  action text not null,
  target_id text,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 2. INDEXES
-- ============================================================================

create index if not exists idx_profiles_branch_code on public.profiles(branch_code);
create index if not exists idx_student_roster_branch_code on public.student_roster(branch_code);
create index if not exists idx_service_fields_service_code on public.service_fields(service_code);
create index if not exists idx_service_documents_service_code on public.service_documents(service_code);

create index if not exists idx_applications_student_id on public.applications(student_id);
create index if not exists idx_applications_service_code on public.applications(service_code);
create index if not exists idx_applications_status on public.applications(status);

create index if not exists idx_application_documents_application_id on public.application_documents(application_id);
create index if not exists idx_document_versions_application_document_id on public.document_versions(application_document_id);
create index if not exists idx_document_versions_reviewed_by on public.document_versions(reviewed_by);

create index if not exists idx_application_events_application_id on public.application_events(application_id);
create index if not exists idx_application_events_actor_id on public.application_events(actor_id);

create index if not exists idx_certificates_application_id on public.certificates(application_id);
create index if not exists idx_notifications_user_id on public.notifications(user_id);

create index if not exists idx_announcements_branch_code on public.announcements(branch_code);
create index if not exists idx_announcements_created_by on public.announcements(created_by);

create index if not exists idx_support_tickets_student_id on public.support_tickets(student_id);
create index if not exists idx_support_tickets_application_id on public.support_tickets(application_id);

create index if not exists idx_ticket_messages_ticket_id on public.ticket_messages(ticket_id);
create index if not exists idx_ticket_messages_sender_id on public.ticket_messages(sender_id);

create index if not exists idx_audit_log_actor_id on public.audit_log(actor_id);

-- ============================================================================
-- 3. FUNCTIONS & TRIGGERS
-- ============================================================================

-- Touch updated_at timestamp on row updates
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_touch_updated_at on public.profiles;
create trigger trg_profiles_touch_updated_at
  before update on public.profiles
  for each row
  execute function public.touch_updated_at();

drop trigger if exists trg_applications_touch_updated_at on public.applications;
create trigger trg_applications_touch_updated_at
  before update on public.applications
  for each row
  execute function public.touch_updated_at();

-- Enforce valid application status transitions
create or replace function public.enforce_application_status_transition()
returns trigger
language plpgsql
as $$
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  if old.status in ('submitted', 'resubmitted')
     and new.status in ('correction_requested', 'college_approved', 'forwarded', 'rejected') then
    return new;
  elsif old.status = 'college_approved'
     and new.status in ('forwarded', 'correction_requested', 'rejected') then
    return new;
  elsif old.status = 'correction_requested'
     and new.status in ('submitted', 'resubmitted', 'rejected') then
    return new;
  elsif old.status = 'forwarded'
     and new.status in ('issued', 'correction_requested', 'rejected') then
    return new;
  end if;

  raise exception 'Illegal application status transition from "%" to "%"', old.status, new.status;
end;
$$;

drop trigger if exists trg_applications_status_transition on public.applications;
create trigger trg_applications_status_transition
  before update on public.applications
  for each row
  execute function public.enforce_application_status_transition();

-- Block UPDATE and DELETE on append-only tables
create or replace function public.block_immutable_row_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Table %.% is immutable; % is not permitted', tg_table_schema, tg_table_name, tg_op;
end;
$$;

drop trigger if exists trg_application_events_immutable on public.application_events;
create trigger trg_application_events_immutable
  before update or delete on public.application_events
  for each row
  execute function public.block_immutable_row_mutation();

drop trigger if exists trg_audit_log_immutable on public.audit_log;
create trigger trg_audit_log_immutable
  before update or delete on public.audit_log
  for each row
  execute function public.block_immutable_row_mutation();

-- Block TRUNCATE on audit_log
create or replace function public.block_audit_log_truncate()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Table public.audit_log cannot be truncated';
end;
$$;

drop trigger if exists trg_audit_log_no_truncate on public.audit_log;
create trigger trg_audit_log_no_truncate
  before truncate on public.audit_log
  for each statement
  execute function public.block_audit_log_truncate();

-- Block DELETE on certificates and block UPDATE on any column except status
create or replace function public.enforce_certificates_immutability()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Table public.certificates is immutable; DELETE is not permitted';
  end if;

  if new.id is distinct from old.id
     or new.certificate_no is distinct from old.certificate_no
     or new.application_id is distinct from old.application_id
     or new.type is distinct from old.type
     or new.holder_name is distinct from old.holder_name
     or new.roll_number is distinct from old.roll_number
     or new.issued_at is distinct from old.issued_at
     or new.prev_hash is distinct from old.prev_hash
     or new.hash is distinct from old.hash then
    raise exception 'Only the status column may be updated on public.certificates';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_certificates_immutable on public.certificates;
create trigger trg_certificates_immutable
  before update or delete on public.certificates
  for each row
  execute function public.enforce_certificates_immutability();

-- Provision profile row when a new auth.users account is created.
-- Any metadata role other than 'student' is ignored so self-signup can never
-- escalate privileges to 'staff' or 'coe'.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_meta_role text;
  v_role text;
  v_full_name text;
  v_roll_number text;
begin
  v_meta_role := lower(coalesce(new.raw_user_meta_data->>'role', ''));
  if v_meta_role = 'student' then
    v_role := 'student';
  else
    v_role := 'student';
  end if;

  v_full_name := coalesce(
    nullif(trim(coalesce(new.raw_user_meta_data->>'full_name', '')), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    ''
  );
  v_roll_number := nullif(trim(coalesce(new.raw_user_meta_data->>'roll_number', '')), '');

  insert into public.profiles (id, full_name, email, role, roll_number)
  values (new.id, v_full_name, new.email, v_role, v_roll_number)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.branches enable row level security;
alter table public.profiles enable row level security;
alter table public.student_roster enable row level security;
alter table public.services enable row level security;
alter table public.service_fields enable row level security;
alter table public.service_documents enable row level security;
alter table public.applications enable row level security;
alter table public.application_documents enable row level security;
alter table public.document_versions enable row level security;
alter table public.application_events enable row level security;
alter table public.certificates enable row level security;
alter table public.notifications enable row level security;
alter table public.announcements enable row level security;
alter table public.support_tickets enable row level security;
alter table public.ticket_messages enable row level security;
alter table public.collection_bookings enable row level security;
alter table public.app_settings enable row level security;
alter table public.audit_log enable row level security;

/*
  SECURITY MODEL NOTE:
  Row Level Security is enabled on every public table with zero RLS policies and
  zero grants to `anon` or `authenticated`. Because Supabase's `anon` and
  `authenticated` roles are denied by default when RLS is enabled without
  matching policies, browsers cannot query, insert, update, or delete any table
  directly via PostgREST/Supabase client keys. All data access and role-based
  authorization go strictly through the Express backend using the `service_role`
  key (which bypasses RLS), ensuring central enforcement of student/staff/CoE
  permissions, status workflow validation, and audit logging.
*/
