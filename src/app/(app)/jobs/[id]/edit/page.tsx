import { notFound } from "next/navigation";
import { ManualPostingForm } from "@/components/manual-posting-form";
import { PageHeader } from "@/components/ui";
import { getJob } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function EditJobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const job = await getJob(user.id, id);
  if (!job || job.source !== "manual") notFound();

  return (
    <>
      <PageHeader title="공고 수정" description="내용을 고치고 저장하면 자격 요건, 제출 서류, 마감일, 유의 사항을 다시 정리합니다." />
      <ManualPostingForm
        initial={{
          id: job.id,
          companyName: job.companyName,
          title: job.title,
          sourceUrl: job.sourceUrl,
          sourceText: job.description ?? "",
        }}
      />
    </>
  );
}
