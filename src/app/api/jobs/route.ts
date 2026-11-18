import { handleRouteError, ok } from "@/lib/http";
import { getJobProvider } from "@/lib/jobs/provider";
import { getLastSync, listJobs } from "@/lib/queries";

export async function GET() {
  try {
    const provider = getJobProvider();
    const [items, lastSync] = await Promise.all([listJobs(), getLastSync()]);
    return ok({
      items,
      lastSync: lastSync?.fetchedAt ?? null,
      provider: { source: provider.source, displayName: provider.displayName, isSample: provider.isSample },
    });
  } catch (error) {
    return handleRouteError(error, "GET /api/jobs");
  }
}
