"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useToast } from "@/components/toast";
import { EmptyState, btnGhost, btnPrimary, cardCls, inputCls, labelCls } from "@/components/ui";
import { api, errorMessage } from "@/lib/client-api";
import { FILE_CATEGORY_LABEL, formatBytes } from "@/lib/status";

export type FileView = {
  id: string;
  originalName: string;
  sizeBytes: number;
  category: string;
  uploadedAtLabel: string;
};

const ALLOWED_EXTENSIONS = ["pdf", "docx", "hwp", "hwpx"];

export function FilesPanel({
  applicationId,
  files,
  maxUploadMb,
}: {
  applicationId: string;
  files: FileView[];
  maxUploadMb: number;
}) {
  const router = useRouter();
  const push = useToast();
  const categoryId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState("RESUME");
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<FileView | null>(null);

  async function onUpload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLocalError(null);
    const file = inputRef.current?.files?.[0];
    if (!file) {
      setLocalError("업로드할 파일을 선택해주세요.");
      return;
    }
    const ext = file.name.includes(".") ? file.name.split(".").pop()?.toLowerCase() ?? "" : "";
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setLocalError("PDF, DOCX, HWP, HWPX 파일만 업로드할 수 있습니다.");
      return;
    }
    if (file.size > maxUploadMb * 1024 * 1024) {
      setLocalError(`파일은 ${maxUploadMb}MB 이하만 업로드할 수 있습니다.`);
      return;
    }

    const form = new FormData();
    form.append("file", file);
    form.append("category", category);
    setBusy(true);
    try {
      await api(`/api/applications/${applicationId}/files`, { method: "POST", body: form });
      if (inputRef.current) inputRef.current.value = "";
      push("파일을 업로드했습니다.");
      router.refresh();
    } catch (error) {
      const message = errorMessage(error);
      setLocalError(message);
      push(message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function onDelete() {
    if (!pendingDelete) return;
    setBusy(true);
    try {
      await api(`/api/files/${pendingDelete.id}`, { method: "DELETE" });
      push("파일을 삭제했습니다.");
      setPendingDelete(null);
      router.refresh();
    } catch (error) {
      push(errorMessage(error), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {files.length === 0 ? (
        <EmptyState title="첨부된 파일이 없습니다." description="이력서, 자기소개서, 포트폴리오 파일을 올려두면 다운로드할 수 있습니다." />
      ) : (
        <ul className={`${cardCls} divide-y divide-slate-100`}>
          {files.map((file) => (
            <li key={file.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900" title={file.originalName}>
                  {file.originalName}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {FILE_CATEGORY_LABEL[file.category] ?? file.category} · {formatBytes(file.sizeBytes)} · {file.uploadedAtLabel}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <a
                  href={`/api/files/${file.id}/download`}
                  className={`${btnGhost} text-indigo-700`}
                  aria-label={`${file.originalName} 다운로드`}
                >
                  다운로드
                </a>
                <button
                  type="button"
                  onClick={() => setPendingDelete(file)}
                  aria-label={`${file.originalName} 삭제`}
                  className={`${btnGhost} text-rose-600 hover:bg-rose-50`}
                >
                  삭제
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={onUpload} className={`${cardCls} space-y-4 p-4 sm:p-5`}>
        <p className="text-sm font-semibold text-slate-800">파일 업로드</p>
        <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
          <div>
            <label htmlFor={`${categoryId}-file`} className={labelCls}>
              파일 선택 (PDF, DOCX, HWP, HWPX · 최대 {maxUploadMb}MB)
            </label>
            <input
              id={`${categoryId}-file`}
              ref={inputRef}
              type="file"
              accept=".pdf,.docx,.hwp,.hwpx"
              className="block w-full text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-800 hover:file:bg-slate-200"
            />
          </div>
          <div>
            <label htmlFor={categoryId} className={labelCls}>
              분류
            </label>
            <select id={categoryId} value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls}>
              {Object.entries(FILE_CATEGORY_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
        {localError ? (
          <p role="alert" className="text-sm text-rose-600">
            {localError}
          </p>
        ) : null}
        <div className="flex justify-end">
          <button type="submit" disabled={busy} className={btnPrimary}>
            {busy ? "업로드 중..." : "업로드"}
          </button>
        </div>
      </form>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="파일을 삭제할까요?"
        description={pendingDelete ? `"${pendingDelete.originalName}" 파일이 저장소에서 삭제되며 복구할 수 없습니다.` : undefined}
        busy={busy}
        onConfirm={onDelete}
        onClose={() => setPendingDelete(null)}
      />
    </div>
  );
}
