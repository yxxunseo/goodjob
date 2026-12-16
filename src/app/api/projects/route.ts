import { db } from "@/lib/db";
import { handleRouteError, ok, parseBody } from "@/lib/http";
import { getProjectById, listProjects } from "@/lib/queries";
import { upsertSkills } from "@/lib/tags";
import { projectSchema } from "@/lib/validation";
import { requireApiUser } from "@/lib/session";

export async function GET(request: Request) {
  const user = await requireApiUser();
  if ("response" in user) return user.response;
  const { userId } = user;
  try {
    const q = new URL(request.url).searchParams.get("q") ?? undefined;
    return ok(await listProjects(userId, q));
  } catch (error) {
    return handleRouteError(error, "GET /api/projects");
  }
}

export async function POST(request: Request) {
  const user = await requireApiUser();
  if ("response" in user) return user.response;
  const { userId } = user;
  const body = await parseBody(request, projectSchema);
  if ("response" in body) return body.response;
  try {
    const { skills, ...fields } = body.data;
    const created = await db.$transaction(async (tx) => {
      const rows = await upsertSkills(userId, skills, tx);
      return tx.project.create({
        data: { ...fields, userId, skills: { create: rows.map((s) => ({ skillId: s.id })) } },
        select: { id: true },
      });
    });
    return ok(await getProjectById(userId, created.id), 201);
  } catch (error) {
    return handleRouteError(error, "POST /api/projects");
  }
}
