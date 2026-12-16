# BYTE BACK 방어전 — 내 자료실

## 현재 단계: 11단계 (나만의 접속 앱을 완성합니다)

### 현재 작동하는 기능
- **설치형 웹앱(manifest) 및 오프라인 안내**: `public/manifest.webmanifest`와 `public/index.html`에 앱 이름·오프라인 안내를 추가했습니다. 앱을 설치했다는 표시만으로 기기 확인이 끝나지 않음을 화면과 설정에 명시합니다.
- **서버·판정기 기반 기기 승인 흐름 (`api/device/status.js`)**:
  - 로그인 직후에는 승인 전(`pending`) 상태이며 보호 자료를 표시하지 않습니다.
  - 서버가 `src/verify-login.mjs` 토큰 검증과 `src/decider.mjs` 판정 결과를 거쳐 승인(`allow`)을 확인한 뒤에만 자료실 화면을 엽니다.
  - 기기 개인키나 인증 토큰은 브라우저 저장소(`localStorage`/`sessionStorage`)에 저장하지 않으며, 승인 버튼 클릭만으로 권한을 부여하지 않습니다.
- **1~10단계 보호 기능 유지**: 서버 단일 진입점, 토큰·소유자 검증, 구역 분리, 폭주 탐지(`src/detect.mjs`), 정책·메모 백업 및 `POST /api/restore` 복원 절차를 그대로 유지합니다.
- `aleph.config.json`의 `step`을 `11`로 갱신했습니다.

### 다시 실행하는 방법
- 로컬 빌드 확인: `npm run build -- --local`
- 판정기·탐지·단위 테스트: `npm run decider:test`, `npm run detect:test`, `npm run test:r5`
- 제출 묶음 생성: `npm run bundle`
