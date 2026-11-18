import { handleRouteError, ok } from "@/lib/http";
import { getDashboard } from "@/lib/queries";

export async function GET() {
  try {
    return ok(await getDashboard());
  } catch (error) {
    return handleRouteError(error, "GET /api/dashboard");
  }
}
