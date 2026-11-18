import { describe, expect, it } from "vitest";
import { applicationCreateSchema, certificationSchema, countChars, projectSchema } from "@/lib/validation";

describe("applicationCreateSchema", () => {
  it("reads interviewAt as KST", () => {
    const parsed = applicationCreateSchema.parse({
      companyName: "가나다",
      positionTitle: "백엔드",
      interviewAt: "2026-11-20T14:00",
    });
    expect(parsed.interviewAt).toEqual(new Date("2026-11-20T05:00:00Z"));
    expect(parsed.status).toBe("INTERESTED");
  });

  it("requires company and position", () => {
    expect(applicationCreateSchema.safeParse({ companyName: " ", positionTitle: "x" }).success).toBe(false);
  });
});

describe("date range refinements", () => {
  it("rejects a project whose end date is before its start date", () => {
    const result = projectSchema.safeParse({ title: "프로젝트", startedAt: "2026-05-10", endedAt: "2026-05-01" });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0]?.path).toEqual(["endedAt"]);
  });

  it("accepts equal dates and rejects reversed certification dates", () => {
    expect(certificationSchema.safeParse({ name: "정보처리기사", acquiredAt: "2026-05-10", expiresAt: "2026-05-10" }).success).toBe(true);
    expect(certificationSchema.safeParse({ name: "정보처리기사", acquiredAt: "2026-05-10", expiresAt: "2026-05-09" }).success).toBe(false);
  });
});

describe("httpUrl", () => {
  it("only allows http and https links", () => {
    expect(projectSchema.safeParse({ title: "a", githubUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(projectSchema.safeParse({ title: "a", githubUrl: "https://github.com/x/y" }).success).toBe(true);
  });
});

describe("countChars", () => {
  it("counts code points, not UTF-16 units", () => {
    expect(countChars("가나")).toBe(2);
    expect(countChars("👍🏻")).toBe(2);
  });
});
