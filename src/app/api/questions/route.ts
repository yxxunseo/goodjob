import { db } from "@/lib/db";
import { fail, handleRouteError, ok, parseBody } from "@/lib/http";
import { listQuestions } from "@/lib/queries";
import { questionCreateSchema } from "@/lib/validation";

export async function GET(request: Request) {
  try {
    const applicationId = new URL(request.url).searchParams.get("applicationId") ?? undefined;
    return ok(await listQuestions(applicationId));
  } catch (error) {
    return handleRouteError(error, "GET /api/questions");
  }
}

export async function POST(request: Request) {
  const body = await parseBody(request, questionCreateSchema);
  if ("response" in body) return body.response;
  try {
    if (body.data.applicationId) {
      const app = await db.application.findUnique({ where: { id: body.data.applicationId }, select: { id: true } });
      if (!app) return fail(400, "연결하려는 지원 기록을 찾을 수 없습니다.", { applicationId: ["존재하지 않는 지원 기록입니다."] });
    }
    const created = await db.applicationQuestion.create({ data: body.data, select: { id: true } });
    return ok(created, 201);
  } catch (error) {
    return handleRouteError(error, "POST /api/questions");
  }
}
