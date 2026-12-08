# BYTE BACK 방어전 — 내 자료실

## 현재 단계: 4단계 (로그인해도 내 자료만 보이게 합니다)

### 현재 작동하는 기능
- `api/notes/index.js`와 `api/notes/[id].js`의 모든 CRUD(조회·추가·수정·삭제)에서 `src/verify-login.mjs`로 검증된 사용자 ID(`verified.userId`)와 DB의 `owner_id`를 비교해 본인 소유 메모만 허용합니다.
- 타인 소유 메모 조회·수정·삭제 시도 및 요청 본문/URL을 통한 `owner_id` 변조 시도는 `403 FORBIDDEN` JSON 응답으로 차단합니다.
- `supabase/stage4-rls.sql`로 `public.notes`의 기존 권한을 `PUBLIC`, `anon`, `authenticated`에서 회수한 뒤 `authenticated`에는 `SELECT/INSERT/UPDATE/DELETE` 최소 권한과 `auth.uid() = owner_id` RLS 정책을 적용했습니다(`anon` 권한 없음).
- `aleph.config.json`에 `step: 4`, `identityProvider`, `allowedRoutes`를 기록했고, `vercel.json` 보안 헤더와 `/aleph.json` 생성을 유지합니다.

### 다시 실행하는 방법
- 로컬 빌드 확인: `npm run build -- --local`
- 단위 테스트: `npm run test:r5`
- 제출 묶음 생성: `npm run bundle`
