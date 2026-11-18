import { daysBetween, dateOnlyKey, todayKstKey } from "@/lib/dates";

export const STATUS_ORDER = [
  "INTERESTED",
  "PLANNED",
  "APPLIED",
  "DOCUMENT_PASSED",
  "INTERVIEW",
  "OFFER",
  "REJECTED",
  "WITHDRAWN",
] as const;

export type Status = (typeof STATUS_ORDER)[number];

export const IN_PROGRESS: Status[] = ["PLANNED", "APPLIED", "DOCUMENT_PASSED", "INTERVIEW"];
export const PASSED_DOCUMENT_OR_LATER: Status[] = ["DOCUMENT_PASSED", "INTERVIEW", "OFFER"];
export const DEADLINE_WINDOW_DAYS = 14;

type Row = {
  id: string;
  companyName: string;
  positionTitle: string;
  status: Status;
  deadlineAt: Date | null;
  interviewAt: Date | null;
};

export function countByStatus(rows: { status: Status }[]) {
  const counts = Object.fromEntries(STATUS_ORDER.map((s) => [s, 0])) as Record<Status, number>;
  for (const row of rows) counts[row.status] += 1;
  return counts;
}

export function computeKpis(rows: { status: Status }[]) {
  const counts = countByStatus(rows);
  const sum = (statuses: Status[]) => statuses.reduce((acc, s) => acc + counts[s], 0);
  return {
    total: rows.length,
    inProgress: sum(IN_PROGRESS),
    documentPassedOrLater: sum(PASSED_DOCUMENT_OR_LATER),
    offer: counts.OFFER,
  };
}

export function upcomingDeadlines<T extends Row>(rows: T[], now: Date = new Date()) {
  const today = todayKstKey(now);
  return rows
    .filter((r) => (r.status === "INTERESTED" || r.status === "PLANNED") && r.deadlineAt)
    .map((r) => ({ ...r, dayDiff: daysBetween(today, dateOnlyKey(r.deadlineAt as Date)) }))
    .filter((r) => r.dayDiff >= 0 && r.dayDiff <= DEADLINE_WINDOW_DAYS)
    .sort((a, b) => a.dayDiff - b.dayDiff);
}

export function upcomingInterviews<T extends Row>(rows: T[], now: Date = new Date()) {
  return rows
    .filter((r) => r.status === "INTERVIEW" && r.interviewAt && r.interviewAt.getTime() >= now.getTime())
    .sort((a, b) => (a.interviewAt as Date).getTime() - (b.interviewAt as Date).getTime());
}
