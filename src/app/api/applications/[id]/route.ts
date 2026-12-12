import { db } from "@/lib/db";
import { fail, handleRouteError, noContent, ok, parseBody } from "@/lib/http";
import { getApplication } from "@/lib/queries";
import { getFileStorage } from "@/lib/storage";
import { applicationUpdateSchema } from "@/lib/validation";
import { requireApiUser } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Ctx) {
  const user = await requireApiUser();
  if ("response" in user) return user.response;
  const { userId } = user;
  try {
    const { id } = await params;
    const row = await getApplication(userId, id);
    if (!row) return fail(404, "지원 기록을 찾을 수 없습니다.");
    return ok(row);
  } catch (error) {
    return handleRouteError(error, "GET /api/applications/:id");
  }
}

export async function PATCH(request: Request, { params }: Ctx) {
  const user = await requireApiUser();
  if ("response" in user) return user.response;
  const { userId } = user;
  const { id } = await params;
  const body = await parseBody(request, applicationUpdateSchema);
  if ("response" in body) return body.response;
  try {
    if (body.data.jobPostingId) {
      const job = await db.jobPosting.findUnique({ where: { id: body.data.jobPostingId, userId }, select: { id: true } });
      if (!job) return fail(400, "연결하려는 채용공고를 찾을 수 없습니다.", { jobPostingId: ["존재하지 않는 공고입니다."] });
    }
    await db.application.update({ where: { id, userId }, data: body.data, select: { id: true } });
    return ok(await getApplication(userId, id));
  } catch (error) {
    return handleRouteError(error, "PATCH /api/applications/:id");
  }
}

// 문항은 답변 보존을 위해 연결만 해제되고, 파일은 DB 행과 저장소 파일을 함께 삭제한다.
// 클라이언트는 삭제 전에 연결된 파일 수를 확인 모달에 표시한다.
export async function DELETE(_request: Request, { params }: Ctx) {
  const user = await requireApiUser();
  if ("response" in user) return user.response;
  const { userId } = user;
  try {
    const { id } = await params;
    const files = await db.uploadedFile.findMany({ where: { applicationId: id, application: { userId } }, select: { storageKey: true } });
    await db.application.delete({ where: { id, userId } });
    const storage = getFileStorage();
    for (const file of files) {
      await storage.remove(file.storageKey).catch((error) => console.error("[DELETE application] file cleanup failed", error));
    }
    return noContent();
  } catch (error) {
    return handleRouteError(error, "DELETE /api/applications/:id");
  }
}
