import Link from "next/link";
import { PageHeader, btnPrimary } from "@/components/ui";
import { JobsBrowser } from "@/components/jobs-browser";
import { getJobProvider } from "@/lib/jobs/provider";
import { getLastSync, listJobs } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function JobsPage() {
  const user = await requireUser();
  const [items, lastSync] = await Promise.all([listJobs(user.id), getLastSync(user.id)]);
  const provider = getJobProvider();

  return (
    <>
      <PageHeader
        title="채용공고"
        description="공고를 붙여넣으면 자격 요건, 제출 서류, 마감일, 유의 사항을 정리해 보여줍니다."
        actions={
          <Link href="/jobs/new" className={btnPrimary}>
            공고 붙여넣기
          </Link>
        }
      />
      <JobsBrowser
        items={items}
        lastSync={lastSync?.fetchedAt ?? null}
        providerName={provider.displayName}
      />
    </>
  );
}
