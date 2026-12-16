# BYTE BACK 방어전 — 내 자료실

## 현재 단계: 6단계 (등록한 기기만 자료실에 들어옵니다)

### 현재 작동하는 기능
- 1~5단계에서 구축한 서버 단일 진입점 자료실(`/api/notes`, `/api/notes/:id`, `/api/auth/login`), 토큰 검증(`src/verify-login.mjs`), 소유자 검증, DB 직접 권한 회수를 그대로 유지합니다.
- `src/decider.mjs`에 `docs/DECIDER_REQUEST.md` 계약에 맞춘 `device_registered` 규칙을 추가했습니다.
  - `request.deviceRegistered === true`이면 `allow` (`approved`)
  - 미등록이거나 값이 없으면 `deny` (`device_not_registered`)
- `aleph.config.json`의 `step`을 `6`으로 갱신했습니다.

### 판정기 로컬 확인 순서
1. `npm run decider:test` 실행
2. `통과 · 등록 기기의 정상 요청`과 `통과 · 미등록 기기의 가상 요청`이 모두 출력되는지 확인
3. 별도 설치 프로그램은 필요하지 않으며, 로컬 연습 결과는 심판 판정과 별개입니다.

### 다시 실행하는 방법
- 로컬 빌드 확인: `npm run build -- --local`
- 판정기 연습: `npm run decider:test`
- 단위 테스트: `npm run test:r5`
- 제출 묶음 생성: `npm run bundle`
