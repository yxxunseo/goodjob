import { db } from "@/lib/db";
import { handleRouteError, ok, parseBody } from "@/lib/http";
import { getProfile } from "@/lib/queries";
import { profileUpdateSchema } from "@/lib/validation";
import { upsertSkills } from "@/lib/tags";
import { requireApiUser } from "@/lib/session";

export async function GET() {
  const user = await requireApiUser();
  if ("response" in user) return user.response;
  const { userId } = user;
  try {
    return ok(await getProfile(userId));
  } catch (error) {
    return handleRouteError(error, "GET /api/profile");
  }
}

export async function PATCH(request: Request) {
  const user = await requireApiUser();
  if ("response" in user) return user.response;
  const { userId } = user;
  const body = await parseBody(request, profileUpdateSchema);
  if ("response" in body) return body.response;
  try {
    const { desiredRoles, skills, displayName, introduction } = body.data;
    const uniqueRoles = [...new Set(desiredRoles)];
    await db.$transaction(async (tx) => {
      const skillRows = await upsertSkills(userId, skills, tx);
      const profile = await tx.profile.upsert({
        where: { userId },
        create: { userId, displayName, introduction, desiredRoles: uniqueRoles },
        update: { displayName, introduction, desiredRoles: uniqueRoles },
        select: { id: true },
      });
      await tx.profileSkill.deleteMany({ where: { profileId: profile.id } });
      if (skillRows.length) {
        await tx.profileSkill.createMany({
          data: skillRows.map((s) => ({ profileId: profile.id, skillId: s.id })),
          skipDuplicates: true,
        });
      }
    });
    return ok(await getProfile(userId));
  } catch (error) {
    return handleRouteError(error, "PATCH /api/profile");
  }
}
