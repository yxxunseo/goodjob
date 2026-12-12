import { handleRouteError, ok } from "@/lib/http";
import { getDashboard } from "@/lib/queries";
import { requireApiUser } from "@/lib/session";

export async function GET() {
  const user = await requireApiUser();
  if ("response" in user) return user.response;
  const { userId } = user;
  try {
    return ok(await getDashboard(userId));
  } catch (error) {
    return handleRouteError(error, "GET /api/dashboard");
  }
}
