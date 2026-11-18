import { db } from "@/lib/db";
import { handleRouteError, ok, parseBody } from "@/lib/http";
import { listCertifications } from "@/lib/queries";
import { certificationSchema } from "@/lib/validation";

export async function GET() {
  try {
    return ok(await listCertifications());
  } catch (error) {
    return handleRouteError(error, "GET /api/certifications");
  }
}

export async function POST(request: Request) {
  const body = await parseBody(request, certificationSchema);
  if ("response" in body) return body.response;
  try {
    return ok(await db.certification.create({ data: body.data }), 201);
  } catch (error) {
    return handleRouteError(error, "POST /api/certifications");
  }
}
