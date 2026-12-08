-- Stage 2: 학습용 Supabase 테이블 생성 (owner_id uuid 포함, auth.users 외래키 없음)
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid,
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

-- RLS 활성화 및 anon / authenticated 직접 접근 권한 회수
alter table public.notes enable row level security;

revoke all on table public.notes from public, anon, authenticated;
