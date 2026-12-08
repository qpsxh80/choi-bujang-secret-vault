-- Stage 5: 학습용 메모 테이블의 PUBLIC, anon, authenticated 직접 권한 회수
revoke all on table public.notes from public, anon, authenticated;
grant all on table public.notes to service_role;

notify pgrst, 'reload schema';
