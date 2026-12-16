import { z } from "zod";
import { handleRouteError, ok, parseBody } from "@/lib/http";
import { listSkills } from "@/lib/queries";
import { upsertSkills } from "@/lib/tags";
import { requireApiUser } from "@/lib/session";

export async function GET() {
  const user = await requireApiUser();
  if ("response" in user) return user.response;
  const { userId } = user;
  try {
    return ok(await listSkills(userId));
  } catch (error) {
    return handleRouteError(error, "GET /api/skills");
  }
}

const createSkill = z.object({
  name: z.string().trim().min(1, "태그 이름은 필수입니다.").max(30, "태그는 30자 이하입니다."),
});

export async function POST(request: Request) {
  const user = await requireApiUser();
  if ("response" in user) return user.response;
  const { userId } = user;
  const body = await parseBody(request, createSkill);
  if ("response" in body) return body.response;
  try {
    const [skill] = await upsertSkills(userId, [body.data.name]);
    return ok(skill, 201);
  } catch (error) {
    return handleRouteError(error, "POST /api/skills");
  }
}
