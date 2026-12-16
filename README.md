# BYTE BACK 방어전 — 내 자료실

## 현재 단계: 9단계 (도플갱어를 찾고 권한을 거둡니다)

### 현재 작동하는 기능
- 1~8단계의 자료실 보호, 토큰·소유자 검증, DB 직접 권한 회수, 판정기 규칙(`device_registered`, `zone_route_access`, `step_up_required`)을 유지합니다.
- `src/detect.mjs`에 `docs/DETECT_EVENTS.md` 계약에 맞춘 `burst_read` 탐지 규칙을 구현했습니다:
  - 사건에서 `at`, `method`, `identity.sub` 세 값만 읽습니다.
  - 같은 `identity.sub`의 `GET` 요청이 어느 10분 구간에서든 120건을 초과(121건 이상)할 때만 `{ action: 'propose_revocation', reasonCode: 'burst_read', subject }`를 반환합니다.
  - 120건 이하, 10분 밖으로 분산된 조회, 서로 다른 사용자의 합산은 `{ action: 'observe' }`를 반환합니다.
- `aleph.config.json`의 `step`을 `9`로 갱신했습니다.

### 다시 실행하는 방법
- 탐지 연습: `npm run detect:test` (로컬 가상 사건 연습이며 운영 엔진의 실제 회수와는 별개)
- 판정기 연습: `npm run decider:test`
- 단위 테스트: `npm run test:r5`
- 제출 묶음 생성: `npm run bundle`
