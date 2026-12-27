-- NSRIT Examination Management System (EMS)
-- Portal Features Migration: Circulars, Targeted/Scheduled Notifications, Web Push,
-- Document Ownership & Full Application Lifecycle (Idempotent)

-- ============================================================================
-- 1. APPLICATIONS LIFECYCLE & METADATA EXTENSIONS
-- ============================================================================

alter table public.applications
  add column if not exists purpose text,
  add column if not exists remarks text,
  add column if not exists assigned_to text,
  add column if not exists delivery_address text,
  add column if not exists payment jsonb not null default '{}'::jsonb,
  add column if not exists certificate_number text;

-- Replace status check constraint to support full Student -> Staff -> CoE workflow
alter table public.applications drop constraint if exists applications_status_check;
alter table public.applications
  add constraint applications_status_check check (
    status in (
      'submitted',
      'resubmitted',
      'under_verification',
      'correction_requested',
      'college_approved',
      'processing',
      'forwarded',
      'ready',
      'issued',
      'rejected'
    )
  );

create or replace function public.enforce_application_status_transition()
returns trigger
language plpgsql
as $$
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  if old.status in ('submitted', 'resubmitted')
     and new.status in (
       'under_verification',
       'correction_requested',
       'college_approved',
       'processing',
       'forwarded',
       'ready',
       'issued',
       'rejected'
     ) then
    return new;
  elsif old.status = 'under_verification'
     and new.status in (
       'correction_requested',
       'college_approved',
       'processing',
       'forwarded',
       'ready',
       'issued',
       'rejected'
     ) then
    return new;
  elsif old.status = 'correction_requested'
     and new.status in ('submitted', 'resubmitted', 'under_verification', 'rejected') then
    return new;
  elsif old.status = 'college_approved'
     and new.status in ('processing', 'forwarded', 'ready', 'issued', 'correction_requested', 'rejected') then
    return new;
  elsif old.status = 'processing'
     and new.status in ('forwarded', 'ready', 'issued', 'correction_requested', 'rejected') then
    return new;
  elsif old.status = 'forwarded'
     and new.status in ('ready', 'issued', 'correction_requested', 'rejected') then
    return new;
  elsif old.status = 'ready'
     and new.status in ('issued', 'rejected') then
    return new;
  end if;

  raise exception 'Illegal application status transition from "%" to "%"', old.status, new.status;
end;
$$;

-- ============================================================================
-- 2. CERTIFICATES METADATA EXTENSIONS
-- ============================================================================

alter table public.certificates
  add column if not exists course text,
  add column if not exists branch text,
  add column if not exists regulation text,
  add column if not exists year_of_passing text,
  add column if not exists cgpa numeric,
  add column if not exists division text,
  add column if not exists signed_by text,
  add column if not exists remarks text;

create index if not exists idx_certificates_roll_number on public.certificates(roll_number);

-- ============================================================================
-- 3. CIRCULAR & ANNOUNCEMENT MANAGEMENT
-- ============================================================================

alter table public.announcements
  add column if not exists ref_number text,
  add column if not exists department_code text references public.branches(code),
  add column if not exists target_role text not null default 'all',
  add column if not exists target_user_ids uuid[],
  add column if not exists publication_date timestamptz not null default now(),
  add column if not exists expiry_date timestamptz,
  add column if not exists attachment_path text,
  add column if not exists attachment_name text,
  add column if not exists attachment_mime text,
  add column if not exists attachment_size bigint,
  add column if not exists priority text not null default 'normal',
  add column if not exists status text not null default 'published',
  add column if not exists metadata jsonb not null default '{}'::jsonb,
  add column if not exists updated_at timestamptz not null default now();

alter table public.announcements drop constraint if exists announcements_target_role_check;
alter table public.announcements
  add constraint announcements_target_role_check check (
    target_role in ('all', 'student', 'staff', 'coe')
  );

alter table public.announcements drop constraint if exists announcements_priority_check;
alter table public.announcements
  add constraint announcements_priority_check check (
    priority in ('normal', 'important', 'urgent')
  );

alter table public.announcements drop constraint if exists announcements_status_check;
alter table public.announcements
  add constraint announcements_status_check check (
    status in ('draft', 'published', 'archived')
  );

create unique index if not exists idx_announcements_ref_number_unique
  on public.announcements(ref_number)
  where ref_number is not null;

create index if not exists idx_announcements_status_pub
  on public.announcements(status, publication_date desc);

drop trigger if exists trg_announcements_touch_updated_at on public.announcements;
create trigger trg_announcements_touch_updated_at
  before update on public.announcements
  for each row
  execute function public.touch_updated_at();

create table if not exists public.circular_reads (
  id uuid primary key default gen_random_uuid(),
  circular_id uuid not null references public.announcements(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  read_at timestamptz not null default now(),
  unique (circular_id, user_id)
);

create index if not exists idx_circular_reads_circular_id on public.circular_reads(circular_id);
create index if not exists idx_circular_reads_user_id on public.circular_reads(user_id);

-- ============================================================================
-- 4. PERSISTENT NOTIFICATIONS, SCHEDULING, WEB PUSH & DELIVERY LOGS
-- ============================================================================

alter table public.notifications
  add column if not exists type text not null default 'info',
  add column if not exists category text not null default 'general',
  add column if not exists target_role text,
  add column if not exists reference_type text,
  add column if not exists reference_id text,
  add column if not exists scheduled_for timestamptz,
  add column if not exists sent_at timestamptz default now(),
  add column if not exists delivery_status text not null default 'sent',
  add column if not exists delivery_error text,
  add column if not exists retry_count integer not null default 0,
  add column if not exists dedupe_key text,
  add column if not exists created_by uuid references public.profiles(id),
  add column if not exists metadata jsonb not null default '{}'::jsonb;

alter table public.notifications drop constraint if exists notifications_delivery_status_check;
alter table public.notifications
  add constraint notifications_delivery_status_check check (
    delivery_status in ('pending', 'scheduled', 'sent', 'failed')
  );

create unique index if not exists idx_notifications_user_dedupe_unique
  on public.notifications(user_id, dedupe_key)
  where dedupe_key is not null;

create index if not exists idx_notifications_scheduled
  on public.notifications(delivery_status, scheduled_for)
  where delivery_status in ('scheduled', 'pending');

create index if not exists idx_notifications_created_by
  on public.notifications(created_by);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  active boolean not null default true,
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_push_subscriptions_user_id on public.push_subscriptions(user_id);

create table if not exists public.notification_deliveries (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid references public.notifications(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  channel text not null check (channel in ('in_app', 'push', 'email')),
  status text not null check (status in ('sent', 'failed', 'skipped')),
  error_message text,
  provider_message_id text,
  attempted_at timestamptz not null default now()
);

create index if not exists idx_notification_deliveries_notification_id
  on public.notification_deliveries(notification_id);
create index if not exists idx_notification_deliveries_user_id
  on public.notification_deliveries(user_id);

-- ============================================================================
-- 5. AUDIT LOG METADATA
-- ============================================================================

alter table public.audit_log
  add column if not exists metadata jsonb not null default '{}'::jsonb;

-- ============================================================================
-- 6. ROW LEVEL SECURITY ON NEW TABLES
-- ============================================================================

alter table public.circular_reads enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.notification_deliveries enable row level security;

/*
  All tables keep RLS enabled with zero anon/authenticated policies.
  Every read, upload, notification, circular publish, and status transition is
  authenticated and role-verified on the backend using the Supabase service_role key.
*/
