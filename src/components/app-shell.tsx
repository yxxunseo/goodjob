"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { BriefcaseBusiness, ClipboardList, FileText, FolderKanban, LayoutDashboard, LogOut, Menu, UserRound, X, type LucideIcon } from "lucide-react";
import { useToast } from "@/components/toast";
import { authClient } from "@/lib/auth-client";

const NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/", label: "대시보드", icon: LayoutDashboard },
  { href: "/jobs", label: "채용공고", icon: BriefcaseBusiness },
  { href: "/applications", label: "지원 관리", icon: ClipboardList },
  { href: "/documents", label: "지원서 보관함", icon: FileText },
  { href: "/portfolio", label: "포트폴리오", icon: FolderKanban },
  { href: "/profile", label: "내 프로필", icon: UserRound },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children, user }: { children: ReactNode; user: { name: string; email: string } }) {
  const pathname = usePathname();
  const router = useRouter();
  const push = useToast();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    const { error } = await authClient.signOut();
    if (error) {
      push("로그아웃하지 못했습니다. 다시 시도해주세요.", "error");
      setSigningOut(false);
      return;
    }
    router.replace("/login");
    router.refresh();
  }

  const account = (
    <div className="mt-auto border-t border-slate-200 px-3 pt-4">
      <p className="truncate text-sm font-medium text-slate-900">{user.name}</p>
      <p className="truncate text-xs text-slate-500">{user.email}</p>
      <button
        type="button"
        onClick={signOut}
        disabled={signingOut}
        className="mt-3 inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-50"
      >
        <LogOut className="h-4 w-4" aria-hidden />
        {signingOut ? "로그아웃 중..." : "로그아웃"}
      </button>
    </div>
  );

  const nav = (
    <nav aria-label="주요 메뉴" className="flex flex-col gap-1">
      {NAV.map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-indigo-600 ${
              active ? "bg-indigo-50 text-indigo-700" : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen md:flex">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
        <span className="font-bold text-slate-900">취업 준비 관리</span>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "메뉴 닫기" : "메뉴 열기"}
          onClick={() => setOpen((v) => !v)}
          className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600"
        >
          {open ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
        </button>
      </header>

      {open ? (
        <div className="fixed inset-0 z-40 bg-slate-900/40 md:hidden" onClick={() => setOpen(false)} aria-hidden />
      ) : null}
      <aside
        id="mobile-nav"
        className={`fixed inset-y-0 left-0 z-50 flex w-64 transform flex-col bg-white p-4 shadow-xl transition-transform md:hidden ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-hidden={!open}
        inert={!open}
      >
        <p className="mb-4 px-3 text-base font-bold">취업 준비 관리</p>
        {nav}
        {account}
      </aside>

      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-slate-200 bg-white p-4 md:flex">
        <p className="mb-6 px-3 text-base font-bold text-slate-900">취업 준비 관리</p>
        {nav}
        {account}
      </aside>

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
