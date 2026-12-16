import { fail, handleRouteError, ok } from "@/lib/http";
import { JobProviderError } from "@/lib/jobs/provider";
import { syncJobPostings } from "@/lib/jobs/sync";
import { requireApiUser } from "@/lib/session";

export async function POST() {
  const user = await requireApiUser();
  if ("response" in user) return user.response;
  const { userId } = user;
  try {
    return ok(await syncJobPostings(userId));
  } catch (error) {
    if (error instanceof JobProviderError) {
      console.error(`[POST /api/jobs/sync] ${error.code}: ${error.message}`);
      const status = error.code === "UPSTREAM_FAILED" ? 502 : 503;
      return fail(status, error.message);
    }
    return handleRouteError(error, "POST /api/jobs/sync");
  }
}
