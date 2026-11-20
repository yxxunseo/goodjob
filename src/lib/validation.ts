import { z } from "zod";

export const APPLICATION_STATUSES = [
  "INTERESTED",
  "PLANNED",
  "APPLIED",
  "DOCUMENT_PASSED",
  "INTERVIEW",
  "OFFER",
  "REJECTED",
  "WITHDRAWN",
] as const;

export const FILE_CATEGORIES = ["RESUME", "COVER_LETTER", "PORTFOLIO", "OTHER"] as const;
export const EXPERIENCE_CATEGORIES = ["INTERNSHIP", "CLUB", "COMPETITION", "EDUCATION", "OTHER"] as const;

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `${max}자 이하로 입력해주세요.`)
    .nullish()
    .transform((v) => (v ? v : null));

const requiredText = (max: number, label = "필수 입력입니다.") =>
  z.string().trim().min(1, label).max(max, `${max}자 이하로 입력해주세요.`);

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "날짜는 YYYY-MM-DD 형식이어야 합니다.")
  .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)), "올바른 날짜가 아닙니다.")
  .refine((v) => new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v, "존재하지 않는 날짜입니다.");

const dateOnly = isoDate
  .nullish()
  .transform((v) => (v ? new Date(`${v}T00:00:00.000Z`) : null));

// 사용자는 한국 시간 기준으로 입력하므로 +09:00 오프셋을 붙여 UTC로 저장한다.
const kstDateTime = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/, "일시는 YYYY-MM-DDTHH:mm 형식이어야 합니다.")
  .transform((v) => new Date(`${v.length === 16 ? `${v}:00` : v}+09:00`))
  .refine((d) => !Number.isNaN(d.getTime()), "올바른 일시가 아닙니다.");

const interviewAt = z
  .union([kstDateTime, z.literal(""), z.null()])
  .optional()
  .transform((v) => (v ? v : null));

const httpUrl = z
  .string()
  .trim()
  .max(500)
  .nullish()
  .transform((v) => (v ? v : null))
  .refine((v) => {
    if (!v) return true;
    try {
      const u = new URL(v);
      return u.protocol === "http:" || u.protocol === "https:";
    } catch {
      return false;
    }
  }, "http:// 또는 https:// 로 시작하는 올바른 URL을 입력해주세요.");

const tagList = z
  .array(z.string().trim().min(1, "빈 태그는 사용할 수 없습니다.").max(30, "태그는 30자 이하입니다."))
  .max(30, "태그는 최대 30개까지 추가할 수 있습니다.");

const rangeOk = (start: Date | null | undefined, end: Date | null | undefined) => !start || !end || end >= start;
const RANGE_MESSAGE = "종료일은 시작일보다 빠를 수 없습니다.";

export const profileUpdateSchema = z.object({
  displayName: text(50),
  introduction: text(1000),
  desiredRoles: z
    .array(z.string().trim().min(1, "빈 값은 사용할 수 없습니다.").max(40, "40자 이하입니다."))
    .max(10, "희망 직무는 최대 10개까지 추가할 수 있습니다."),
  skills: tagList,
});

export const applicationCreateSchema = z.object({
  companyName: requiredText(100, "기업명은 필수입니다."),
  positionTitle: requiredText(100, "직무명은 필수입니다."),
  status: z.enum(APPLICATION_STATUSES).default("INTERESTED"),
  jobPostingId: z.string().trim().min(1).nullish().transform((v) => v ?? null),
  appliedAt: dateOnly,
  deadlineAt: dateOnly,
  interviewAt,
  interviewLocation: text(300),
  memo: text(5000),
  resultNote: text(5000),
});

export const applicationUpdateSchema = applicationCreateSchema.partial();

export const questionCreateSchema = z.object({
  title: text(100),
  questionText: requiredText(2000, "문항 내용은 필수입니다."),
  maxChars: z.number().int().min(1).max(10000).nullish().transform((v) => v ?? null),
  applicationId: z.string().trim().min(1).nullish().transform((v) => v ?? null),
  orderIndex: z.number().int().min(0).max(10000).default(0),
});

export const questionUpdateSchema = questionCreateSchema
  .partial()
  .extend({
    answer: z.string().max(10000, "답변은 10,000자 이하입니다.").nullish(),
  });

export const projectSchema = z
  .object({
    title: requiredText(100, "제목은 필수입니다."),
    summary: text(200),
    description: text(5000),
    role: text(100),
    contribution: text(3000),
    achievements: text(3000),
    startedAt: dateOnly,
    endedAt: dateOnly,
    isOngoing: z.boolean().default(false),
    githubUrl: httpUrl,
    demoUrl: httpUrl,
    skills: tagList.default([]),
  })
  .refine((v) => rangeOk(v.startedAt, v.endedAt), { message: RANGE_MESSAGE, path: ["endedAt"] });

export const experienceSchema = z
  .object({
    title: requiredText(100, "제목은 필수입니다."),
    organization: text(100),
    category: z.enum(EXPERIENCE_CATEGORIES).default("OTHER"),
    description: text(5000),
    achievements: text(3000),
    startedAt: dateOnly,
    endedAt: dateOnly,
    isOngoing: z.boolean().default(false),
    skills: tagList.default([]),
  })
  .refine((v) => rangeOk(v.startedAt, v.endedAt), { message: RANGE_MESSAGE, path: ["endedAt"] });

export const certificationSchema = z
  .object({
    name: requiredText(100, "자격증 이름은 필수입니다."),
    issuer: text(100),
    acquiredAt: dateOnly,
    expiresAt: dateOnly,
    credentialId: text(100),
    note: text(2000),
  })
  .refine((v) => rangeOk(v.acquiredAt, v.expiresAt), { message: RANGE_MESSAGE, path: ["expiresAt"] });

export const fileCategorySchema = z.enum(FILE_CATEGORIES).default("OTHER");

export function countChars(value: string) {
  return [...value].length;
}

export const manualPostingSchema = z.object({
  companyName: z.string().trim().min(1, "기업명을 입력해주세요.").max(100),
  title: z.string().trim().min(1, "모집 분야를 입력해주세요.").max(200),
  sourceText: z.string().trim().min(20, "공고 내용을 20자 이상 붙여넣어 주세요.").max(20000),
  sourceUrl: httpUrl,
});
