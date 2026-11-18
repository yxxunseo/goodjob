import { PageHeader } from "@/components/ui";
import { JobsBrowser } from "@/components/jobs-browser";
import { getJobProvider } from "@/lib/jobs/provider";
import { getLastSync, listJobs } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function JobsPage() {
  const [items, lastSync] = await Promise.all([listJobs(), getLastSync()]);
  const provider = getJobProvider();

  return (
    <>
      <PageHeader title="채용공고" description="공식 API로 가져온 공고를 확인하고 지원 기록으로 옮길 수 있습니다." />
      <JobsBrowser
        items={items}
        lastSync={lastSync?.fetchedAt ?? null}
        providerName={provider.displayName}
        isSample={provider.isSample}
      />
    </>
  );
}
