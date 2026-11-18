"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/toast";
import { Badge, cardCls, inputCls } from "@/components/ui";
import { api, errorMessage } from "@/lib/client-api";
import { STATUS_LABEL, STATUS_ORDER, STATUS_TONE } from "@/lib/status";

export type KanbanItem = {
  id: string;
  companyName: string;
  positionTitle: string;
  status: string;
  deadlineLabel: string;
  interviewLabel: string;
};

export function KanbanBoard({ items }: { items: KanbanItem[] }) {
  const router = useRouter();
  const push = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function changeStatus(id: string, status: string) {
    setBusyId(id);
    try {
      await api(`/api/applications/${id}`, { method: "PATCH", body: { status } });
      push("상태를 변경했습니다.");
      router.refresh();
    } catch (error) {
      push(errorMessage(error), "error");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-start md:overflow-x-auto md:pb-4">
      {STATUS_ORDER.map((status) => {
        const column = items.filter((item) => item.status === status);
        return (
          <section
            key={status}
            aria-labelledby={`column-${status}`}
            className={`${column.length ? "flex" : "hidden md:flex"} min-w-0 flex-col gap-3 md:w-64 md:shrink-0`}
          >
            <header className="flex items-center justify-between gap-2">
              <h2 id={`column-${status}`}>
                <Badge className={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>
              </h2>
              <span className="text-xs font-medium text-slate-500">{column.length}건</span>
            </header>
            {column.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 px-3 py-4 text-center text-xs text-slate-400">없음</p>
            ) : (
              column.map((item) => (
                <article key={item.id} className={`${cardCls} p-3`}>
                  <Link
                    href={`/applications/${item.id}`}
                    className="block rounded font-semibold text-slate-900 hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-indigo-600"
                  >
                    {item.companyName}
                  </Link>
                  <p className="mt-0.5 text-sm text-slate-600">{item.positionTitle}</p>
                  {item.deadlineLabel || item.interviewLabel ? (
                    <dl className="mt-2 space-y-1 text-xs text-slate-500">
                      {item.deadlineLabel ? (
                        <div className="flex gap-2">
                          <dt className="w-10 shrink-0">마감</dt>
                          <dd>{item.deadlineLabel}</dd>
                        </div>
                      ) : null}
                      {item.interviewLabel ? (
                        <div className="flex gap-2">
                          <dt className="w-10 shrink-0">면접</dt>
                          <dd>{item.interviewLabel}</dd>
                        </div>
                      ) : null}
                    </dl>
                  ) : null}
                  <div className="mt-3">
                    <label htmlFor={`status-${item.id}`} className="sr-only">
                      {item.companyName} 지원 상태
                    </label>
                    <select
                      id={`status-${item.id}`}
                      value={item.status}
                      disabled={busyId === item.id}
                      onChange={(e) => changeStatus(item.id, e.target.value)}
                      className={`${inputCls} py-1.5 text-xs`}
                    >
                      {STATUS_ORDER.map((s) => (
                        <option key={s} value={s}>
                          {STATUS_LABEL[s]}
                        </option>
                      ))}
                    </select>
                  </div>
                </article>
              ))
            )}
          </section>
        );
      })}
    </div>
  );
}
