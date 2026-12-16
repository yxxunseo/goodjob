# 개발 문서

GoodJob을 개발하거나 유지보수할 때 참고하는 내부 문서입니다. 서비스 소개는 [README](../README.md)를 보세요.

## 현재 상태

- 로그인과 계정별 데이터 분리가 되어 있습니다. 파일 저장소가 로컬 디스크뿐이라 아직 Vercel에는 배포할 수 없습니다.
- 샘플 데이터는 포함하지 않습니다.

## 미구현 및 알려진 한계

| 항목 | 상태 | 비고 |
|---|---|---|
| 로그인 (Google, GitHub, 이메일과 비밀번호) | 구현 | Better Auth. 소셜 로그인은 키를 넣은 것만 버튼이 나타남 |
| 가입 이메일 인증 | 미구현 | 비밀번호 재설정 메일과 함께 Gmail SMTP로 추가 예정 |
| 비밀번호 재설정 메일 | 미구현 | 베타는 Gmail SMTP, 정식 배포 때 Resend와 자체 도메인으로 전환 예정 |
| 계정별 데이터 분리 | 구현 | 최상위 모델마다 `userId`. 다른 계정의 데이터는 404 |
| 파일 저장소 | 로컬 디스크만 지원 | 서버리스 환경(Vercel)에서는 동작하지 않음. Supabase Storage 드라이버 추가 예정 |
| 고용24 공고 동기화 | 미구현 (차단) | 공식 API 명세와 인증키 필요. 확인 전에는 주소를 추정해 호출하지 않음. `src/lib/jobs/work24.ts`는 설정 안내 오류만 반환 |
| 지원서 답변 편집 중 화면 이탈 경고 | 미구현 | 명세 5.5 항목 |

## 배포 계획

1. 로그인(완료), 계정별 데이터 분리(완료), 인증·재설정 메일, Supabase Storage 전환
2. Vercel과 Supabase로 베타 배포 (`v0.1.0`), 지인 대상 사용
3. 피드백 반영 후 정식 배포

| 구성 | 선택 |
|---|---|
| 호스팅 | Vercel |
| DB | Supabase PostgreSQL (앱은 Transaction pooler 6543, 마이그레이션은 Session/Direct 5432) |
| 파일 | Supabase Storage, 비공개 버킷 `uploads` |
| 메일 | 베타: Gmail SMTP, 정식: Resend |

## 로컬 개발 환경

```bash
cp .env.example .env
docker compose up -d                 # PostgreSQL 16, 127.0.0.1:5433
npm install --legacy-peer-deps       # peer dependency 충돌 회피
npx prisma migrate dev
npx prisma generate                  # Prisma 7은 migrate 후 클라이언트를 자동 생성하지 않음
npm run dev                          # http://127.0.0.1:3000
```

DB는 다른 프로젝트와 겹치지 않도록 5432가 아닌 5433 포트를 사용합니다.

### 환경 변수

| 변수 | 기본값 | 설명 |
|---|---|---|
| `DATABASE_URL` | `postgresql://goodjob:goodjob@127.0.0.1:5433/goodjob` | DB 연결 주소 |
| `JOB_PROVIDER` | `work24` | 공고 동기화 공급처. 현재 `work24`만 있음 |
| `JOB_API_KEY` | (비어 있음) | 고용24 API 인증키 |
| `JOB_API_BASE_URL` | (비어 있음) | 고용24 API 주소 |
| `JOB_SYNC_ENABLED` | `false` | 공고 동기화 사용 여부 |
| `FILE_STORAGE_DRIVER` | `local` | 파일 저장 방식. 현재 `local`만 지원 |
| `FILE_UPLOAD_DIR` | `./private_uploads` | 업로드 폴더. `public/` 밖에 두어 웹에서 직접 열 수 없음 |
| `MAX_UPLOAD_MB` | `10` | 업로드 최대 크기(MB) |
| `BETTER_AUTH_SECRET` | (비어 있음) | 세션 서명 비밀키. `openssl rand -base64 32`로 생성. 필수 |
| `BETTER_AUTH_URL` | `http://127.0.0.1:3000` | 앱 주소. 소셜 로그인 콜백 주소의 기준 |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | (비어 있음) | Google 로그인. 콜백 `{BETTER_AUTH_URL}/api/auth/callback/google` |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | (비어 있음) | GitHub 로그인. 콜백 `{BETTER_AUTH_URL}/api/auth/callback/github` |

## 스크립트와 테스트

| 명령 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 |
| `npm run build` / `npm start` | 프로덕션 빌드와 실행 |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | 타입 검사 |
| `npm test` | 단위 테스트 (Vitest) |
| `npm run test:e2e` | E2E 테스트 (Playwright, PC 1280px와 모바일 390px) |

테스트는 개발 DB 대신 `goodjob_test` DB를 사용합니다. 최초 1회 만들어 둡니다.

```bash
docker exec goodjob-pg createdb -U goodjob goodjob_test
DATABASE_URL="postgresql://goodjob:goodjob@127.0.0.1:5433/goodjob_test" npx prisma migrate deploy
```

- E2E는 실행할 때마다 `goodjob_test`에 마이그레이션을 적용하고 데이터를 비웁니다.
- E2E는 `setup` 프로젝트에서 테스트 계정으로 가입해 로그인 상태(`playwright/.auth/`)를 저장하고, 나머지 테스트가 그 상태를 씁니다.
- E2E는 포트 3100에서 개발 서버를 직접 띄웁니다. 같은 폴더에서 `npm run dev`가 실행 중이면 Next.js가 두 번째 개발 서버를 막으므로 먼저 종료합니다.
- 스크린샷은 `test-results/screenshots/`에 저장됩니다.

## 폴더 구조

```text
src/
  app/(app)/        화면 (대시보드, 공고, 지원 관리, 보관함, 포트폴리오, 프로필)
  app/api/          REST API 라우트
  components/       화면 컴포넌트
  lib/              DB 조회, 입력 검증, 날짜 처리, 파일 저장, 공고 정리 로직
  lib/jobs/         공고 공급처 인터페이스와 고용24 어댑터 자리
prisma/             스키마와 마이그레이션
tests/unit/         단위 테스트
tests/e2e/          E2E 테스트
docs/               내부 문서
```

## 구현 메모

- **공고 정리:** `src/lib/posting-parser.ts`. `[제출서류]` 같은 제목과 키워드로 나누는 규칙 기반 방식이며 AI를 사용하지 않습니다.
- **파일 업로드:** PDF, DOCX, HWP, HWPX, 최대 10MB. 확장자와 함께 파일 시그니처를 검사하고, 저장 파일명은 UUID로 바꿉니다. 다운로드는 `Content-Disposition: attachment`와 `X-Content-Type-Options: nosniff`로 응답합니다.
- **날짜:** DB는 UTC, 화면은 Asia/Seoul. 날짜만 있는 값은 `DATE` 타입으로 저장해 하루 밀림을 막습니다.
- **로그인:** `src/lib/auth.ts`(서버 설정), `src/proxy.ts`(세션 쿠키가 없으면 화면은 `/login`으로, API는 401). 쿠키 검사는 빠른 1차 확인이고, 실제 세션 검증은 `(app)/layout.tsx`의 `requireUser()`가 합니다.
- **계정별 데이터:** `Profile`, `Skill`, `JobPosting`, `Application`, `ApplicationQuestion`, `Project`, `Experience`, `Certification`에 `userId`가 있습니다. `Answer`, `UploadedFile`, 기술 연결 테이블은 부모를 통해 소유자를 확인합니다.
  - 조회·수정·삭제는 `where: { id, userId }`로 하므로 남의 데이터는 찾지 못해 404가 됩니다.
  - API는 `requireApiUser()`(401), 화면은 `requireUser()`(로그인 화면으로 이동)로 사용자를 얻습니다.
  - 다른 레코드에 연결하는 값(`jobPostingId`, `applicationId`)은 저장 전에 같은 계정 소유인지 확인합니다.
- **칸반:** `src/components/kanban-board.tsx`. 마우스는 카드 전체, 터치는 손잡이로 드래그합니다. 키보드는 손잡이에서 Space, 방향키, Space 순서입니다. 상태 변경은 낙관적 업데이트 후 실패하면 되돌립니다.

## 개발 규칙

- `main`에는 직접 푸시하지 않고 PR로만 병합합니다.
- 브랜치 이름은 `feat/`, `fix/`, `docs/`, `chore/`로 시작합니다.
- PR은 기능 하나씩 만들고, 타입 검사·린트·테스트가 통과한 것만 병합합니다.
- 배포 버전에는 `v0.x.y` 태그를 붙이고 GitHub Releases에 변경 내역을 남깁니다.
