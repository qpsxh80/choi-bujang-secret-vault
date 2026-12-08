# BYTE BACK 방어전 — 내 자료실

## 현재 단계: 2단계 (자료를 코드 밖으로 옮깁니다)

### 현재 작동하는 기능
- 정적 파일(`public/data.json`, `data.json`)과 최신 GitHub 커밋에서 가상 메모 4건을 제거했습니다.
- 가상 메모 4건을 학습용 Supabase `public.notes` 테이블(`owner_id uuid` 컬럼 포함, `auth.users` 외래키 없음, RLS 활성화, `anon`/`authenticated` 직접 읽기 권한 없음)로 옮겼습니다.
- Vercel 서버리스 함수 `api/notes.js`가 서버 환경변수(`SUPABASE_URL`, `SUPABASE_SECRET_KEY`)를 사용해 DB에서 메모 4건을 읽어 화면(`public/index.html`)에 표시합니다.
- `vercel.json`에 보안 헤더(`X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options`)를 추가했고, `scripts/build-public.mjs`는 `public/data.json`을 생성하지 않으면서 `/aleph.json`을 계속 생성합니다.

### 남아 있는 약점 및 과거 노출 주의사항
- **공개 서버 API 약점**: 3단계에서 진짜 로그인과 토큰 검증을 붙이기 전까지 `/api/notes`는 누구나 호출할 수 있는 공개 주소입니다. 따라서 실제 개인정보나 비밀값은 절대 넣지 않고 가상 메모만 유지합니다.
- **옛 공개 이력의 한계**: 최신 커밋과 최신 배포에서 메모를 지워도, 1단계에서 공개되었던 이전 Git 커밋 이력과 이전 배포 스냅샷은 자동으로 사라지지 않습니다. 따라서 과거 노출이 완전히 해소됐다고 볼 수 없으며, 실제 운영 환경이라면 노출된 비밀값을 즉시 폐기·재발급해야 합니다.

### 배포 파일·최신 저장소 검증 절차
1. GitHub 최신 커밋에서 가상 메모 문장 검색:
   ```bash
   git grep -n "<가상 메모 문구>" HEAD
   ```
   검색 결과가 0건이어야 합니다.
2. 배포 정적 파일 확인:
   - `GET /data.json` → `404` (또는 메모 `0건`)
   - `GET /aleph.json` → `200 OK`
   - `GET /` → 응답 헤더에 `X-Content-Type-Options: nosniff` 포함
   - `GET /api/notes` → `200 OK` 및 가상 메모 4건 반환 (3단계 전 공개 API 상태)

### 다시 실행하는 방법
- 로컬 빌드 확인: `npm run build -- --local`
- 단위 테스트: `npm run test:r5`
- 제출 묶음 생성: `npm run bundle`
