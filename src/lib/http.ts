import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function noContent() {
  return new NextResponse(null, { status: 204 });
}

export function fail(status: number, message: string, fields?: Record<string, string[]>) {
  return NextResponse.json({ error: { message, fields } }, { status });
}

export async function parseBody<S extends z.ZodType>(
  request: Request,
  schema: S,
): Promise<{ data: z.output<S> } | { response: NextResponse }> {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return { response: fail(400, "요청 본문이 올바른 JSON이 아닙니다.") };
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return { response: validationFailed(parsed.error) };
  }
  return { data: parsed.data };
}

export function validationFailed(error: z.ZodError) {
  const flat = z.flattenError(error);
  const fields: Record<string, string[]> = {};
  for (const [key, messages] of Object.entries(flat.fieldErrors)) {
    if (Array.isArray(messages) && messages.length) fields[key] = messages.map(String);
  }
  return fail(400, "입력값을 확인해주세요.", fields);
}

export function handleRouteError(error: unknown, context: string) {
  if (error instanceof z.ZodError) return validationFailed(error);
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
    return fail(404, "대상을 찾을 수 없습니다.");
  }
  console.error(`[${context}]`, error);
  return fail(500, "서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.");
}
