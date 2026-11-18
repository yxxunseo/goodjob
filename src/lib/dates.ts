export const KST = "Asia/Seoul";

const dateFmt = new Intl.DateTimeFormat("en-CA", { timeZone: KST, year: "numeric", month: "2-digit", day: "2-digit" });
const dateTimeFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: KST,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

// @db.Date 필드는 UTC 자정으로 저장되므로 UTC 구성요소를 그대로 쓴다.
export function dateOnlyKey(value: Date) {
  return value.toISOString().slice(0, 10);
}

export function formatDateOnly(value: Date | null | undefined) {
  if (!value) return "";
  return dateOnlyKey(value).replaceAll("-", ".");
}

export function formatDateTimeKst(value: Date | null | undefined) {
  if (!value) return "";
  const parts = Object.fromEntries(dateTimeFmt.formatToParts(value).map((p) => [p.type, p.value]));
  return `${parts.year}.${parts.month}.${parts.day} ${parts.hour}:${parts.minute}`;
}

export function todayKstKey(now: Date = new Date()) {
  return dateFmt.format(now);
}

// <input type="datetime-local"> 값(KST 기준)
export function toKstInputValue(value: Date | null | undefined) {
  if (!value) return "";
  const parts = Object.fromEntries(dateTimeFmt.formatToParts(value).map((p) => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

export function daysBetween(fromKey: string, toKey: string) {
  const ms = Date.parse(`${toKey}T00:00:00Z`) - Date.parse(`${fromKey}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

export function dDayLabel(deadline: Date, now: Date = new Date()) {
  const diff = daysBetween(todayKstKey(now), dateOnlyKey(deadline));
  if (diff === 0) return "D-day";
  if (diff > 0) return `D-${diff}`;
  return "마감 지남";
}
