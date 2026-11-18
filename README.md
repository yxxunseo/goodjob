# 취업 준비 관리 (1차 MVP)

단일 사용자용 취업 준비 통합 관리 웹입니다. 채용공고, 지원 현황, 문항·답변, 첨부 서류, 포트폴리오를 한곳에서 관리합니다.

> **주의: 로컬 전용입니다.** 로그인이 없으므로 외부에 공개 배포하지 마세요. `127.0.0.1`에서만 실행하는 것을 전제로 합니다.

## 기술 스택

- Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4
- PostgreSQL 16 (Docker), Prisma 7
- Zod 4 (입력 검증), Vitest (단위 테스트), Playwright (E2E)

## 사전 준비

- Node.js 20 이상, Docker
- 다른 프로젝트 컨테이너와 포트가 겹치지 않도록 이 프로젝트 DB는 `127.0.0.1:5433`을 사용합니다.

## 설치와 실행

```bash
# 1. 환경 변수 준비 (기본값으로 로컬 실행 가능)
cp .env.example .env

# 2. PostgreSQL 기동
docker compose up -d

# 3. 의존성 설치 (peer dependency 충돌로 --legacy-peer-deps 필요)
npm install --legacy-peer-deps

# 4. 마이그레이션 적용과 샘플 데이터 입력
npx prisma migrate dev
npm run db:seed

# 5. 개발 서버 실행 후 http://127.0.0.1:3000 접속
npm run dev
```

## 환경 변수

| 변수 | 기본값 | 설명 |
|---|---|---|
| `DATABASE_URL` | `postgresql://…@127.0.0.1:5433/goodjob` | 개발 DB 연결 문자열 |
| `JOB_PROVIDER` | `sample` | `sample`이면 내장 샘플 공고 사용. `work24`는 아직 미구현 |
| `JOB_SYNC_ENABLED` | `false` | 공고 자동 동기화 여부 |
| `FILE_STORAGE_DRIVER` | `local` | 현재 `local`만 지원 |
| `FILE_UPLOAD_DIR` | `./private_uploads` | 업로드 파일 저장 경로. `public/` 밖에 있어 웹에서 직접 접근되지 않음 |
| `MAX_UPLOAD_MB` | `10` | 파일 업로드 최대 크기 |

## 채용공고 데이터

- 현재는 **샘플 모드**로 동작합니다. 공고 화면과 지원 기록 연동이 샘플 데이터로 검증되며, 샘플 공고에는 `(샘플)` 표시가 붙습니다.
- 고용24(Work24) 실데이터 연동은 **미구현(차단 상태)** 입니다. `src/lib/jobs/work24.ts`는 `NOT_CONFIGURED` 또는 `NOT_IMPLEMENTED` 오류만 내며 네트워크 호출을 하지 않습니다.
- 연동을 진행하려면 필요한 것: 고용24 Open API의 공식 엔드포인트 명세, 발급받은 API 키, 그리고 `.env`의 `JOB_PROVIDER=work24` 설정. 명세가 확인되기 전에는 엔드포인트를 임의로 추정해 구현하지 않습니다.

## 파일 저장

- 허용 형식: PDF, DOCX, HWP, HWPX, 최대 10MB
- 확장자만 보지 않고 파일 시그니처(매직 바이트)를 검사합니다. 이름만 `.pdf`인 파일은 거부됩니다.
- 저장 파일명은 UUID로 바꾸고, 다운로드는 `Content-Disposition: attachment`와 `nosniff`로 응답합니다.

## 테스트

```bash
npm test            # 단위 테스트 (Vitest, goodjob_test DB 사용)
npm run test:e2e    # E2E (Playwright, 데스크톱 1280px / 모바일 390px)
```

- E2E는 `goodjob_test` DB를 실행 전에 비우므로 **개발 DB(`goodjob`)를 사용하지 않습니다.**
- 실행 중 생성되는 스크린샷은 `test-results/screenshots/`에 저장됩니다.
- 테스트 DB는 한 번 생성해 두어야 합니다: `DATABASE_URL`을 `goodjob_test`로 바꾸어 `npx prisma migrate deploy`를 실행합니다.

## 주요 화면

| 경로 | 내용 |
|---|---|
| `/` | 대시보드: 상태별 현황, 14일 이내 마감, 예정된 면접 |
| `/jobs` | 채용공고 목록, 공고에서 지원 기록 추가 |
| `/applications` | 칸반 보드, 카드에서 상태 변경 |
| `/applications/[id]` | 지원 정보, 문항과 답변(글자 수 제한), 첨부 파일 |
| `/documents` | 지원서 보관함 (파일 목록) |
| `/portfolio` | 프로젝트, 경험·활동, 자격증 관리와 기술 태그 검색 |
| `/profile` | 기본 프로필, 희망 직무, 보유 기술 |

## 범위 밖 (1차 MVP에서 하지 않음)

로그인과 회원가입, 웹 스크래핑, AI 기능, 북마크, 고급 필터, URL 자동 가져오기, Gmail과 캘린더 연동.
