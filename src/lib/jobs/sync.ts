import { db } from "@/lib/db";
import { getJobProvider } from "@/lib/jobs/provider";

// (source, externalId) 기준 업서트로 같은 공고가 두 번 저장되지 않게 한다.
export async function syncJobPostings() {
  const provider = getJobProvider();
  const postings = await provider.fetchPostings();
  const fetchedAt = new Date();

  let created = 0;
  let updated = 0;
  for (const posting of postings) {
    const where = { source_externalId: { source: provider.source, externalId: posting.externalId } };
    const existing = await db.jobPosting.findUnique({ where, select: { id: true } });
    await db.jobPosting.upsert({
      where,
      create: { ...posting, source: provider.source, fetchedAt },
      update: { ...posting, fetchedAt },
    });
    if (existing) updated += 1;
    else created += 1;
  }

  return { provider: provider.displayName, isSample: provider.isSample, fetched: postings.length, created, updated, fetchedAt };
}
