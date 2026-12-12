import { handleRouteError, ok } from "@/lib/http";
import { getJobProvider } from "@/lib/jobs/provider";
import { getLastSync, listJobs } from "@/lib/queries";
import { requireApiUser } from "@/lib/session";

export async function GET() {
  const user = await requireApiUser();
  if ("response" in user) return user.response;
  const { userId } = user;
  try {
    const provider = getJobProvider();
    const [items, lastSync] = await Promise.all([listJobs(userId), getLastSync(userId)]);
    return ok({
      items,
      lastSync: lastSync?.fetchedAt ?? null,
      provider: { source: provider.source, displayName: provider.displayName },
    });
  } catch (error) {
    return handleRouteError(error, "GET /api/jobs");
  }
}
