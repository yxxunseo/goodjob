import { db } from "@/lib/db";
import { fail, handleRouteError, noContent, ok, parseBody } from "@/lib/http";
import { getExperienceById } from "@/lib/queries";
import { upsertSkills } from "@/lib/tags";
import { experienceSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const row = await getExperienceById(id);
    if (!row) return fail(404, "경험 기록을 찾을 수 없습니다.");
    return ok(row);
  } catch (error) {
    return handleRouteError(error, "GET /api/experiences/:id");
  }
}

export async function PATCH(request: Request, { params }: Ctx) {
  const { id } = await params;
  const body = await parseBody(request, experienceSchema.partial());
  if ("response" in body) return body.response;
  try {
    const { skills, ...fields } = body.data;
    await db.$transaction(async (tx) => {
      await tx.experience.update({ where: { id }, data: fields, select: { id: true } });
      if (skills) {
        const rows = await upsertSkills(skills, tx);
        await tx.experienceSkill.deleteMany({ where: { experienceId: id } });
        await tx.experienceSkill.createMany({
          data: rows.map((s) => ({ experienceId: id, skillId: s.id })),
          skipDuplicates: true,
        });
      }
    });
    return ok(await getExperienceById(id));
  } catch (error) {
    return handleRouteError(error, "PATCH /api/experiences/:id");
  }
}

export async function DELETE(_request: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    await db.experience.delete({ where: { id } });
    return noContent();
  } catch (error) {
    return handleRouteError(error, "DELETE /api/experiences/:id");
  }
}
