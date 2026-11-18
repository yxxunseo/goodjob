import { fail, handleRouteError, ok } from "@/lib/http";
import { JobProviderError } from "@/lib/jobs/provider";
import { syncJobPostings } from "@/lib/jobs/sync";

export async function POST() {
  try {
    return ok(await syncJobPostings());
  } catch (error) {
    if (error instanceof JobProviderError) {
      console.error(`[POST /api/jobs/sync] ${error.code}: ${error.message}`);
      const status = error.code === "UPSTREAM_FAILED" ? 502 : 503;
      return fail(status, error.message);
    }
    return handleRouteError(error, "POST /api/jobs/sync");
  }
}
