"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from "@/components/ui";
import { authClient } from "@/lib/auth-client";
import type { SocialProvider } from "@/lib/auth";

const PROVIDER_LABEL: Record<SocialProvider, string> = { google: "Google", github: "GitHub" };

const ERROR_MESSAGE: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "이메일 또는 비밀번호가 맞지 않습니다.",
  USER_ALREADY_EXISTS: "이미 가입한 이메일입니다. 로그인해주세요.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "이미 가입한 이메일입니다. 로그인해주세요.",
  PASSWORD_TOO_SHORT: "비밀번호는 8자 이상이어야 합니다.",
  PASSWORD_TOO_LONG: "비밀번호가 너무 깁니다.",
  INVALID_EMAIL: "이메일 형식을 확인해주세요.",
};

function toMessage(error: { code?: string; status: number }) {
  if (error.code && ERROR_MESSAGE[error.code]) return ERROR_MESSAGE[error.code];
  if (error.status === 429) return "요청이 너무 많습니다. 잠시 후 다시 시도해주세요.";
  return "처리하지 못했습니다. 잠시 후 다시 시도해주세요.";
}

// 로그인 뒤 돌아갈 주소. 다른 사이트로 보내지 않도록 앱 안 경로만 허용한다.
function safeNext(next?: string) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export function AuthForm({ mode, socialProviders, next }: { mode: "login" | "signup"; socialProviders: SocialProvider[]; next?: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isLogin = mode === "login";
  const target = safeNext(next);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = isLogin
      ? await authClient.signIn.email({ email, password })
      : await authClient.signUp.email({ name, email, password });
    if (error) {
      setError(toMessage(error));
      setBusy(false);
      return;
    }
    router.replace(target);
    router.refresh();
  }

  async function onSocial(provider: SocialProvider) {
    setBusy(true);
    setError(null);
    const { error } = await authClient.signIn.social({ provider, callbackURL: target });
    if (error) {
      setError(toMessage(error));
      setBusy(false);
    }
  }

  return (
    <div className={`${cardCls} p-6`}>
      <h1 className="text-xl font-bold text-slate-900">{isLogin ? "로그인" : "회원가입"}</h1>

      {socialProviders.length ? (
        <>
          <div className="mt-5 space-y-2">
            {socialProviders.map((provider) => (
              <button key={provider} type="button" disabled={busy} onClick={() => onSocial(provider)} className={`${btnSecondary} w-full`}>
                {PROVIDER_LABEL[provider]}로 계속하기
              </button>
            ))}
          </div>
          <p className="my-5 flex items-center gap-3 text-xs text-slate-400 before:h-px before:flex-1 before:bg-slate-200 after:h-px after:flex-1 after:bg-slate-200">
            또는 이메일로
          </p>
        </>
      ) : (
        <div className="mt-5" />
      )}

      <form onSubmit={onSubmit} className="space-y-4">
        {isLogin ? null : (
          <div>
            <label htmlFor="auth-name" className={labelCls}>
              이름
            </label>
            <input id="auth-name" required maxLength={50} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
          </div>
        )}
        <div>
          <label htmlFor="auth-email" className={labelCls}>
            이메일
          </label>
          <input
            id="auth-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label htmlFor="auth-password" className={labelCls}>
            비밀번호
          </label>
          <input
            id="auth-password"
            type="password"
            required
            minLength={8}
            maxLength={128}
            autoComplete={isLogin ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputCls}
          />
          {isLogin ? null : <p className="mt-1 text-xs text-slate-500">8자 이상</p>}
        </div>
        {error ? (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        ) : null}
        <button type="submit" disabled={busy} className={`${btnPrimary} w-full`}>
          {busy ? "처리 중..." : isLogin ? "로그인" : "가입하기"}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-600">
        {isLogin ? "계정이 없나요? " : "이미 계정이 있나요? "}
        <Link href={isLogin ? "/signup" : "/login"} className="font-medium text-indigo-700 hover:underline">
          {isLogin ? "회원가입" : "로그인"}
        </Link>
      </p>
    </div>
  );
}
