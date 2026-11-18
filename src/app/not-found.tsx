import Link from "next/link";
import { btnPrimary } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="text-sm font-semibold text-indigo-700">404</p>
      <h1 className="text-2xl font-bold text-slate-900">페이지를 찾을 수 없습니다.</h1>
      <p className="text-sm text-slate-600">주소가 잘못되었거나 이동된 페이지입니다.</p>
      <Link href="/" className={btnPrimary}>
        대시보드로 이동
      </Link>
    </div>
  );
}
