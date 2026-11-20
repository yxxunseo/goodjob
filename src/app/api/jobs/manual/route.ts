import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { handleRouteError, ok, parseBody } from "@/lib/http";
import { parsePosting } from "@/lib/posting-parser";
import { manualPostingSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const body = await parseBody(request, manualPostingSchema);
  if ("response" in body) return body.response;
  try {
    const parsed = parsePosting(body.data.sourceText);
    const created = await db.jobPosting.create({
      data: {
        source: "manual",
        externalId: randomUUID(),
        companyName: body.data.companyName,
        title: body.data.title,
        sourceUrl: body.data.sourceUrl ?? "",
        description: body.data.sourceText,
        category: parsed.category,
        employmentType: parsed.employmentType,
        requirements: parsed.requirements.join("\n") || null,
        preferred: parsed.preferred.join("\n") || null,
        requiredDocs: parsed.requiredDocs.join("\n") || null,
        cautions: parsed.cautions.join("\n") || null,
        deadlineAt: parsed.deadlineAt,
        fetchedAt: new Date(),
      },
      select: { id: true },
    });
    return ok(created, 201);
  } catch (error) {
    return handleRouteError(error, "POST /api/jobs/manual");
  }
}
