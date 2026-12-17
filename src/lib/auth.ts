import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/lib/db";

// 소셜 로그인은 키를 넣은 것만 켠다. 로컬에서는 이메일 로그인만으로 개발할 수 있다.
const socialProviders = {
  ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? { google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET } }
    : {}),
  ...(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET
    ? { github: { clientId: process.env.GITHUB_CLIENT_ID, clientSecret: process.env.GITHUB_CLIENT_SECRET } }
    : {}),
};

export type SocialProvider = keyof typeof socialProviders;
export const enabledSocialProviders = Object.keys(socialProviders) as SocialProvider[];

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  // 개발 중에는 localhost와 127.0.0.1 어느 주소로 접속해도 로그인되게 한다.
  trustedOrigins: process.env.NODE_ENV === "development" ? ["http://localhost:3000", "http://127.0.0.1:3000"] : [],
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  socialProviders,
  telemetry: { enabled: false },
  plugins: [nextCookies()],
});
