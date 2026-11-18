"use client";

import { ErrorPanel, PageHeader } from "@/components/ui";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <>
      <PageHeader title="문제가 발생했습니다" />
      <ErrorPanel message="화면을 불러오지 못했습니다. 잠시 후 다시 시도해주세요." onRetry={reset} />
    </>
  );
}
