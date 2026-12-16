# BYTE BACK 방어전 — 내 자료실 & 탈환 작전실

## 현재 단계: 12단계 (탈환 작전실을 완성합니다)

### 1. 제공 엔진과 학생 작업 출처 구분
- **제공 엔진**: **ALEPH SDP 엔진 사용** (신원·기기·경로 사전 확인, `aleph.decision.v1` 계약, `src/verify-login.mjs` 토큰 검증 도우미, 운영 심판 41종 공격 검증)
- **학생 구현 몫**:
  - **판정기 규칙** (`src/decider.mjs`): `device_registered`, `zone_route_access`, `step_up_required`
  - **탐지 규칙** (`src/detect.mjs`): 10분 120건 초과 조회 시 `propose_revocation` (`burst_read`)
  - **자료실·인증·구역·승인·복원·작전실 서버 API**: `api/auth/login.js`, `api/notes/index.js`, `api/notes/[id].js`, `api/notices/index.js`, `api/notices/[id].js`, `api/restore.js`, `api/device/status.js`, `api/ops/summary.js`
  - **접속 앱 및 탈환 작전실 화면**: `public/index.html`, `public/ops.html`, `public/manifest.webmanifest`
  - **정책·DB 백업 및 권한 SQL**: `scripts/policy-backup.mjs`, `supabase/schema.sql`, `supabase/stage4-rls.sql`, `supabase/stage5-revoke.sql`, `supabase/stage10-backups.sql`

### 2. 탈환 작전실 (`/ops.html`, `/api/ops/summary`)
- 실제 API 응답(`/api/ops/summary`)만 읽어 판정기 규칙, 탐지 결과, 회수 상태(`미실행` 구분), 복구 경로(`POST /api/restore`), 1~12단계 점검 표(`요청 ID`, `확인 시각`, `기대 결과`, `실제 API 결과`)를 표시합니다.
- 가상 메모 본문이나 비밀값은 화면·API 응답·Git에 포함하지 않습니다.
- 41종 총공세 중 로컬 요약에서 실행하지 않은 항목은 `미실행`으로 표시하며 임의로 통과 처리하지 않습니다.

### 3. 설치 · 실행 · 중지 · 복구 안내
- **설치**:
  ```bash
  npm install
  ```
  *(비밀값 `SUPABASE_URL`, `SUPABASE_SECRET_KEY`는 저장소에 포장하지 않고 Vercel 프로젝트 환경변수에만 설정합니다.)*
- **실행 및 검증**:
  - 로컬 정적 빌드: `npm run build -- --local`
  - 단위 테스트: `npm run test:r5`
  - 판정기 연습: `npm run decider:test` 및 `npm run fixture:7`
  - 탐지 연습: `npm run detect:test`
  - 정책 백업 해시 검증·모의 변조 차이·복원: `node scripts/policy-backup.mjs`
  - 제출 묶음 생성 및 배포 자기 점검: `npm run bundle`
- **중지**: 로컬 실행 프로세스는 터미널에서 `Ctrl+C`로 중지합니다.
- **복구**:
  - **정책 복구**: 사본을 다시 읽어 SHA-256 해시를 검증하고, 사본이 없거나 불일치하면 중단합니다(`scripts/policy-backup.mjs`).
  - **자료 복구 (`POST /api/restore`)**: 시험 계정 B의 지정 단건 메모에 대해 ID·소유자·내용 해시 세 값이 비공개 사본과 모두 일치할 때만 복원하며, 다른 메모와 감사 기록을 보존합니다.
  - **복구 후 재시험**: A의 자기 메모 허용, B의 A 메모 `403` 거부, 미인증·위조 토큰 `401` 거부, 구역 분리 및 직접 DB 차단 여부를 순서대로 확인하며 미실행 항목은 예정(`미실행`)으로 남깁니다.
