import { db } from "@/lib/db";
import { handleRouteError, ok, parseBody } from "@/lib/http";
import { listCertifications } from "@/lib/queries";
import { certificationSchema } from "@/lib/validation";
import { requireApiUser } from "@/lib/session";

export async function GET() {
  const user = await requireApiUser();
  if ("response" in user) return user.response;
  const { userId } = user;
  try {
    return ok(await listCertifications(userId));
  } catch (error) {
    return handleRouteError(error, "GET /api/certifications");
  }
}

export async function POST(request: Request) {
  const user = await requireApiUser();
  if ("response" in user) return user.response;
  const { userId } = user;
  const body = await parseBody(request, certificationSchema);
  if ("response" in body) return body.response;
  try {
    return ok(await db.certification.create({ data: { ...body.data, userId } }), 201);
  } catch (error) {
    return handleRouteError(error, "POST /api/certifications");
  }
}
