"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useToast } from "@/components/toast";
import { btnSecondary } from "@/components/ui";
import { api, errorMessage } from "@/lib/client-api";

export function JobDeleteButton({ id, linkedApplications }: { id: string; linkedApplications: number }) {
  const router = useRouter();
  const push = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onConfirm() {
    setBusy(true);
    try {
      await api(`/api/jobs/${id}`, { method: "DELETE" });
      push("공고를 삭제했습니다.");
      router.push("/jobs");
      router.refresh();
    } catch (error) {
      push(errorMessage(error), "error");
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`${btnSecondary} text-rose-700`}>
        삭제
      </button>
      <ConfirmDialog
        open={open}
        title="이 공고를 삭제할까요?"
        description={
          linkedApplications > 0
            ? `이 공고로 만든 지원 기록 ${linkedApplications}건은 그대로 남고, 공고 연결만 해제됩니다.`
            : "삭제한 공고는 되돌릴 수 없습니다."
        }
        busy={busy}
        onConfirm={onConfirm}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
