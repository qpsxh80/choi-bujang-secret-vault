# BYTE BACK 방어전 — 내 자료실

## 현재 단계: 5단계 (자료 요청을 서버 한곳으로 모읍니다)

### 현재 작동하는 기능
- 브라우저(`public/index.html`)의 모든 메모 CRUD와 로그인 요청을 Vercel 서버리스 함수(`/api/notes`, `/api/notes/:id`, `/api/auth/login`)로 일원화했으며, 브라우저 코드에서 Supabase 공개 키(`sb_publishable_…` / `anon`)와 직접 Data API 호출을 완전히 제거했습니다.
- `supabase/stage5-revoke.sql`로 학습용 `public.notes` 테이블의 `PUBLIC`, `anon`, `authenticated` 직접 접근 권한을 모두 회수해 원본 Supabase Data API 직접 조회·수정을 차단했습니다.
- 서버 함수의 토큰 검증(`src/verify-login.mjs`)과 소유자 비교(`verified.userId === owner_id`)는 그대로 유지합니다.
- `aleph.config.json`에 `step: 5`, `originalApiUrl`, `allowedRoutes`, `identityProvider`를 기록했고, `vercel.json` 보안 헤더와 `/aleph.json` 생성을 유지합니다.

### 다시 실행하는 방법
- 로컬 빌드 확인: `npm run build -- --local`
- 단위 테스트: `npm run test:r5`
- 제출 묶음 생성: `npm run bundle`
