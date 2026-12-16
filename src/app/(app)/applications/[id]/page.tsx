import Link from "next/link";
import { notFound } from "next/navigation";
import { ApplicationForm, DeleteApplicationButton } from "@/components/application-form";
import { FilesPanel } from "@/components/files-panel";
import { QuestionsPanel } from "@/components/questions-panel";
import { Badge, PageHeader, btnSecondary } from "@/components/ui";
import { maxUploadBytes } from "@/lib/files";
import { dateOnlyKey, formatDateTimeKst, toKstInputValue } from "@/lib/dates";
import { getApplication } from "@/lib/queries";
import { STATUS_LABEL, STATUS_TONE } from "@/lib/status";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function ApplicationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const app = await getApplication(user.id, id);
  if (!app) notFound();

  const defaults = {
    companyName: app.companyName,
    positionTitle: app.positionTitle,
    status: app.status,
    jobPostingId: app.jobPostingId ?? "",
    appliedAt: app.appliedAt ? dateOnlyKey(app.appliedAt) : "",
    deadlineAt: app.deadlineAt ? dateOnlyKey(app.deadlineAt) : "",
    interviewAt: toKstInputValue(app.interviewAt),
    interviewLocation: app.interviewLocation ?? "",
    memo: app.memo ?? "",
    resultNote: app.resultNote ?? "",
  };

  const questions = app.questions.map((q) => ({
    id: q.id,
    title: q.title,
    questionText: q.questionText,
    maxChars: q.maxChars,
    answer: q.answer?.content ?? null,
  }));

  const files = app.files.map((f) => ({
    id: f.id,
    originalName: f.originalName,
    sizeBytes: f.sizeBytes,
    category: f.category,
    uploadedAtLabel: formatDateTimeKst(f.uploadedAt),
  }));

  return (
    <>
      <PageHeader
        title={app.companyName}
        description={app.positionTitle}
        actions={
          <>
            <Badge className={STATUS_TONE[app.status]}>{STATUS_LABEL[app.status]}</Badge>
            <Link href="/applications" className={btnSecondary}>
              지원 관리로
            </Link>
          </>
        }
      />

      {app.jobPosting ? (
        <p className="mb-6 text-sm text-slate-600">
          연결된 채용공고: {app.jobPosting.title}
          {app.jobPosting.sourceUrl ? (
            <>
              {" "}
              <a
                href={app.jobPosting.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-indigo-700 underline underline-offset-2"
              >
                원문 보기
              </a>
            </>
          ) : null}
        </p>
      ) : null}

      <div className="space-y-10">
        <section aria-labelledby="info-heading" className="space-y-3">
          <h2 id="info-heading" className="text-lg font-semibold text-slate-900">
            지원 정보
          </h2>
          <ApplicationForm id={app.id} defaults={defaults} />
        </section>

        <section aria-labelledby="questions-heading" className="space-y-3">
          <h2 id="questions-heading" className="text-lg font-semibold text-slate-900">
            문항과 답변
          </h2>
          <QuestionsPanel applicationId={app.id} questions={questions} />
        </section>

        <section aria-labelledby="files-heading" className="space-y-3">
          <h2 id="files-heading" className="text-lg font-semibold text-slate-900">
            첨부 파일
          </h2>
          <FilesPanel applicationId={app.id} files={files} maxUploadMb={Math.round(maxUploadBytes() / 1024 / 1024)} />
        </section>

        <section aria-labelledby="danger-heading" className="border-t border-slate-200 pt-6">
          <h2 id="danger-heading" className="mb-3 text-sm font-semibold text-slate-700">
            지원 기록 삭제
          </h2>
          <DeleteApplicationButton id={app.id} fileCount={files.length} questionCount={questions.length} />
        </section>
      </div>
    </>
  );
}
