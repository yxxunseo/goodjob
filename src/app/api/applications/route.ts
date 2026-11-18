import { db } from "@/lib/db";
import { fail, handleRouteError, ok, parseBody } from "@/lib/http";
import { listApplications } from "@/lib/queries";
import { applicationCreateSchema } from "@/lib/validation";

export async function GET() {
  try {
    return ok(await listApplications());
  } catch (error) {
    return handleRouteError(error, "GET /api/applications");
  }
}

export async function POST(request: Request) {
  const body = await parseBody(request, applicationCreateSchema);
  if ("response" in body) return body.response;
  try {
    if (body.data.jobPostingId) {
      const job = await db.jobPosting.findUnique({ where: { id: body.data.jobPostingId }, select: { id: true } });
      if (!job) return fail(400, "연결하려는 채용공고를 찾을 수 없습니다.", { jobPostingId: ["존재하지 않는 공고입니다."] });
    }
    const created = await db.application.create({ data: body.data, select: { id: true } });
    return ok(created, 201);
  } catch (error) {
    return handleRouteError(error, "POST /api/applications");
  }
}
