-- NSRIT Examination Management System (EMS)
-- Documents Text Extraction Table Migration (Idempotent)
-- Do not run automatically unless directed; apply in Supabase SQL Editor.

create table if not exists public.documents_text (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null default 'Circular',
  file_path text not null,
  content text not null default '',
  uploaded_by uuid references public.profiles(id) on delete set null,
  target_role text not null default 'all' check (target_role in ('all', 'student', 'staff', 'coe')),
  department_code text references public.branches(code),
  created_at timestamptz not null default now()
);

create index if not exists idx_documents_text_created_at
  on public.documents_text(created_at desc);

create index if not exists idx_documents_text_file_path
  on public.documents_text(file_path);

create index if not exists idx_documents_text_uploaded_by
  on public.documents_text(uploaded_by);

alter table public.documents_text enable row level security;

revoke all on table public.documents_text from public, anon, authenticated;
grant all on table public.documents_text to service_role;

/*
  SECURITY NOTE:
  Row Level Security is enabled on public.documents_text with zero policies for
  anon or authenticated and all table privileges granted exclusively to
  service_role. All ingestion and AI retrieval pass strictly through the server.
*/
