import { db } from "@/lib/db";
import { fail, handleRouteError, noContent, ok, parseBody } from "@/lib/http";
import { getProjectById } from "@/lib/queries";
import { upsertSkills } from "@/lib/tags";
import { projectSchema } from "@/lib/validation";
import { requireApiUser } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Ctx) {
  const user = await requireApiUser();
  if ("response" in user) return user.response;
  const { userId } = user;
  try {
    const { id } = await params;
    const row = await getProjectById(userId, id);
    if (!row) return fail(404, "프로젝트를 찾을 수 없습니다.");
    return ok(row);
  } catch (error) {
    return handleRouteError(error, "GET /api/projects/:id");
  }
}

export async function PATCH(request: Request, { params }: Ctx) {
  const user = await requireApiUser();
  if ("response" in user) return user.response;
  const { userId } = user;
  const { id } = await params;
  const body = await parseBody(request, projectSchema.partial());
  if ("response" in body) return body.response;
  try {
    const { skills, ...fields } = body.data;
    await db.$transaction(async (tx) => {
      await tx.project.update({ where: { id, userId }, data: fields, select: { id: true } });
      if (skills) {
        const rows = await upsertSkills(userId, skills, tx);
        await tx.projectSkill.deleteMany({ where: { projectId: id } });
        await tx.projectSkill.createMany({ data: rows.map((s) => ({ projectId: id, skillId: s.id })), skipDuplicates: true });
      }
    });
    return ok(await getProjectById(userId, id));
  } catch (error) {
    return handleRouteError(error, "PATCH /api/projects/:id");
  }
}

export async function DELETE(_request: Request, { params }: Ctx) {
  const user = await requireApiUser();
  if ("response" in user) return user.response;
  const { userId } = user;
  try {
    const { id } = await params;
    await db.project.delete({ where: { id, userId } });
    return noContent();
  } catch (error) {
    return handleRouteError(error, "DELETE /api/projects/:id");
  }
}
