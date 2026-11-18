import { describe, expect, it } from "vitest";
import { computeKpis, countByStatus, upcomingDeadlines, upcomingInterviews, type Status } from "@/lib/dashboard";

const NOW = new Date("2026-11-18T03:00:00Z"); // KST 2026-11-18 12:00

function row(id: string, status: Status, extra: { deadlineAt?: string | null; interviewAt?: string | null } = {}) {
  return {
    id,
    companyName: `회사${id}`,
    positionTitle: "백엔드",
    status,
    deadlineAt: extra.deadlineAt ? new Date(extra.deadlineAt) : null,
    interviewAt: extra.interviewAt ? new Date(extra.interviewAt) : null,
  };
}

describe("computeKpis", () => {
  it("counts in-progress, passed-or-later and offers", () => {
    const rows = [
      row("1", "INTERESTED"),
      row("2", "PLANNED"),
      row("3", "APPLIED"),
      row("4", "DOCUMENT_PASSED"),
      row("5", "INTERVIEW"),
      row("6", "OFFER"),
      row("7", "REJECTED"),
    ];
    expect(computeKpis(rows)).toEqual({ total: 7, inProgress: 4, documentPassedOrLater: 3, offer: 1 });
    expect(countByStatus(rows).REJECTED).toBe(1);
  });
});

describe("upcomingDeadlines", () => {
  it("includes INTERESTED/PLANNED deadlines within 14 days only", () => {
    const rows = [
      row("today", "PLANNED", { deadlineAt: "2026-11-18T00:00:00Z" }),
      row("day14", "INTERESTED", { deadlineAt: "2026-12-02T00:00:00Z" }),
      row("day15", "PLANNED", { deadlineAt: "2026-12-03T00:00:00Z" }),
      row("past", "PLANNED", { deadlineAt: "2026-11-17T00:00:00Z" }),
      row("applied", "APPLIED", { deadlineAt: "2026-11-20T00:00:00Z" }),
    ];
    expect(upcomingDeadlines(rows, NOW).map((r) => r.id)).toEqual(["today", "day14"]);
  });
});

describe("upcomingInterviews", () => {
  it("lists only future INTERVIEW rows, earliest first", () => {
    const rows = [
      row("later", "INTERVIEW", { interviewAt: "2026-11-25T01:00:00Z" }),
      row("sooner", "INTERVIEW", { interviewAt: "2026-11-20T01:00:00Z" }),
      row("past", "INTERVIEW", { interviewAt: "2026-11-01T01:00:00Z" }),
      row("noTime", "INTERVIEW"),
      row("notInterview", "APPLIED", { interviewAt: "2026-11-22T01:00:00Z" }),
    ];
    expect(upcomingInterviews(rows, NOW).map((r) => r.id)).toEqual(["sooner", "later"]);
  });
});
