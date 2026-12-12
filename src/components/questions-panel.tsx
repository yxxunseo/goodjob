"use client";

import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useToast } from "@/components/toast";
import { EmptyState, FieldError, btnGhost, btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from "@/components/ui";
import { ApiError, api, errorMessage } from "@/lib/client-api";
import { useUnsavedChangesWarning } from "@/lib/unsaved-changes";
import { countChars } from "@/lib/validation";

export type QuestionView = {
  id: string;
  title: string | null;
  questionText: string;
  maxChars: number | null;
  answer: string | null;
};

export function QuestionsPanel({ applicationId, questions }: { applicationId: string; questions: QuestionView[] }) {
  const router = useRouter();
  const push = useToast();
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const [questionText, setQuestionText] = useState("");
  const [maxChars, setMaxChars] = useState("");
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  async function onAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      await api("/api/questions", {
        method: "POST",
        body: {
          applicationId,
          title: title || null,
          questionText,
          maxChars: maxChars ? Number(maxChars) : null,
          orderIndex: questions.length,
        },
      });
      setTitle("");
      setQuestionText("");
      setMaxChars("");
      setAdding(false);
      push("문항을 추가했습니다.");
      router.refresh();
    } catch (error) {
      push(errorMessage(error), "error");
      if (error instanceof ApiError && error.fields) setErrors(error.fields);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {questions.length === 0 && !adding ? (
        <EmptyState title="등록된 문항이 없습니다." description="자기소개서 문항을 추가하고 답변을 작성해보세요." />
      ) : null}

      {questions.map((q, index) => (
        <QuestionItem key={q.id} index={index} question={q} />
      ))}

      {adding ? (
        <form onSubmit={onAdd} className={`${cardCls} space-y-4 p-4 sm:p-5`}>
          <div>
            <label htmlFor="new-question-text" className={labelCls}>
              문항 내용 *
            </label>
            <textarea
              id="new-question-text"
              required
              rows={3}
              maxLength={2000}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              className={`${inputCls} resize-y`}
            />
            <FieldError messages={errors.questionText} />
          </div>
          <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
            <div>
              <label htmlFor="new-question-title" className={labelCls}>
                제목 (선택)
              </label>
              <input id="new-question-title" maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label htmlFor="new-question-max" className={labelCls}>
                최대 글자 수
              </label>
              <input
                id="new-question-max"
                type="number"
                min={1}
                max={10000}
                inputMode="numeric"
                value={maxChars}
                onChange={(e) => setMaxChars(e.target.value)}
                className={inputCls}
              />
              <FieldError messages={errors.maxChars} />
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => setAdding(false)} className={btnSecondary}>
              취소
            </button>
            <button type="submit" disabled={busy} className={btnPrimary}>
              {busy ? "추가 중..." : "문항 추가"}
            </button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => setAdding(true)} className={btnSecondary}>
          문항 추가
        </button>
      )}
    </div>
  );
}

function QuestionItem({ index, question }: { index: number; question: QuestionView }) {
  const router = useRouter();
  const push = useToast();
  const answerId = useId();
  const [draft, setDraft] = useState(question.answer ?? "");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [meta, setMeta] = useState({
    title: question.title ?? "",
    questionText: question.questionText,
    maxChars: question.maxChars ? String(question.maxChars) : "",
  });

  const max = question.maxChars;
  const count = countChars(draft);
  const over = max !== null && count > max;
  const dirty = draft !== (question.answer ?? "");
  useUnsavedChangesWarning(dirty);

  async function saveAnswer() {
    setBusy(true);
    try {
      await api(`/api/questions/${question.id}`, { method: "PATCH", body: { answer: draft } });
      push(draft.trim() ? "답변을 저장했습니다." : "답변을 비웠습니다.");
      router.refresh();
    } catch (error) {
      push(errorMessage(error), "error");
    } finally {
      setBusy(false);
    }
  }

  async function saveMeta(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    try {
      await api(`/api/questions/${question.id}`, {
        method: "PATCH",
        body: {
          title: meta.title || null,
          questionText: meta.questionText,
          maxChars: meta.maxChars ? Number(meta.maxChars) : null,
        },
      });
      setEditing(false);
      push("문항을 수정했습니다.");
      router.refresh();
    } catch (error) {
      push(errorMessage(error), "error");
    } finally {
      setBusy(false);
    }
  }

  async function onDelete() {
    setBusy(true);
    try {
      await api(`/api/questions/${question.id}`, { method: "DELETE" });
      push("문항을 삭제했습니다.");
      router.refresh();
    } catch (error) {
      push(errorMessage(error), "error");
      setBusy(false);
    }
  }

  return (
    <article className={`${cardCls} space-y-4 p-4 sm:p-5`}>
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-indigo-700">문항 {index + 1}{question.title ? ` · ${question.title}` : ""}</p>
          <p className="mt-1 whitespace-pre-wrap text-sm font-medium text-slate-900">{question.questionText}</p>
          <p className="mt-1 text-xs text-slate-500">{max ? `최대 ${max}자` : "글자 수 제한 없음"}</p>
        </div>
        <div className="flex gap-1">
          <button type="button" onClick={() => setEditing((v) => !v)} className={btnGhost}>
            {editing ? "수정 닫기" : "문항 수정"}
          </button>
          <button type="button" onClick={() => setConfirmDelete(true)} className={`${btnGhost} text-rose-600 hover:bg-rose-50`}>
            삭제
          </button>
        </div>
      </header>

      {editing ? (
        <form onSubmit={saveMeta} className="grid gap-4 rounded-lg bg-slate-50 p-4 sm:grid-cols-[1fr_10rem]">
          <div className="sm:col-span-2">
            <label htmlFor={`${answerId}-text`} className={labelCls}>
              문항 내용 *
            </label>
            <textarea
              id={`${answerId}-text`}
              required
              rows={2}
              maxLength={2000}
              value={meta.questionText}
              onChange={(e) => setMeta((m) => ({ ...m, questionText: e.target.value }))}
              className={`${inputCls} resize-y`}
            />
          </div>
          <div>
            <label htmlFor={`${answerId}-title`} className={labelCls}>
              제목 (선택)
            </label>
            <input
              id={`${answerId}-title`}
              maxLength={100}
              value={meta.title}
              onChange={(e) => setMeta((m) => ({ ...m, title: e.target.value }))}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor={`${answerId}-max`} className={labelCls}>
              최대 글자 수
            </label>
            <input
              id={`${answerId}-max`}
              type="number"
              min={1}
              max={10000}
              inputMode="numeric"
              value={meta.maxChars}
              onChange={(e) => setMeta((m) => ({ ...m, maxChars: e.target.value }))}
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="submit" disabled={busy} className={btnPrimary}>
              문항 저장
            </button>
          </div>
        </form>
      ) : null}

      <div>
        <label htmlFor={answerId} className={labelCls}>
          답변
        </label>
        <textarea
          id={answerId}
          rows={7}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          aria-invalid={over}
          aria-describedby={`${answerId}-count`}
          className={`${inputCls} min-h-40 resize-y ${over ? "border-rose-500 focus:border-rose-500 focus:ring-rose-200" : ""}`}
        />
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <p id={`${answerId}-count`} className={`text-xs ${over ? "font-semibold text-rose-600" : "text-slate-500"}`}>
            {max ? `${count}/${max}자` : `${count}자`}
          </p>
          {over ? <p className="text-xs text-rose-600">최대 {max}자를 넘어 저장할 수 없습니다. {count - max}자를 줄여주세요.</p> : null}
        </div>
        <div className="mt-3 flex justify-end">
          <button type="button" onClick={saveAnswer} disabled={busy || over || !dirty} className={btnPrimary}>
            {busy ? "저장 중..." : "답변 저장"}
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="문항을 삭제할까요?"
        description="작성한 답변도 함께 삭제되며 복구할 수 없습니다."
        busy={busy}
        onConfirm={onDelete}
        onClose={() => setConfirmDelete(false)}
      />
    </article>
  );
}
