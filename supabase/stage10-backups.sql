-- Stage 10: 비공개 가상 메모 백업 스냅샷 테이블 (서비스 전용, RLS 활성화)
create table if not exists public.note_backups (
  note_id uuid primary key,
  owner_id uuid not null,
  title text not null,
  body text not null,
  content_hash text not null,
  backed_up_at timestamptz not null default now()
);

alter table public.note_backups enable row level security;

revoke all on table public.note_backups from public, anon, authenticated;
grant all on table public.note_backups to service_role;

notify pgrst, 'reload schema';
