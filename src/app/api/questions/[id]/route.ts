import { db } from "@/lib/db";
import { fail, handleRouteError, noContent, ok, parseBody } from "@/lib/http";
import { countChars, questionUpdateSchema } from "@/lib/validation";
import { requireApiUser } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };

async function findQuestion(userId: string, id: string) {
  return db.applicationQuestion.findUnique({
    where: { id, userId },
    include: { answer: { select: { content: true, updatedAt: true } } },
  });
}

export async function GET(_request: Request, { params }: Ctx) {
  const user = await requireApiUser();
  if ("response" in user) return user.response;
  const { userId } = user;
  try {
    const { id } = await params;
    const row = await findQuestion(userId, id);
    if (!row) return fail(404, "문항을 찾을 수 없습니다.");
    return ok(row);
  } catch (error) {
    return handleRouteError(error, "GET /api/questions/:id");
  }
}

export async function PATCH(request: Request, { params }: Ctx) {
  const user = await requireApiUser();
  if ("response" in user) return user.response;
  const { userId } = user;
  const { id } = await params;
  const body = await parseBody(request, questionUpdateSchema);
  if ("response" in body) return body.response;
  const { answer, ...fields } = body.data;
  try {
    const current = await db.applicationQuestion.findUnique({ where: { id, userId }, select: { maxChars: true } });
    if (!current) return fail(404, "문항을 찾을 수 없습니다.");
    if (fields.applicationId) {
      const app = await db.application.findUnique({ where: { id: fields.applicationId, userId }, select: { id: true } });
      if (!app) return fail(400, "연결하려는 지원 기록을 찾을 수 없습니다.", { applicationId: ["존재하지 않는 지원 기록입니다."] });
    }

    const maxChars = fields.maxChars !== undefined ? fields.maxChars : current.maxChars;
    if (typeof answer === "string" && maxChars && countChars(answer) > maxChars) {
      return fail(400, "답변이 최대 글자 수를 초과했습니다.", { answer: [`최대 ${maxChars}자까지 저장할 수 있습니다.`] });
    }

    await db.$transaction(async (tx) => {
      await tx.applicationQuestion.update({ where: { id, userId }, data: fields });
      if (answer === undefined) return;
      if (answer === null || answer.trim() === "") {
        await tx.answer.deleteMany({ where: { questionId: id } });
      } else {
        await tx.answer.upsert({
          where: { questionId: id },
          create: { questionId: id, content: answer },
          update: { content: answer },
        });
      }
    });
    return ok(await findQuestion(userId, id));
  } catch (error) {
    return handleRouteError(error, "PATCH /api/questions/:id");
  }
}

export async function DELETE(_request: Request, { params }: Ctx) {
  const user = await requireApiUser();
  if ("response" in user) return user.response;
  const { userId } = user;
  try {
    const { id } = await params;
    await db.applicationQuestion.delete({ where: { id, userId } });
    return noContent();
  } catch (error) {
    return handleRouteError(error, "DELETE /api/questions/:id");
  }
}
