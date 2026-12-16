# BYTE BACK 방어전 — 내 자료실

## 현재 단계: 8단계 (자료마다 갈 수 있는 구역을 나눕니다)

### 현재 작동하는 기능
- 학생 메모(`zone:student-notes`)와 반 공지(`zone:class-notices`)를 서로 다른 자원 ID와 경로로 분리했습니다.
- `src/decider.mjs`에 `zone_route_access` 규칙을 추가했습니다:
  - 메모: 단건 ID 경로(`GET/PUT/DELETE /(api/)?notes/:id`)만 허용하고 ID 없는 전체 목록 경로와 `export` 같은 예약 기능 경로는 거부합니다.
  - 반 공지: 읽기(`GET`)만 허용하고 모든 쓰기(`POST/PUT/PATCH/DELETE`)는 거부합니다.
  - 강사 자료 및 알 수 없는 경로: 모두 거부합니다.
- `api/notices/index.js`와 `api/notices/[id].js`에서 클라이언트 `role`을 신뢰하지 않고 쓰기 요청을 `403 FORBIDDEN`으로 차단하며, `api/notes/[id].js`에서 소유자 비교를 유지합니다.
- `aleph.config.json`의 `step`을 `8`로 올리고 `allowedRoutes`에 판정기가 허용하는 경로만 기록했습니다.

### 다시 실행하는 방법
- 판정기 연습: `npm run decider:test`
- 이상 접속 연습: `npm run fixture:7`
- 단위 테스트: `npm run test:r5`
- 제출 묶음 생성: `npm run bundle`
