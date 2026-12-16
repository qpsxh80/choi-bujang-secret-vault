# BYTE BACK 방어전 — 내 자료실

## 현재 단계: 7단계 (평소와 다른 접속은 다시 확인합니다)

### 현재 작동하는 기능
- 1~6단계의 서버 단일 진입점 자료실, 토큰·소유자 검증, DB 직접 권한 회수, `device_registered` 기기 등록 판정 규칙을 유지합니다.
- `src/decider.mjs`에 `step_up_required` 규칙을 추가해 엔진이 검증해 넘긴 신뢰 가능한 `signals`(지역 급변·비정상 시각·낯선 네트워크) 및 `recentEvents` 위험 신호가 감지되고 `stepUp.verified`(0~900초)가 완료되지 않은 요청은 영구 차단 대신 `step_up` (`step_up_required`)으로 추가 본인 확인을 요구합니다.
- `signals.source`가 `none`/미신뢰 출처이면 임의 정상값으로 채우지 않습니다.
- `aleph.config.json`의 `step`을 `7`로 갱신했습니다.

### 판정기 로컬 확인 순서
1. `npm run decider:test` 실행 — 등록 기기 정상(allow), 미등록 기기(deny), 복합 이상 접속(step_up), 재인증 완료(allow) 4건 모두 통과 확인
2. `npm run fixture:7` 실행 — 정상 사건(`allow`), 복합 이상 사건(`step_up`) 확인
3. `npm run bundle` 실행 — 제출 묶음 JSON 생성 확인
