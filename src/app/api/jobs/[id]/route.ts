import { db } from "@/lib/db";
import { fail, handleRouteError, noContent, ok, parseBody } from "@/lib/http";
import { postingFields } from "@/lib/posting-parser";
import { manualPostingSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

// 외부 API 공고는 다음 동기화 때 덮어써지므로 붙여넣은 공고만 수정한다.
export async function PATCH(request: Request, { params }: Ctx) {
  const { id } = await params;
  const body = await parseBody(request, manualPostingSchema);
  if ("response" in body) return body.response;
  try {
    const job = await db.jobPosting.findUnique({ where: { id }, select: { source: true } });
    if (!job) return fail(404, "공고를 찾을 수 없습니다.");
    if (job.source !== "manual") return fail(400, "붙여넣은 공고만 수정할 수 있습니다.");
    const updated = await db.jobPosting.update({
      where: { id },
      data: {
        companyName: body.data.companyName,
        title: body.data.title,
        sourceUrl: body.data.sourceUrl ?? "",
        ...postingFields(body.data.sourceText),
      },
      select: { id: true },
    });
    return ok(updated);
  } catch (error) {
    return handleRouteError(error, "PATCH /api/jobs/:id");
  }
}

// 연결된 지원 기록은 남고 jobPostingId만 null이 된다(onDelete: SetNull).
export async function DELETE(_request: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    await db.jobPosting.delete({ where: { id } });
    return noContent();
  } catch (error) {
    return handleRouteError(error, "DELETE /api/jobs/:id");
  }
}
