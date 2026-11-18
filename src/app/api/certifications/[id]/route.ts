import { db } from "@/lib/db";
import { fail, handleRouteError, noContent, ok, parseBody } from "@/lib/http";
import { certificationSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const row = await db.certification.findUnique({ where: { id } });
    if (!row) return fail(404, "자격증을 찾을 수 없습니다.");
    return ok(row);
  } catch (error) {
    return handleRouteError(error, "GET /api/certifications/:id");
  }
}

export async function PATCH(request: Request, { params }: Ctx) {
  const { id } = await params;
  const body = await parseBody(request, certificationSchema.partial());
  if ("response" in body) return body.response;
  try {
    return ok(await db.certification.update({ where: { id }, data: body.data }));
  } catch (error) {
    return handleRouteError(error, "PATCH /api/certifications/:id");
  }
}

export async function DELETE(_request: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    await db.certification.delete({ where: { id } });
    return noContent();
  } catch (error) {
    return handleRouteError(error, "DELETE /api/certifications/:id");
  }
}
