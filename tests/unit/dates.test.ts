import { describe, expect, it } from "vitest";
import { dDayLabel, daysBetween, dateOnlyKey, formatDateOnly, toKstInputValue, todayKstKey } from "@/lib/dates";

describe("KST day boundary", () => {
  it("uses the KST date at 23:30 KST", () => {
    expect(todayKstKey(new Date("2026-11-18T14:30:00Z"))).toBe("2026-11-18");
  });

  it("rolls over to the next KST day at 00:30 KST", () => {
    expect(todayKstKey(new Date("2026-11-18T15:30:00Z"))).toBe("2026-11-19");
  });
});

describe("dDayLabel", () => {
  const deadline = new Date("2026-11-20T00:00:00Z");

  it("counts down on KST dates", () => {
    expect(dDayLabel(deadline, new Date("2026-11-18T14:30:00Z"))).toBe("D-2");
    expect(dDayLabel(deadline, new Date("2026-11-18T15:30:00Z"))).toBe("D-1");
  });

  it("shows D-day on the deadline day and a past label after", () => {
    expect(dDayLabel(new Date("2026-11-19T00:00:00Z"), new Date("2026-11-18T15:30:00Z"))).toBe("D-day");
    expect(dDayLabel(new Date("2026-11-17T00:00:00Z"), new Date("2026-11-18T15:30:00Z"))).toBe("마감 지남");
  });
});

describe("date helpers", () => {
  it("formats @db.Date values from their UTC components", () => {
    expect(dateOnlyKey(new Date("2026-05-10T00:00:00.000Z"))).toBe("2026-05-10");
    expect(formatDateOnly(new Date("2026-05-10T00:00:00.000Z"))).toBe("2026.05.10");
  });

  it("converts a stored instant to a KST datetime-local value", () => {
    expect(toKstInputValue(new Date("2026-11-18T15:30:00Z"))).toBe("2026-11-19T00:30");
  });

  it("counts whole days between keys", () => {
    expect(daysBetween("2026-02-27", "2026-03-01")).toBe(2);
  });
});
