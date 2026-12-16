import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { fail } from "@/lib/http";

// 레이아웃과 페이지가 같은 요청에서 여러 번 불러도 세션 조회는 한 번만 한다.
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

// 화면(서버 컴포넌트)에서 사용. 로그인하지 않았으면 로그인 화면으로 보낸다.
export async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session.user;
}

// API에서 사용. parseBody와 같은 형태로 돌려준다.
export async function requireApiUser(): Promise<{ userId: string } | { response: NextResponse }> {
  const session = await getSession();
  if (!session) return { response: fail(401, "로그인이 필요합니다.") };
  return { userId: session.user.id };
}
