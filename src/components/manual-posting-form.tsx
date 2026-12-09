"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { FieldError, btnPrimary, cardCls, inputCls, labelCls } from "@/components/ui";
import { useToast } from "@/components/toast";
import { ApiError, api, errorMessage } from "@/lib/client-api";

type Initial = { id: string; companyName: string; title: string; sourceUrl: string; sourceText: string };

export function ManualPostingForm({ initial }: { initial?: Initial }) {
  const router = useRouter();
  const push = useToast();
  const [companyName, setCompanyName] = useState(initial?.companyName ?? "");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [sourceUrl, setSourceUrl] = useState(initial?.sourceUrl ?? "");
  const [sourceText, setSourceText] = useState(initial?.sourceText ?? "");
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const saved = await api<{ id: string }>(initial ? `/api/jobs/${initial.id}` : "/api/jobs/manual", {
        method: initial ? "PATCH" : "POST",
        body: { companyName, title, sourceUrl, sourceText },
      });
      push(initial ? "공고를 다시 정리해 저장했습니다." : "공고를 정리해 저장했습니다.");
      router.push(`/jobs/${saved.id}`);
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError && error.fields) setErrors(error.fields);
      push(errorMessage(error), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className={`${cardCls} space-y-5 p-5 sm:p-6`}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="companyName" className={labelCls}>기업명 *</label>
          <input id="companyName" className={inputCls} value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
          <FieldError messages={errors.companyName} />
        </div>
        <div>
          <label htmlFor="title" className={labelCls}>모집 분야 *</label>
          <input id="title" className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="예: 백엔드 개발자" />
          <FieldError messages={errors.title} />
        </div>
      </div>

      <div>
        <label htmlFor="sourceUrl" className={labelCls}>공고 원문 주소 (선택)</label>
        <input id="sourceUrl" className={inputCls} value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://" />
        <FieldError messages={errors.sourceUrl} />
      </div>

      <div>
        <label htmlFor="sourceText" className={labelCls}>공고 내용 *</label>
        <textarea
          id="sourceText"
          rows={14}
          className={`${inputCls} font-mono text-[13px] leading-relaxed`}
          value={sourceText}
          onChange={(e) => setSourceText(e.target.value)}
          placeholder="공고 본문을 전체 선택해서 붙여넣으세요. 지원 자격, 우대 사항, 제출 서류, 접수 기간, 유의 사항 제목이 있으면 더 정확하게 나눠집니다."
        />
        <p className="mt-1 text-xs text-slate-500">{sourceText.length.toLocaleString()} / 20,000자</p>
        <FieldError messages={errors.sourceText} />
      </div>

      <div className="flex justify-end">
        <button type="submit" disabled={busy} className={btnPrimary}>
          {busy ? "정리하는 중..." : "정리해서 저장"}
        </button>
      </div>
    </form>
  );
}
