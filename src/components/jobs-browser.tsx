"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Badge, EmptyState, btnPrimary, btnSecondary, cardCls, inputCls } from "@/components/ui";
import { useToast } from "@/components/toast";
import { api, errorMessage } from "@/lib/client-api";
import { formatDateTimeKst } from "@/lib/dates";

export type JobItem = {
  id: string;
  source: string;
  companyName: string;
  title: string;
  employmentType: string | null;
  location: string | null;
  description: string | null;
  requirements: string | null;
  postedAt: Date | null;
  deadlineAt: Date | null;
  sourceUrl: string;
};

type SyncResult = { fetched: number; created: number; updated: number };

type Props = {
  items: JobItem[];
  lastSync: Date | null;
  providerName: string;
  isSample: boolean;
};

export function JobsBrowser({ items, lastSync, providerName, isSample }: Props) {
  const router = useRouter();
  const push = useToast();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((job) =>
      [job.title, job.companyName, job.location ?? ""].some((value) => value.toLowerCase().includes(q)),
    );
  }, [items, query]);

  const selected = items.find((job) => job.id === selectedId) ?? null;

  async function sync() {
    setSyncing(true);
    try {
      const result = await api<SyncResult>("/api/jobs/sync", { method: "POST" });
      push(`공고 ${result.fetched}건을 확인했습니다. 신규 ${result.created}건, 갱신 ${result.updated}건.`);
      router.refresh();
    } catch (error) {
      push(errorMessage(error), "error");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className={`${cardCls} flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between`}>
        <div className="text-sm text-slate-600">
          <p>
            공급처: <span className="font-medium text-slate-900">{providerName}</span>
          </p>
          <p>
            최근 동기화: <span className="font-medium text-slate-900">{lastSync ? formatDateTimeKst(lastSync) : "아직 없음"}</span>
          </p>
        </div>
        <button type="button" onClick={sync} disabled={syncing} className={btnPrimary}>
          {syncing ? "동기화 중..." : "공고 동기화"}
        </button>
      </div>

      {isSample ? (
        <p role="note" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          현재 샘플 데이터를 표시하고 있습니다. 샘플 공고는 실제 기업·채용 정보가 아니며 원문 링크가 없습니다.
        </p>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          title="저장된 공고가 없습니다."
          description="공고 동기화 버튼을 눌러 공고를 불러오세요. 샘플 모드에서는 데모 공고 3건이 저장됩니다."
        />
      ) : (
        <div className="md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:items-start md:gap-4">
          <section aria-label="공고 목록" className="space-y-3">
            <input
              type="search"
              aria-label="공고 검색"
              placeholder="기업명, 공고명, 근무지 검색"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={inputCls}
            />
            {filtered.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">검색 결과가 없습니다.</p>
            ) : (
              <ul className="space-y-2">
                {filtered.map((job) => {
                  const active = job.id === selected?.id;
                  return (
                    <li key={job.id}>
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedId(job.id)}
                        className={`${cardCls} w-full p-4 text-left transition hover:border-indigo-300 focus-visible:outline-2 focus-visible:outline-indigo-600 ${
                          active ? "border-indigo-400 ring-2 ring-indigo-100" : ""
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="min-w-0 truncate text-sm font-medium text-slate-500">{job.companyName}</span>
                          {job.source === "sample" ? <Badge className="shrink-0 bg-slate-200 text-slate-700">샘플</Badge> : null}
                        </div>
                        <p className="mt-1 font-semibold text-slate-900">{job.title}</p>
                        <p className="mt-2 flex flex-wrap gap-x-3 text-xs text-slate-500">
                          {job.location ? <span>{job.location}</span> : null}
                          {job.deadlineAt ? <span>마감 {formatDateTimeKst(job.deadlineAt)}</span> : null}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section aria-label="공고 상세" className="mt-4 md:mt-0 md:sticky md:top-6">
            {selected ? (
              <article className={`${cardCls} space-y-4 p-5`}>
                <div>
                  <p className="text-sm text-slate-500">{selected.companyName}</p>
                  <h2 className="mt-1 text-lg font-bold text-slate-900">{selected.title}</h2>
                </div>
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-xs text-slate-500">근무지</dt>
                    <dd className="font-medium text-slate-800">{selected.location ?? "-"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">고용형태</dt>
                    <dd className="font-medium text-slate-800">{selected.employmentType ?? "-"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">게시일</dt>
                    <dd className="font-medium text-slate-800">{selected.postedAt ? formatDateTimeKst(selected.postedAt) : "-"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">마감일</dt>
                    <dd className="font-medium text-slate-800">{selected.deadlineAt ? formatDateTimeKst(selected.deadlineAt) : "-"}</dd>
                  </div>
                </dl>
                {selected.description ? (
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">직무 내용</h3>
                    <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{selected.description}</p>
                  </div>
                ) : null}
                {selected.requirements ? (
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">자격 요건</h3>
                    <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{selected.requirements}</p>
                  </div>
                ) : null}
                <div className="flex flex-wrap gap-2 pt-2">
                  {selected.sourceUrl ? (
                    <a href={selected.sourceUrl} target="_blank" rel="noopener noreferrer" className={btnSecondary}>
                      원문 보기
                    </a>
                  ) : (
                    <span aria-disabled="true" className={`${btnSecondary} pointer-events-none opacity-50`}>
                      원문 없음
                    </span>
                  )}
                  <Link href={`/applications/new?jobId=${selected.id}`} className={btnPrimary}>
                    지원 기록 추가
                  </Link>
                </div>
              </article>
            ) : (
              <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
                공고를 선택하면 상세 내용이 표시됩니다.
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
