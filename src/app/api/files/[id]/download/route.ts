import { db } from "@/lib/db";
import { contentDisposition } from "@/lib/files";
import { fail, handleRouteError } from "@/lib/http";
import { getFileStorage } from "@/lib/storage";
import { requireApiUser } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Ctx) {
  const user = await requireApiUser();
  if ("response" in user) return user.response;
  const { userId } = user;
  try {
    const { id } = await params;
    const file = await db.uploadedFile.findUnique({
      where: { id, application: { userId } },
      select: { originalName: true, mimeType: true, storageKey: true, sizeBytes: true },
    });
    if (!file) return fail(404, "파일을 찾을 수 없습니다.");

    let bytes: Buffer;
    try {
      bytes = await getFileStorage().read(file.storageKey);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return fail(404, "저장된 파일을 찾을 수 없습니다.");
      throw error;
    }

    return new Response(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": file.mimeType,
        "Content-Length": String(bytes.length),
        "Content-Disposition": contentDisposition(file.originalName),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return handleRouteError(error, "GET /api/files/:id/download");
  }
}
