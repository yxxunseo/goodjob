"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useToast } from "@/components/toast";
import { FieldError, btnDanger, btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from "@/components/ui";
import { ApiError, api, errorMessage } from "@/lib/client-api";
import { STATUS_LABEL, STATUS_ORDER } from "@/lib/status";

export type ApplicationDefaults = {
  companyName: string;
  positionTitle: string;
  status: string;
  jobPostingId: string;
  appliedAt: string;
  deadlineAt: string;
  interviewAt: string;
  interviewLocation: string;
  memo: string;
  resultNote: string;
};

type Props = { id?: string; defaults: ApplicationDefaults };

export function ApplicationForm({ id, defaults }: Props) {
  const router = useRouter();
  const push = useToast();
  const [values, setValues] = useState(defaults);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);

  function set<K extends keyof ApplicationDefaults>(key: K, value: ApplicationDefaults[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    const body = {
      companyName: values.companyName,
      positionTitle: values.positionTitle,
      status: values.status,
      jobPostingId: values.jobPostingId || null,
      appliedAt: values.appliedAt || null,
      deadlineAt: values.deadlineAt || null,
      interviewAt: values.interviewAt || null,
      interviewLocation: values.interviewLocation,
      memo: values.memo,
      resultNote: values.resultNote,
    };
    try {
      if (id) {
        await api(`/api/applications/${id}`, { method: "PATCH", body });
        push("저장했습니다.");
        router.refresh();
      } else {
        const created = await api<{ id: string }>("/api/applications", { method: "POST", body });
        push("지원 기록을 추가했습니다.");
        router.push(`/applications/${created.id}`);
      }
    } catch (error) {
      if (error instanceof ApiError && error.fields) setErrors(error.fields);
      push(errorMessage(error), "error");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className={`${cardCls} space-y-5 p-5 sm:p-6`}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="companyName" label="기업명 *" error={errors.companyName}>
          <input
            id="companyName"
            required
            maxLength={100}
            value={values.companyName}
            onChange={(e) => set("companyName", e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field id="positionTitle" label="직무명 *" error={errors.positionTitle}>
          <input
            id="positionTitle"
            required
            maxLength={100}
            value={values.positionTitle}
            onChange={(e) => set("positionTitle", e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field id="status" label="진행 상태" error={errors.status}>
          <select id="status" value={values.status} onChange={(e) => set("status", e.target.value)} className={inputCls}>
            {STATUS_ORDER.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </Field>
        <Field id="interviewAt" label="면접 일시 (한국 시간)" error={errors.interviewAt}>
          <input
            id="interviewAt"
            type="datetime-local"
            value={values.interviewAt}
            onChange={(e) => set("interviewAt", e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field id="appliedAt" label="지원일" error={errors.appliedAt}>
          <input id="appliedAt" type="date" value={values.appliedAt} onChange={(e) => set("appliedAt", e.target.value)} className={inputCls} />
        </Field>
        <Field id="deadlineAt" label="마감일" error={errors.deadlineAt}>
          <input id="deadlineAt" type="date" value={values.deadlineAt} onChange={(e) => set("deadlineAt", e.target.value)} className={inputCls} />
        </Field>
        <Field id="interviewLocation" label="면접 장소 / 형식" className="sm:col-span-2" error={errors.interviewLocation}>
          <input
            id="interviewLocation"
            maxLength={300}
            value={values.interviewLocation}
            onChange={(e) => set("interviewLocation", e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field id="memo" label="메모" className="sm:col-span-2" error={errors.memo}>
          <textarea
            id="memo"
            rows={4}
            maxLength={5000}
            value={values.memo}
            onChange={(e) => set("memo", e.target.value)}
            className={`${inputCls} resize-y`}
          />
        </Field>
        <Field id="resultNote" label="결과 메모" className="sm:col-span-2" error={errors.resultNote}>
          <textarea
            id="resultNote"
            rows={3}
            maxLength={5000}
            value={values.resultNote}
            onChange={(e) => set("resultNote", e.target.value)}
            className={`${inputCls} resize-y`}
          />
        </Field>
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <Link href="/applications" className={btnSecondary}>
          목록으로
        </Link>
        <button type="submit" disabled={busy} className={btnPrimary}>
          {busy ? "저장 중..." : id ? "저장" : "지원 기록 추가"}
        </button>
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  error,
  className = "",
  children,
}: {
  id: string;
  label: string;
  error?: string[];
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className={labelCls}>
        {label}
      </label>
      {children}
      <FieldError messages={error} />
    </div>
  );
}

export function DeleteApplicationButton({
  id,
  fileCount,
  questionCount,
}: {
  id: string;
  fileCount: number;
  questionCount: number;
}) {
  const router = useRouter();
  const push = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onConfirm() {
    setBusy(true);
    try {
      await api(`/api/applications/${id}`, { method: "DELETE" });
      push("지원 기록을 삭제했습니다.");
      router.push("/applications");
      router.refresh();
    } catch (error) {
      push(errorMessage(error), "error");
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={btnDanger}>
        지원 기록 삭제
      </button>
      <ConfirmDialog
        open={open}
        title="지원 기록을 삭제할까요?"
        description={
          <>
            <p>연결된 파일 {fileCount}개가 저장소에서 함께 삭제되며 복구할 수 없습니다.</p>
            <p className="mt-2">연결된 문항 {questionCount}개는 남지만 이 지원 기록과의 연결만 해제됩니다.</p>
          </>
        }
        confirmLabel="삭제"
        busy={busy}
        onConfirm={onConfirm}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
