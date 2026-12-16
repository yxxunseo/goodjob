import Link from "next/link";
import { notFound } from "next/navigation";
import { JobDeleteButton } from "@/components/job-delete-button";
import { Badge, PageHeader, btnPrimary, btnSecondary, cardCls } from "@/components/ui";
import { dDayLabel, formatDateTimeKst } from "@/lib/dates";
import { getJob } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

function toItems(value: string | null) {
  return value ? value.split("\n").map((s) => s.trim()).filter(Boolean) : [];
}

function Section({ title, items, tone = "default", empty }: { title: string; items: string[]; tone?: "default" | "warn"; empty: string }) {
  const toneCls = tone === "warn" ? "border-amber-200 bg-amber-50" : "border-slate-200 bg-white";
  return (
    <section className={`rounded-xl border p-5 shadow-sm ${toneCls}`}>
      <h2 className="mb-3 text-base font-semibold text-slate-900">{title}</h2>
      {items.length > 0 ? (
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-800">
          {items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-500">{empty}</p>
      )}
    </section>
  );
}

export default async function JobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const job = await getJob(user.id, id);
  if (!job) notFound();

  const deadline = job.deadlineAt;
  const now = new Date();

  return (
    <>
      <PageHeader
        title={job.title}
        description={job.companyName}
        actions={
          <>
            <Link href={`/applications/new?jobId=${job.id}`} className={btnPrimary}>
              지원 기록 만들기
            </Link>
            {job.source === "manual" ? (
              <Link href={`/jobs/${job.id}/edit`} className={btnSecondary}>
                수정
              </Link>
            ) : null}
            <JobDeleteButton id={job.id} linkedApplications={job._count.applications} />
            <Link href="/jobs" className={btnSecondary}>
              공고 목록
            </Link>
          </>
        }
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {deadline ? (
          <Badge className="bg-rose-50 text-rose-700 ring-1 ring-rose-200">
            마감 {formatDateTimeKst(deadline)} ({dDayLabel(deadline, now)})
          </Badge>
        ) : (
          <Badge className="bg-slate-100 text-slate-700">마감일 미확인</Badge>
        )}
        {job.category ? <Badge className="bg-indigo-50 text-indigo-700">{job.category}</Badge> : null}
        {job.employmentType ? <Badge className="bg-slate-100 text-slate-700">{job.employmentType}</Badge> : null}
        {job.sourceUrl ? (
          <a href={job.sourceUrl} target="_blank" rel="noopener noreferrer" className="self-center text-sm font-medium text-indigo-700 underline underline-offset-2">
            원문 보기
          </a>
        ) : null}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Section title="제출 서류" items={toItems(job.requiredDocs)} empty="공고에서 제출 서류를 찾지 못했습니다. 원문을 확인해 주세요." />
        <Section title="유의 사항" items={toItems(job.cautions)} tone="warn" empty="공고에서 유의 사항을 찾지 못했습니다." />
        <Section title="지원 자격" items={toItems(job.requirements)} empty="공고에서 지원 자격을 찾지 못했습니다. 원문을 확인해 주세요." />
        <Section title="우대 사항" items={toItems(job.preferred)} empty="우대 사항이 없거나 찾지 못했습니다." />
      </div>

      <details className={`${cardCls} mt-6 p-5`}>
        <summary className="cursor-pointer text-sm font-semibold text-slate-800">공고 원문 전체 보기</summary>
        <pre className="mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">{job.description ?? "저장된 원문이 없습니다."}</pre>
      </details>
    </>
  );
}
