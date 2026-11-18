import { db } from "@/lib/db";
import { handleRouteError, ok, parseBody } from "@/lib/http";
import { getProfile } from "@/lib/queries";
import { profileUpdateSchema } from "@/lib/validation";
import { upsertSkills } from "@/lib/tags";

export async function GET() {
  try {
    return ok(await getProfile());
  } catch (error) {
    return handleRouteError(error, "GET /api/profile");
  }
}

export async function PATCH(request: Request) {
  const body = await parseBody(request, profileUpdateSchema);
  if ("response" in body) return body.response;
  try {
    const { desiredRoles, skills, displayName, introduction } = body.data;
    const uniqueRoles = [...new Set(desiredRoles)];
    await db.$transaction(async (tx) => {
      const skillRows = await upsertSkills(skills, tx);
      await tx.profile.upsert({
        where: { id: "singleton" },
        create: { id: "singleton", displayName, introduction, desiredRoles: uniqueRoles },
        update: { displayName, introduction, desiredRoles: uniqueRoles },
      });
      await tx.profileSkill.deleteMany({ where: { profileId: "singleton" } });
      if (skillRows.length) {
        await tx.profileSkill.createMany({
          data: skillRows.map((s) => ({ profileId: "singleton", skillId: s.id })),
          skipDuplicates: true,
        });
      }
    });
    return ok(await getProfile());
  } catch (error) {
    return handleRouteError(error, "PATCH /api/profile");
  }
}
