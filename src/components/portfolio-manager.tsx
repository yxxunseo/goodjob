"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { TagInput } from "@/components/tag-input";
import { useToast } from "@/components/toast";
import { EmptyState, FieldError, PageHeader, btnGhost, btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from "@/components/ui";
import { ApiError, api, errorMessage } from "@/lib/client-api";
import { dateOnlyKey, formatDateOnly } from "@/lib/dates";
import { openDialog } from "@/lib/motion";
import { EXPERIENCE_CATEGORY_LABEL } from "@/lib/status";

export type PortfolioTab = "projects" | "experiences" | "certifications";

export type ProjectRow = {
  id: string;
  title: string;
  summary: string | null;
  description: string | null;
  role: string | null;
  contribution: string | null;
  achievements: string | null;
  startedAt: Date | null;
  endedAt: Date | null;
  isOngoing: boolean;
  githubUrl: string | null;
  demoUrl: string | null;
  skills: string[];
};

export type ExperienceRow = {
  id: string;
  title: string;
  organization: string | null;
  category: string;
  description: string | null;
  achievements: string | null;
  startedAt: Date | null;
  endedAt: Date | null;
  isOngoing: boolean;
  skills: string[];
};

export type CertificationRow = {
  id: string;
  name: string;
  issuer: string | null;
  acquiredAt: Date | null;
  expiresAt: Date | null;
  credentialId: string | null;
  note: string | null;
};

type Props = {
  tab: PortfolioTab;
  query: string;
  projects: ProjectRow[];
  experiences: ExperienceRow[];
  certifications: CertificationRow[];
  skillSuggestions: string[];
};

const TABS: { key: PortfolioTab; label: string }[] = [
  { key: "projects", label: "프로젝트" },
  { key: "experiences", label: "경험·활동" },
  { key: "certifications", label: "자격증" },
];

const ENDPOINT: Record<PortfolioTab, string> = {
  projects: "/api/projects",
  experiences: "/api/experiences",
  certifications: "/api/certifications",
};

const TAB_NOUN: Record<PortfolioTab, string> = {
  projects: "프로젝트",
  experiences: "경험·활동",
  certifications: "자격증",
};

type FieldDef = {
  name: string;
  label: string;
  kind: "text" | "textarea" | "date" | "url" | "select" | "bool" | "tags";
  required?: boolean;
  max?: number;
  wide?: boolean;
};

const FIELDS: Record<PortfolioTab, FieldDef[]> = {
  projects: [
    { name: "title", label: "프로젝트명", kind: "text", required: true, max: 100, wide: true },
    { name: "summary", label: "한 줄 요약", kind: "text", max: 200, wide: true },
    { name: "role", label: "담당 역할", kind: "text", max: 100 },
    { name: "isOngoing", label: "진행 중", kind: "bool" },
    { name: "startedAt", label: "시작일", kind: "date" },
    { name: "endedAt", label: "종료일", kind: "date" },
    { name: "description", label: "프로젝트 설명", kind: "textarea", max: 5000, wide: true },
    { name: "contribution", label: "본인 기여", kind: "textarea", max: 3000, wide: true },
    { name: "achievements", label: "성과", kind: "textarea", max: 3000, wide: true },
    { name: "githubUrl", label: "GitHub 주소", kind: "url", wide: true },
    { name: "demoUrl", label: "데모 주소", kind: "url", wide: true },
    { name: "skills", label: "사용 기술", kind: "tags", wide: true },
  ],
  experiences: [
    { name: "title", label: "활동명", kind: "text", required: true, max: 100, wide: true },
    { name: "organization", label: "기관·단체", kind: "text", max: 100 },
    { name: "category", label: "구분", kind: "select" },
    { name: "isOngoing", label: "진행 중", kind: "bool" },
    { name: "startedAt", label: "시작일", kind: "date" },
    { name: "endedAt", label: "종료일", kind: "date" },
    { name: "description", label: "활동 내용", kind: "textarea", max: 5000, wide: true },
    { name: "achievements", label: "성과", kind: "textarea", max: 3000, wide: true },
    { name: "skills", label: "관련 기술", kind: "tags", wide: true },
  ],
  certifications: [
    { name: "name", label: "자격증명", kind: "text", required: true, max: 100, wide: true },
    { name: "issuer", label: "발급기관", kind: "text", max: 100 },
    { name: "credentialId", label: "자격번호", kind: "text", max: 100 },
    { name: "acquiredAt", label: "취득일", kind: "date" },
    { name: "expiresAt", label: "만료일", kind: "date" },
    { name: "note", label: "메모", kind: "textarea", max: 2000, wide: true },
  ],
};

type Draft = Record<string, string | boolean | string[]>;

function draftFor(tab: PortfolioTab, item: object | null): Draft {
  const src = (item ?? {}) as Record<string, unknown>;
  const out: Draft = {};
  for (const f of FIELDS[tab]) {
    const v = src[f.name];
    if (f.kind === "bool") out[f.name] = Boolean(v);
    else if (f.kind === "tags") out[f.name] = Array.isArray(v) ? (v as string[]) : [];
    else if (f.kind === "date") out[f.name] = v instanceof Date ? dateOnlyKey(v) : "";
    else if (f.kind === "select") out[f.name] = typeof v === "string" ? v : "OTHER";
    else out[f.name] = typeof v === "string" ? v : "";
  }
  return out;
}

function bodyFrom(tab: PortfolioTab, draft: Draft) {
  const body: Record<string, unknown> = {};
  for (const f of FIELDS[tab]) {
    const v = draft[f.name];
    if (f.kind === "bool" || f.kind === "tags" || f.kind === "select") body[f.name] = v;
    else if (f.required) body[f.name] = v;
    else body[f.name] = typeof v === "string" && v.trim() ? v : null;
  }
  return body;
}

function period(start: Date | null, end: Date | null, ongoing: boolean) {
  const from = formatDateOnly(start);
  if (!from && !end && !ongoing) return "";
  const to = ongoing ? "진행 중" : formatDateOnly(end) || "";
  return to ? `${from || "?"} ~ ${to}` : from;
}

type View = { id: string; title: string; subtitle: string; period: string; body: string; skills: string[] };

function toView(tab: PortfolioTab, p: ProjectRow | ExperienceRow | CertificationRow): View {
  if (tab === "projects") {
    const r = p as ProjectRow;
    return {
      id: r.id,
      title: r.title,
      subtitle: r.role ?? "",
      period: period(r.startedAt, r.endedAt, r.isOngoing),
      body: r.summary ?? r.description ?? "",
      skills: r.skills,
    };
  }
  if (tab === "experiences") {
    const r = p as ExperienceRow;
    return {
      id: r.id,
      title: r.title,
      subtitle: [EXPERIENCE_CATEGORY_LABEL[r.category], r.organization].filter(Boolean).join(" · "),
      period: period(r.startedAt, r.endedAt, r.isOngoing),
      body: r.description ?? "",
      skills: r.skills,
    };
  }
  const r = p as CertificationRow;
  return {
    id: r.id,
    title: r.name,
    subtitle: r.issuer ?? "",
    period: r.acquiredAt ? `취득 ${formatDateOnly(r.acquiredAt)}` : "",
    body: r.note ?? "",
    skills: [],
  };
}

export function PortfolioManager({ tab, query, projects, experiences, certifications, skillSuggestions }: Props) {
  const router = useRouter();
  const toast = useToast();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [editing, setEditing] = useState<{ item: object | null } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; label: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (editing && !dialog.open) openDialog(dialog);
    if (!editing && dialog.open) dialog.close();
  }, [editing]);

  const rows: (ProjectRow | ExperienceRow | CertificationRow)[] =
    tab === "projects" ? projects : tab === "experiences" ? experiences : certifications;
  const views = rows.map((r) => toView(tab, r));
  const searching = tab !== "certifications" && query.length > 0;

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api(`${ENDPOINT[tab]}/${deleteTarget.id}`, { method: "DELETE" });
      toast("삭제했습니다.");
      setDeleteTarget(null);
      router.refresh();
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="포트폴리오"
        description="프로젝트, 경험, 자격증을 한곳에서 관리합니다."
        actions={
          <button type="button" className={btnPrimary} onClick={() => setEditing({ item: null })}>
            {TAB_NOUN[tab]} 추가
          </button>
        }
      />

      <nav aria-label="포트폴리오 구분" className="mb-4 flex gap-1 overflow-x-auto border-b border-slate-200">
        {TABS.map((t) => {
          const active = t.key === tab;
          return (
            <Link
              key={t.key}
              href={`/portfolio?tab=${t.key}`}
              aria-current={active ? "page" : undefined}
              className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium ${
                active ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>

      {tab !== "certifications" ? (
        <form action="/portfolio" method="get" role="search" className="mb-4 flex flex-col gap-2 sm:flex-row">
          <input type="hidden" name="tab" value={tab} />
          <label htmlFor="portfolio-q" className="sr-only">
            기술 태그 검색
          </label>
          <input
            id="portfolio-q"
            name="q"
            defaultValue={query}
            placeholder="기술 태그로 검색 (예: Docker)"
            className={inputCls}
          />
          <div className="flex gap-2">
            <button type="submit" className={btnSecondary}>
              검색
            </button>
            {query ? (
              <Link href={`/portfolio?tab=${tab}`} className={btnGhost}>
                초기화
              </Link>
            ) : null}
          </div>
        </form>
      ) : null}

      {views.length === 0 ? (
        <EmptyState
          title={searching ? `'${query}' 태그를 가진 항목이 없습니다.` : "아직 등록된 항목이 없습니다."}
          description={searching ? "검색어를 바꾸거나 초기화해 보세요." : "추가 버튼으로 첫 항목을 등록해 보세요."}
          action={
            searching ? (
              <Link href={`/portfolio?tab=${tab}`} className={btnSecondary}>
                검색 초기화
              </Link>
            ) : (
              <button type="button" className={btnPrimary} onClick={() => setEditing({ item: null })}>
                {TAB_NOUN[tab]} 추가
              </button>
            )
          }
        />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {views.map((v) => (
            <li key={v.id} className={`${cardCls} p-4`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="break-words font-semibold text-slate-900">{v.title}</h2>
                  {v.subtitle ? <p className="mt-0.5 text-sm text-slate-600">{v.subtitle}</p> : null}
                  {v.period ? <p className="mt-0.5 text-xs text-slate-500">{v.period}</p> : null}
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    className={btnGhost}
                    onClick={() => setEditing({ item: rows.find((r) => r.id === v.id) ?? null })}
                  >
                    수정
                  </button>
                  <button
                    type="button"
                    className={`${btnGhost} text-rose-600 hover:bg-rose-50`}
                    onClick={() => setDeleteTarget({ id: v.id, label: v.title })}
                  >
                    삭제
                  </button>
                </div>
              </div>
              {v.body ? <p className="mt-2 line-clamp-3 whitespace-pre-line text-sm text-slate-700">{v.body}</p> : null}
              {v.skills.length ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {v.skills.map((s) => (
                    <Link
                      key={s}
                      href={`/portfolio?tab=${tab}&q=${encodeURIComponent(s)}`}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 hover:bg-indigo-100 hover:text-indigo-800"
                    >
                      {s}
                    </Link>
                  ))}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <dialog
        ref={dialogRef}
        onClose={() => setEditing(null)}
        aria-labelledby="item-dialog-title"
        className="max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-xl bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-900/40"
      >
        {editing ? (
          <ItemForm
            key={`${tab}-${(editing.item as { id?: string } | null)?.id ?? "new"}`}
            tab={tab}
            item={editing.item}
            skillSuggestions={skillSuggestions}
            onDone={() => setEditing(null)}
          />
        ) : null}
      </dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        title={`"${deleteTarget?.label ?? ""}" 항목을 삭제할까요?`}
        description="삭제하면 되돌릴 수 없습니다."
        busy={deleting}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </>
  );
}

function ItemForm({
  tab,
  item,
  skillSuggestions,
  onDone,
}: {
  tab: PortfolioTab;
  item: object | null;
  skillSuggestions: string[];
  onDone: () => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const [draft, setDraft] = useState<Draft>(() => draftFor(tab, item));
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const editingId = (item as { id?: string } | null)?.id;

  function set(name: string, value: string | boolean | string[]) {
    setDraft((prev) => ({ ...prev, [name]: value }));
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setFields({});
    try {
      const url = editingId ? `${ENDPOINT[tab]}/${editingId}` : ENDPOINT[tab];
      await api(url, { method: editingId ? "PATCH" : "POST", body: bodyFrom(tab, draft) });
      toast(editingId ? "수정했습니다." : "추가했습니다.");
      onDone();
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError && error.fields) setFields(error.fields);
      toast(errorMessage(error), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col">
      <div className="border-b border-slate-200 px-5 py-4">
        <h2 id="item-dialog-title" className="text-lg font-semibold">
          {editingId ? `${TAB_NOUN[tab]} 수정` : `${TAB_NOUN[tab]} 추가`}
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 px-5 py-4 md:grid-cols-2">
        {FIELDS[tab].map((f) => {
          const id = `${tab}-${f.name}`;
          const value = draft[f.name];
          const errors = <FieldError messages={fields[f.name]} />;
          const wrap = f.wide ? "md:col-span-2" : "";

          if (f.kind === "bool") {
            return (
              <div key={f.name} className={wrap}>
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                    checked={value === true}
                    onChange={(e) => set(f.name, e.target.checked)}
                  />
                  {f.label}
                </label>
              </div>
            );
          }
          if (f.kind === "tags") {
            return (
              <div key={f.name} className={wrap}>
                <TagInput
                  id={id}
                  label={f.label}
                  value={(value as string[]) ?? []}
                  onChange={(next) => set(f.name, next)}
                  suggestions={skillSuggestions}
                  placeholder="예: React"
                />
                {errors}
              </div>
            );
          }

          let control: React.ReactNode;
          if (f.kind === "textarea") {
            control = (
              <textarea
                id={id}
                rows={3}
                maxLength={f.max}
                className={inputCls}
                value={value as string}
                onChange={(e) => set(f.name, e.target.value)}
              />
            );
          } else if (f.kind === "select") {
            control = (
              <select id={id} className={inputCls} value={value as string} onChange={(e) => set(f.name, e.target.value)}>
                {Object.entries(EXPERIENCE_CATEGORY_LABEL).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            );
          } else {
            control = (
              <input
                id={id}
                type={f.kind === "date" ? "date" : f.kind === "url" ? "url" : "text"}
                maxLength={f.max}
                className={inputCls}
                value={value as string}
                onChange={(e) => set(f.name, e.target.value)}
              />
            );
          }

          return (
            <div key={f.name} className={wrap}>
              <label htmlFor={id} className={labelCls}>
                {f.label}
                {f.required ? <span className="text-rose-600"> *</span> : null}
              </label>
              {control}
              {errors}
            </div>
          );
        })}
      </div>

      <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-4">
        <button type="button" className={btnSecondary} onClick={onDone} disabled={busy}>
          취소
        </button>
        <button type="submit" className={btnPrimary} disabled={busy}>
          {busy ? "저장 중..." : "저장"}
        </button>
      </div>
    </form>
  );
}
