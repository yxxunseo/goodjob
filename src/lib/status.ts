export const STATUS_LABEL: Record<string, string> = {
  INTERESTED: "관심",
  PLANNED: "지원 예정",
  APPLIED: "서류 제출",
  DOCUMENT_PASSED: "서류 합격",
  INTERVIEW: "면접 진행",
  OFFER: "최종 합격",
  REJECTED: "불합격",
  WITHDRAWN: "지원 취소",
};

export const STATUS_TONE: Record<string, string> = {
  INTERESTED: "bg-slate-100 text-slate-700",
  PLANNED: "bg-slate-100 text-slate-700",
  APPLIED: "bg-indigo-50 text-indigo-700",
  DOCUMENT_PASSED: "bg-indigo-50 text-indigo-700",
  INTERVIEW: "bg-indigo-600 text-white",
  OFFER: "bg-emerald-100 text-emerald-800",
  REJECTED: "bg-rose-50 text-rose-700",
  WITHDRAWN: "bg-slate-100 text-slate-500",
};

export const STATUS_ORDER = Object.keys(STATUS_LABEL);

export const FILE_CATEGORY_LABEL: Record<string, string> = {
  RESUME: "이력서",
  COVER_LETTER: "자기소개서",
  PORTFOLIO: "포트폴리오",
  OTHER: "기타",
};

export const EXPERIENCE_CATEGORY_LABEL: Record<string, string> = {
  INTERNSHIP: "인턴",
  CLUB: "동아리",
  COMPETITION: "공모전",
  EDUCATION: "교육",
  OTHER: "기타",
};

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
