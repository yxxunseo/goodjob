import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { handleRouteError, ok, parseBody } from "@/lib/http";
import { postingFields } from "@/lib/posting-parser";
import { manualPostingSchema } from "@/lib/validation";
import { requireApiUser } from "@/lib/session";

export async function POST(request: Request) {
  const user = await requireApiUser();
  if ("response" in user) return user.response;
  const { userId } = user;
  const body = await parseBody(request, manualPostingSchema);
  if ("response" in body) return body.response;
  try {
    const created = await db.jobPosting.create({
      data: {
        userId,
        source: "manual",
        externalId: randomUUID(),
        companyName: body.data.companyName,
        title: body.data.title,
        sourceUrl: body.data.sourceUrl ?? "",
        ...postingFields(body.data.sourceText),
        fetchedAt: new Date(),
      },
      select: { id: true },
    });
    return ok(created, 201);
  } catch (error) {
    return handleRouteError(error, "POST /api/jobs/manual");
  }
}
