import Link from "next/link";
import { CountUp } from "@/components/count-up";
import { Badge, EmptyState, PageHeader, btnPrimary, btnSecondary, cardCls } from "@/components/ui";
import { dDayLabel, formatDateTimeKst } from "@/lib/dates";
import { getDashboard } from "@/lib/queries";
import { STATUS_LABEL, STATUS_ORDER, STATUS_TONE } from "@/lib/status";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { kpis, statusCounts, deadlines, interviews, recent } = await getDashboard((await requireUser()).id);

  if (kpis.total === 0) {
    return (
      <>
        <PageHeader title="대시보드" description="지원 현황을 한눈에 확인합니다." />
        <EmptyState
          title="아직 등록된 지원 기록이 없습니다."
          description="채용공고에서 관심 공고를 골라 지원 기록을 만들거나, 지원 기록을 직접 추가해보세요."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/jobs" className={btnSecondary}>
                채용공고 보기
              </Link>
              <Link href="/applications/new" className={btnPrimary}>
                지원 기록 추가
              </Link>
            </div>
          }
        />
      </>
    );
  }

  const kpiItems = [
    { label: "전체 지원", value: kpis.total },
    { label: "진행 중", value: kpis.inProgress },
    { label: "서류 합격 이상", value: kpis.documentPassedOrLater },
    { label: "최종 합격", value: kpis.offer },
  ];

  return (
    <>
      <PageHeader title="대시보드" description="지원 현황과 마감 일정을 확인합니다." />

      <section aria-labelledby="kpi-title" className="mb-6">
        <h2 id="kpi-title" className="sr-only">
          요약 지표
        </h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {kpiItems.map((item) => (
            <div key={item.label} className={`${cardCls} p-4`}>
              <p className="text-xs font-medium text-slate-500">{item.label}</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                <CountUp value={item.value} />
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="status-title" className={`${cardCls} p-5`}>
          <h2 id="status-title" className="mb-3 font-semibold text-slate-900">
            상태별 현황
          </h2>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
            {STATUS_ORDER.map((status) => (
              <li key={status} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                <Badge className={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>
                <span className="text-sm font-semibold text-slate-800">{statusCounts[status as keyof typeof statusCounts]}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="deadline-title" className={`${cardCls} p-5`}>
          <h2 id="deadline-title" className="mb-3 font-semibold text-slate-900">
            마감 임박 (14일 이내)
          </h2>
          {deadlines.length === 0 ? (
            <p className="text-sm text-slate-500">14일 이내에 마감되는 지원 예정 건이 없습니다.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {deadlines.map((d) => (
                <li key={d.id}>
                  <Link href={`/applications/${d.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-indigo-700">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{d.companyName}</span>
                      <span className="block truncate text-xs text-slate-500">{d.positionTitle}</span>
                    </span>
                    <span className="shrink-0 rounded-md bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700">
                      {d.deadlineAt ? dDayLabel(d.deadlineAt) : ""}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="interview-title" className={`${cardCls} p-5`}>
          <h2 id="interview-title" className="mb-3 font-semibold text-slate-900">
            예정된 면접
          </h2>
          {interviews.length === 0 ? (
            <p className="text-sm text-slate-500">예정된 면접 일정이 없습니다.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {interviews.map((i) => (
                <li key={i.id}>
                  <Link href={`/applications/${i.id}`} className="block py-3 hover:text-indigo-700">
                    <span className="block truncate text-sm font-medium">{i.companyName}</span>
                    <span className="block text-xs text-slate-500">{formatDateTimeKst(i.interviewAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="recent-title" className={`${cardCls} p-5`}>
          <div className="mb-3 flex items-center justify-between">
            <h2 id="recent-title" className="font-semibold text-slate-900">
              최근 수정한 지원
            </h2>
            <Link href="/applications" className="text-sm font-medium text-indigo-700 hover:underline">
              전체 보기
            </Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {recent.map((r) => (
              <li key={r.id}>
                <Link href={`/applications/${r.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-indigo-700">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{r.companyName}</span>
                    <span className="block truncate text-xs text-slate-500">{r.positionTitle}</span>
                  </span>
                  <Badge className={`shrink-0 ${STATUS_TONE[r.status]}`}>{STATUS_LABEL[r.status]}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
