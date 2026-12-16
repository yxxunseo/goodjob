import { db } from "@/lib/db";
import { fail, handleRouteError, ok } from "@/lib/http";
import {
  CANONICAL_MIME,
  extensionOf,
  hasExpectedHeader,
  maxUploadBytes,
  sanitizeDisplayName,
} from "@/lib/files";
import { getFileStorage } from "@/lib/storage";
import { fileCategorySchema } from "@/lib/validation";
import { requireApiUser } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };

const MULTIPART_OVERHEAD_BYTES = 64 * 1024;

export async function POST(request: Request, { params }: Ctx) {
  const user = await requireApiUser();
  if ("response" in user) return user.response;
  const { userId } = user;
  try {
    const { id } = await params;
    const maxBytes = maxUploadBytes();

    const contentLength = Number(request.headers.get("content-length") ?? "0");
    if (contentLength > maxBytes + MULTIPART_OVERHEAD_BYTES) {
      return fail(413, `파일은 ${Math.round(maxBytes / 1024 / 1024)}MB 이하만 업로드할 수 있습니다.`);
    }

    const application = await db.application.findUnique({ where: { id, userId }, select: { id: true } });
    if (!application) return fail(404, "지원 기록을 찾을 수 없습니다.");

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return fail(400, "파일 업로드 요청 형식이 올바르지 않습니다.");
    }

    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return fail(400, "업로드할 파일을 선택해주세요.", { file: ["파일이 필요합니다."] });
    }
    if (file.size > maxBytes) {
      return fail(413, `파일은 ${Math.round(maxBytes / 1024 / 1024)}MB 이하만 업로드할 수 있습니다.`);
    }

    const ext = extensionOf(file.name);
    if (!ext) {
      return fail(400, "PDF, DOCX, HWP, HWPX 파일만 업로드할 수 있습니다.", { file: ["허용되지 않는 확장자입니다."] });
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    if (!hasExpectedHeader(ext, bytes)) {
      return fail(400, "파일 내용이 확장자와 일치하지 않아 업로드할 수 없습니다.", {
        file: ["파일 형식 검증에 실패했습니다."],
      });
    }

    const parsedCategory = fileCategorySchema.safeParse(form.get("category") ?? undefined);
    if (!parsedCategory.success) {
      return fail(400, "파일 분류가 올바르지 않습니다.", { category: ["허용되지 않는 분류입니다."] });
    }

    const storage = getFileStorage();
    const storageKey = await storage.save(bytes, ext);
    try {
      const row = await db.uploadedFile.create({
        data: {
          applicationId: id,
          originalName: sanitizeDisplayName(file.name),
          storageKey,
          mimeType: CANONICAL_MIME[ext],
          sizeBytes: bytes.length,
          category: parsedCategory.data,
        },
        select: { id: true, originalName: true, mimeType: true, sizeBytes: true, category: true, uploadedAt: true },
      });
      return ok(row, 201);
    } catch (error) {
      await storage.remove(storageKey).catch(() => undefined);
      throw error;
    }
  } catch (error) {
    return handleRouteError(error, "POST /api/applications/:id/files");
  }
}
