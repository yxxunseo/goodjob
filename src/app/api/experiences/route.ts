import { db } from "@/lib/db";
import { handleRouteError, ok, parseBody } from "@/lib/http";
import { getExperienceById, listExperiences } from "@/lib/queries";
import { upsertSkills } from "@/lib/tags";
import { experienceSchema } from "@/lib/validation";

export async function GET(request: Request) {
  try {
    const q = new URL(request.url).searchParams.get("q") ?? undefined;
    return ok(await listExperiences(q));
  } catch (error) {
    return handleRouteError(error, "GET /api/experiences");
  }
}

export async function POST(request: Request) {
  const body = await parseBody(request, experienceSchema);
  if ("response" in body) return body.response;
  try {
    const { skills, ...fields } = body.data;
    const created = await db.$transaction(async (tx) => {
      const rows = await upsertSkills(skills, tx);
      return tx.experience.create({
        data: { ...fields, skills: { create: rows.map((s) => ({ skillId: s.id })) } },
        select: { id: true },
      });
    });
    return ok(await getExperienceById(created.id), 201);
  } catch (error) {
    return handleRouteError(error, "POST /api/experiences");
  }
}
