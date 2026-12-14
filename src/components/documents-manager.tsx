"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Badge, EmptyState, FieldError, btnGhost, btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from "@/components/ui";
import { useToast } from "@/components/toast";
import { ApiError, api, errorMessage } from "@/lib/client-api";
import { openDialog } from "@/lib/motion";
import { useUnsavedChangesWarning } from "@/lib/unsaved-changes";

export type QuestionItem = {
  id: string;
  title: string | null;
  questionText: string;
  maxChars: number | null;
  applicationId: string | null;
  answer: { content: string } | null;
  application: { id: string; companyName: string; positionTitle: string } | null;
};

export type ApplicationOption = { id: string; companyName: string; positionTitle: string };

type Props = {
  questions: QuestionItem[];
  applications: ApplicationOption[];
};

type FormValues = {
  title: string;
  questionText: string;
  maxChars: string;
  applicationId: string;
  answer: string;
};

function valuesOf(question: QuestionItem | null): FormValues {
  return {
    title: question?.title ?? "",
    questionText: question?.questionText ?? "",
    maxChars: question?.maxChars?.toString() ?? "",
    applicationId: question?.applicationId ?? "",
    answer: question?.answer?.content ?? "",
  };
}

const countChars = (value: string) => [...value].length;

export function DocumentsManager({ questions, applications }: Props) {
  const router = useRouter();
  const push = useToast();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<QuestionItem | "new" | null>(null);
  const [deleting, setDeleting] = useState<QuestionItem | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return questions;
    return questions.filter((item) =>
      [
        item.title ?? "",
        item.questionText,
        item.answer?.content ?? "",
        item.application?.companyName ?? "",
        item.application?.positionTitle ?? "",
      ].some((value) => value.toLowerCase().includes(q)),
    );
  }, [questions, query]);

  async function confirmDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api(`/api/questions/${deleting.id}`, { method: "DELETE" });
      push("문항을 삭제했습니다.");
      setDeleting(null);
      router.refresh();
    } catch (error) {
      push(errorMessage(error), "error");
    } finally {
      setDeleteBusy(false);
    }
  }

  function onFormDone(saved: boolean) {
    setEditing(null);
    if (saved) router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          aria-label="문항 검색"
          placeholder="문항, 답변, 기업명 검색"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={`${inputCls} sm:max-w-xs`}
        />
        <button type="button" onClick={() => setEditing("new")} className={btnPrimary}>
          문항 추가
        </button>
      </div>

      {questions.length === 0 ? (
        <EmptyState
          title="등록된 문항이 없습니다."
          description="자기소개서 문항을 추가하고 답변을 작성해보세요. 지원 기록과 연결할 수도 있습니다."
          action={
            <button type="button" onClick={() => setEditing("new")} className={btnPrimary}>
              첫 문항 추가
            </button>
          }
        />
      ) : filtered.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">검색 결과가 없습니다.</p>
      ) : (
        <ul className="space-y-3">
          {filtered.map((item) => {
            const length = countChars(item.answer?.content ?? "");
            const over = item.maxChars !== null && length > item.maxChars;
            return (
              <li key={item.id} className={`${cardCls} p-4`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">{item.title || "제목 없는 문항"}</p>
                    {item.application ? (
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {item.application.companyName} · {item.application.positionTitle}
                      </p>
                    ) : (
                      <p className="mt-0.5 text-xs text-slate-400">연결된 지원 기록 없음</p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button type="button" onClick={() => setEditing(item)} className={btnSecondary}>
                      편집
                    </button>
                    <button type="button" onClick={() => setDeleting(item)} className={`${btnGhost} text-rose-600 hover:bg-rose-50`}>
                      삭제
                    </button>
                  </div>
                </div>
                <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{item.questionText}</p>
                <div className="mt-3 rounded-lg bg-slate-50 p-3">
                  <p className={`line-clamp-3 whitespace-pre-line text-sm ${item.answer ? "text-slate-700" : "text-slate-400"}`}>
                    {item.answer?.content || "아직 작성한 답변이 없습니다."}
                  </p>
                </div>
                <div className="mt-2 flex items-center gap-2 text-xs">
                  <span className={over ? "font-semibold text-rose-600" : "text-slate-500"}>
                    {length}자{item.maxChars ? ` / ${item.maxChars}자` : ""}
                  </span>
                  {over ? <Badge className="bg-rose-100 text-rose-800">글자 수 초과</Badge> : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing !== null ? (
        <QuestionForm
          key={editing === "new" ? "new" : editing.id}
          initial={editing === "new" ? null : editing}
          applications={applications}
          onDone={onFormDone}
        />
      ) : null}

      <ConfirmDialog
        open={deleting !== null}
        title="문항을 삭제할까요?"
        description="문항과 저장된 답변이 함께 삭제되며 되돌릴 수 없습니다."
        confirmLabel="삭제"
        busy={deleteBusy}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

function QuestionForm({
  initial,
  applications,
  onDone,
}: {
  initial: QuestionItem | null;
  applications: ApplicationOption[];
  onDone: (saved: boolean) => void;
}) {
  const push = useToast();
  const ref = useRef<HTMLDialogElement>(null);
  const initialValues = useMemo(() => valuesOf(initial), [initial]);
  const [form, setForm] = useState<FormValues>(initialValues);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [discardOpen, setDiscardOpen] = useState(false);

  useEffect(() => {
    if (ref.current) openDialog(ref.current);
  }, []);

  const dirty = JSON.stringify(form) !== JSON.stringify(initialValues);
  useUnsavedChangesWarning(dirty);
  const maxChars = form.maxChars.trim() === "" ? null : Number(form.maxChars);
  const maxCharsValid = maxChars === null || (Number.isInteger(maxChars) && maxChars >= 1 && maxChars <= 10000);
  const answerLength = countChars(form.answer);
  const overLimit = maxChars !== null && maxCharsValid && answerLength > maxChars;
  const canSave = !busy && form.questionText.trim().length > 0 && maxCharsValid && !overLimit;

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function requestClose() {
    if (busy) return;
    if (dirty) setDiscardOpen(true);
    else onDone(false);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canSave) return;
    setBusy(true);
    setError(null);
    setFieldErrors({});
    const body = {
      title: form.title,
      questionText: form.questionText,
      maxChars,
      applicationId: form.applicationId || null,
    };
    try {
      if (initial) {
        await api(`/api/questions/${initial.id}`, { method: "PATCH", body: { ...body, answer: form.answer } });
      } else {
        const created = await api<{ id: string }>("/api/questions", { method: "POST", body });
        if (form.answer.trim()) {
          await api(`/api/questions/${created.id}`, { method: "PATCH", body: { answer: form.answer } });
        }
      }
      push("문항을 저장했습니다.");
      onDone(true);
    } catch (err) {
      setError(errorMessage(err));
      if (err instanceof ApiError && err.fields) setFieldErrors(err.fields);
    } finally {
      setBusy(false);
    }
  }

  const questionError = fieldErrors.questionText;
  const answerError = fieldErrors.answer;

  return (
    <>
      <dialog
        ref={ref}
        onCancel={(e) => {
          e.preventDefault();
          requestClose();
        }}
        aria-labelledby="question-form-title"
        className="max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-xl bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-900/40"
      >
        <form onSubmit={submit} className="flex flex-col gap-4 p-5">
          <h2 id="question-form-title" className="text-lg font-semibold">
            {initial ? "문항 편집" : "문항 추가"}
          </h2>

          {error ? (
            <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">
              {error}
            </p>
          ) : null}

          <div>
            <label htmlFor="q-title" className={labelCls}>
              제목 (선택)
            </label>
            <input
              id="q-title"
              value={form.title}
              maxLength={100}
              onChange={(e) => update("title", e.target.value)}
              placeholder="예: 지원 동기"
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="q-text" className={labelCls}>
              문항 내용 <span className="text-rose-600">*</span>
            </label>
            <textarea
              id="q-text"
              required
              rows={3}
              maxLength={2000}
              value={form.questionText}
              onChange={(e) => update("questionText", e.target.value)}
              aria-invalid={Boolean(questionError)}
              className={inputCls}
            />
            <FieldError messages={questionError} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="q-max" className={labelCls}>
                최대 글자 수 (선택)
              </label>
              <input
                id="q-max"
                type="number"
                inputMode="numeric"
                min={1}
                max={10000}
                value={form.maxChars}
                onChange={(e) => update("maxChars", e.target.value)}
                aria-invalid={!maxCharsValid}
                className={inputCls}
              />
              {!maxCharsValid ? <FieldError messages={["1~10000 사이의 정수를 입력해주세요."]} /> : null}
            </div>
            <div>
              <label htmlFor="q-app" className={labelCls}>
                연결할 지원 기록
              </label>
              <select id="q-app" value={form.applicationId} onChange={(e) => update("applicationId", e.target.value)} className={inputCls}>
                <option value="">연결 없음</option>
                {applications.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.companyName} · {a.positionTitle}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-baseline justify-between">
              <label htmlFor="q-answer" className="text-sm font-medium text-slate-700">
                답변
              </label>
              <span className={`text-xs ${overLimit ? "font-semibold text-rose-600" : "text-slate-500"}`}>
                {answerLength}자{maxChars !== null && maxCharsValid ? ` / ${maxChars}자` : ""}
              </span>
            </div>
            <textarea
              id="q-answer"
              rows={8}
              maxLength={10000}
              value={form.answer}
              onChange={(e) => update("answer", e.target.value)}
              aria-invalid={overLimit || Boolean(answerError)}
              className={inputCls}
            />
            {overLimit ? (
              <FieldError messages={[`최대 ${maxChars}자를 초과했습니다. ${answerLength - (maxChars ?? 0)}자를 줄여주세요.`]} />
            ) : (
              <FieldError messages={answerError} />
            )}
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={requestClose} disabled={busy} className={btnSecondary}>
              취소
            </button>
            <button type="submit" disabled={!canSave} className={btnPrimary}>
              {busy ? "저장 중..." : "저장"}
            </button>
          </div>
        </form>
      </dialog>

      <ConfirmDialog
        open={discardOpen}
        title="저장하지 않고 닫을까요?"
        description="입력한 내용이 저장되지 않고 사라집니다."
        confirmLabel="닫기"
        onConfirm={() => {
          setDiscardOpen(false);
          onDone(false);
        }}
        onClose={() => setDiscardOpen(false)}
      />
    </>
  );
}
