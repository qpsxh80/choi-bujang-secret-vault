# BYTE BACK 방어전 — 내 자료실

## 현재 단계: 10단계 (백업에서 자료실을 되살립니다)

### 현재 작동하는 기능
- **안전 정책 백업·검증**: `scripts/policy-backup.mjs`로 `src/decider.mjs`, `aleph.config.json`의 `allowedRoutes`, `supabase/stage5-revoke.sql`의 SHA-256 스냅샷을 만들고 모의 변조 차이 비교 및 복원을 검증합니다(운영 정책은 건드리지 않음).
- **비공개 가상 메모 백업 및 복원 API (`POST /api/restore`)**:
  - `POST /api/notes`로 생성된 메모의 원본과 SHA-256 내용 해시를 `public.note_backups`(RLS 활성, `service_role` 전용)에 자동 보관합니다.
  - `POST /api/restore`는 토큰 검증(`src/verify-login.mjs`), 소유자 일치(`owner_id === verified.userId`), 내용 해시 검증을 통과한 뒤 변조·삭제된 본인 메모만 복원하고 다른 메모와 감사 기록을 보존합니다.
- `aleph.config.json`에 `step: 10`과 `restoreRoute: "/api/restore"`를 기록했습니다.

### 복구 후 1~9단계 재확인 순서
1. `npm run test:r5` — 1~2단계 빌드 식별자 및 기본 계약 확인
2. `npm run decider:test` & `npm run fixture:7` — 6~8단계 기기 등록·이상 접속 재인증·구역 분리 판정 확인
3. `npm run detect:test` — 9단계 10분 120건 초과 폭주 탐지 확인
4. `node scripts/policy-backup.mjs` — 정책 사본 해시 검증·모의 변조 차이·복원 확인
5. `npm run bundle` — 실제 배포 엔드포인트(미인증 401, 위조 토큰 401, `/aleph.json` 200) 자기 점검 확인
