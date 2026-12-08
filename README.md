# BYTE BACK 방어전 — 내 자료실

## 현재 단계: 3단계 (진짜 로그인을 붙입니다)

### 현재 작동하는 기능
- `public/index.html`에 공식 Supabase Auth SDK(`@supabase/supabase-js`) 기반 이메일·비밀번호 로그인 및 로그아웃 화면을 추가했습니다(공개용 Project URL과 publishable key만 사용).
- 모든 자료 API(`GET/POST /api/notes`, `GET/PUT/DELETE /api/notes/:id`)에서 시작 틀의 `src/verify-login.mjs`로 요청 Authorization Bearer 토큰을 서버에서 검증합니다.
- 로그인하지 않거나 위조·만료·타 서비스용 토큰으로 요청하면 `401`과 JSON 오류 응답을 반환하며 자료를 노출하지 않습니다.
- `aleph.config.json`에 `step: 3`, `identityProvider`, `allowedRoutes`를 기록했고, `vercel.json` 보안 헤더와 `/aleph.json` 생성을 유지합니다.

### 남아 있는 약점
- **타인 자료 접근(IDOR)**: 3단계에서는 단건 조회·수정·삭제(`GET/PUT/DELETE /api/notes/:id`)에서 아직 소유자 일치 검사를 하지 않으므로, 로그인한 다른 사용자가 메모 ID를 알면 접근할 수 있습니다. 이 허점은 4단계에서 막습니다.
- **옛 공개 이력의 한계**: 이전 공개 커밋·배포 스냅샷의 과거 노출은 자동 삭제되지 않습니다.

### 다시 실행하는 방법
- 로컬 빌드 확인: `npm run build -- --local`
- 단위 테스트: `npm run test:r5`
- 제출 묶음 생성: `npm run bundle`
