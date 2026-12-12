import { db } from "@/lib/db";
import { fail, handleRouteError, noContent } from "@/lib/http";
import { getFileStorage } from "@/lib/storage";
import { requireApiUser } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };

// DB 행을 먼저 지우고 저장 파일은 best-effort로 정리한다. 파일 정리가 실패해도 목록에는 다시 나타나지 않는다.
export async function DELETE(_request: Request, { params }: Ctx) {
  const user = await requireApiUser();
  if ("response" in user) return user.response;
  const { userId } = user;
  try {
    const { id } = await params;
    const file = await db.uploadedFile.findUnique({ where: { id, application: { userId } }, select: { id: true, storageKey: true } });
    if (!file) return fail(404, "파일을 찾을 수 없습니다.");
    await db.uploadedFile.delete({ where: { id } });
    await getFileStorage()
      .remove(file.storageKey)
      .catch((error) => console.error("[DELETE /api/files/:id] storage cleanup failed", error));
    return noContent();
  } catch (error) {
    return handleRouteError(error, "DELETE /api/files/:id");
  }
}
