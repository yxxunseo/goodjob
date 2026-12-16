import { ApplicationForm } from "@/components/application-form";
import { PageHeader } from "@/components/ui";
import { db } from "@/lib/db";
import { dateOnlyKey } from "@/lib/dates";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function NewApplicationPage({ searchParams }: { searchParams: Promise<{ jobId?: string }> }) {
  const { jobId } = await searchParams;
  const user = await requireUser();
  const job = jobId
    ? await db.jobPosting.findUnique({ where: { id: jobId, userId: user.id }, select: { id: true, companyName: true, title: true, deadlineAt: true } })
    : null;

  return (
    <>
      <PageHeader
        title="지원 기록 추가"
        description={job ? "채용공고 정보를 불러왔습니다. 필요한 내용만 수정해 저장하세요." : "지원하려는 기업과 직무를 기록하세요."}
      />
      {jobId && !job ? (
        <p role="alert" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          연결하려던 채용공고를 찾을 수 없어 직접 입력할 수 있도록 비워 두었습니다.
        </p>
      ) : null}
      <ApplicationForm
        defaults={{
          companyName: job?.companyName ?? "",
          positionTitle: job?.title ?? "",
          status: "INTERESTED",
          jobPostingId: job?.id ?? "",
          appliedAt: "",
          deadlineAt: job?.deadlineAt ? dateOnlyKey(job.deadlineAt) : "",
          interviewAt: "",
          interviewLocation: "",
          memo: "",
          resultNote: "",
        }}
      />
    </>
  );
}
