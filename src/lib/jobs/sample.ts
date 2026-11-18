import type { JobProvider, NormalizedJob } from "@/lib/jobs/provider";

// 키 없이 화면을 검증하기 위한 데모 데이터. 실제 기업·공고가 아니며 UI에서 샘플로 표시한다.
const SAMPLE_POSTINGS: NormalizedJob[] = [
  {
    externalId: "demo-001",
    companyName: "데모기업 A (샘플)",
    title: "[샘플] 클라우드 인프라 운영 인턴",
    employmentType: "인턴",
    location: "대전",
    description: "쿠버네티스 기반 서비스 운영 보조 업무입니다. (샘플 데이터)",
    requirements: "Linux 기본 명령어, Docker 사용 경험 우대 (샘플 데이터)",
    postedAt: new Date("2026-11-10T00:00:00+09:00"),
    deadlineAt: new Date("2026-11-30T23:59:00+09:00"),
    sourceUrl: "",
  },
  {
    externalId: "demo-002",
    companyName: "데모기업 B (샘플)",
    title: "[샘플] 프론트엔드 신입 개발자",
    employmentType: "신입",
    location: "서울",
    description: "React 기반 관리자 콘솔 개발 (샘플 데이터)",
    requirements: "React, TypeScript 필수 (샘플 데이터)",
    postedAt: new Date("2026-11-12T00:00:00+09:00"),
    deadlineAt: new Date("2026-11-22T23:59:00+09:00"),
    sourceUrl: "",
  },
  {
    externalId: "demo-003",
    companyName: "데모기업 C (샘플)",
    title: "[샘플] 백엔드 주니어 엔지니어",
    employmentType: "신입",
    location: null,
    description: "Node.js 및 PostgreSQL 기반 API 개발 (샘플 데이터)",
    requirements: null,
    postedAt: null,
    deadlineAt: null,
    sourceUrl: "",
  },
];

export const sampleProvider: JobProvider = {
  source: "sample",
  displayName: "샘플 데이터 (API 아님)",
  isSample: true,
  async fetchPostings() {
    return SAMPLE_POSTINGS.map((p) => ({ ...p }));
  },
};
