import { DocumentsManager } from "@/components/documents-manager";
import { PageHeader } from "@/components/ui";
import { listApplications, listQuestions } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const user = await requireUser();
  const [questions, applications] = await Promise.all([listQuestions(user.id), listApplications(user.id)]);

  return (
    <>
      <PageHeader title="지원서 보관함" description="자기소개서 문항과 답변을 모아 관리합니다. 글자 수 제한도 함께 확인하세요." />
      <DocumentsManager
        questions={questions.map((q) => ({
          id: q.id,
          title: q.title,
          questionText: q.questionText,
          maxChars: q.maxChars,
          applicationId: q.applicationId,
          answer: q.answer ? { content: q.answer.content } : null,
          application: q.application,
        }))}
        applications={applications.map((a) => ({ id: a.id, companyName: a.companyName, positionTitle: a.positionTitle }))}
      />
    </>
  );
}
