"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useToast } from "@/components/toast";
import { Badge, cardCls } from "@/components/ui";
import { api, errorMessage } from "@/lib/client-api";
import { STATUS_LABEL, STATUS_ORDER, STATUS_TONE } from "@/lib/status";

gsap.registerPlugin(useGSAP);

const EDGE_PX = 64;
const SCROLL_STEP_PX = 14;
const DRAG_THRESHOLD_PX = 5;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function statusAt(x: number, y: number) {
  return document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-status]")?.dataset.status ?? null;
}

export type KanbanItem = {
  id: string;
  companyName: string;
  positionTitle: string;
  status: string;
  deadlineLabel: string;
  interviewLabel: string;
};

type Press = { id: string; from: string; pointerId: number; x: number; y: number; card: HTMLElement };

type PointerDrag = {
  id: string;
  from: string;
  over: string | null;
  width: number;
  offsetX: number;
  offsetY: number;
  pointerX: number;
  pointerY: number;
};

export function KanbanBoard({ items }: { items: KanbanItem[] }) {
  const router = useRouter();
  const push = useToast();
  const boardRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const flipRef = useRef<Map<string, DOMRect> | null>(null);
  const focusAfterMoveRef = useRef<string | null>(null);
  const dragRef = useRef<PointerDrag | null>(null);
  const pressRef = useRef<Press | null>(null);
  const suppressClickRef = useRef(false);
  const rafRef = useRef(0);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [pending, setPending] = useState<{ base: KanbanItem[]; statuses: Record<string, string> }>({ base: items, statuses: {} });
  const [drag, setDrag] = useState<PointerDrag | null>(null);
  const [dropStatus, setDropStatus] = useState<string | null>(null);
  const [picked, setPicked] = useState<{ id: string; target: string } | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const overrides = pending.base === items ? pending.statuses : {};

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from(".kanban-card", { opacity: 0, y: 12, duration: 0.4, stagger: 0.05, ease: "power2.out", clearProps: "opacity,transform" });
    },
    { scope: boardRef },
  );

  useLayoutEffect(() => {
    const before = flipRef.current;
    flipRef.current = null;
    if (before && boardRef.current && !prefersReducedMotion()) {
      boardRef.current.querySelectorAll<HTMLElement>("[data-card-id]").forEach((el) => {
        const from = before.get(el.dataset.cardId ?? "");
        if (!from) return;
        const to = el.getBoundingClientRect();
        const dx = from.left - to.left;
        const dy = from.top - to.top;
        if (dx || dy) gsap.fromTo(el, { x: dx, y: dy }, { x: 0, y: 0, duration: 0.45, ease: "power3.out", clearProps: "transform" });
      });
    }
    const focusId = focusAfterMoveRef.current;
    if (focusId) {
      focusAfterMoveRef.current = null;
      boardRef.current?.querySelector<HTMLElement>(`[data-handle-id="${focusId}"]`)?.focus();
    }
  }, [pending, items]);

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  function statusOf(item: KanbanItem) {
    return overrides[item.id] ?? item.status;
  }

  function setOverride(id: string, status: string | null) {
    setPending((prev) => {
      const statuses = prev.base === items ? { ...prev.statuses } : {};
      if (status === null) delete statuses[id];
      else statuses[id] = status;
      return { base: items, statuses };
    });
  }

  function snapshotCards() {
    const rects = new Map<string, DOMRect>();
    boardRef.current?.querySelectorAll<HTMLElement>("[data-card-id]").forEach((el) => {
      rects.set(el.dataset.cardId ?? "", el.getBoundingClientRect());
    });
    return rects;
  }

  async function changeStatus(id: string, status: string) {
    const previous = items.find((item) => item.id === id)?.status;
    if (!previous || previous === status) return;
    setBusyId(id);
    flipRef.current = snapshotCards();
    setOverride(id, status);
    try {
      await api(`/api/applications/${id}`, { method: "PATCH", body: { status } });
      push("상태를 변경했습니다.");
      setAnnouncement(`${STATUS_LABEL[status]} 칸으로 옮겼습니다.`);
      router.refresh();
    } catch (error) {
      setOverride(id, null);
      push(errorMessage(error), "error");
    } finally {
      setBusyId(null);
    }
  }

  function placeGhost() {
    const d = dragRef.current;
    const ghost = ghostRef.current;
    if (!d || !ghost) return;
    ghost.style.transform = `translate(${d.pointerX - d.offsetX}px, ${d.pointerY - d.offsetY}px)`;
  }

  useLayoutEffect(() => {
    if (drag) placeGhost();
  }, [drag]);

  function autoScroll(d: PointerDrag) {
    const board = boardRef.current;
    if (board && board.scrollWidth > board.clientWidth) {
      const rect = board.getBoundingClientRect();
      if (d.pointerX > rect.right - EDGE_PX) board.scrollLeft += SCROLL_STEP_PX;
      else if (d.pointerX < rect.left + EDGE_PX) board.scrollLeft -= SCROLL_STEP_PX;
    }
    if (d.pointerY > window.innerHeight - EDGE_PX) window.scrollBy(0, SCROLL_STEP_PX);
    else if (d.pointerY < EDGE_PX) window.scrollBy(0, -SCROLL_STEP_PX);
  }

  function dragLoop() {
    const d = dragRef.current;
    if (!d) return;
    autoScroll(d);
    const target = statusAt(d.pointerX, d.pointerY);
    if (target !== d.over) {
      d.over = target;
      setDropStatus(target);
    }
    rafRef.current = requestAnimationFrame(dragLoop);
  }

  function onCardPointerDown(e: ReactPointerEvent<HTMLElement>, item: KanbanItem) {
    if (e.button !== 0 || busyId) return;
    const fromHandle = (e.target as HTMLElement).closest("[data-handle-id]") !== null;
    if (e.pointerType === "touch" && !fromHandle) return;
    pressRef.current = { id: item.id, from: statusOf(item), pointerId: e.pointerId, x: e.clientX, y: e.clientY, card: e.currentTarget };
  }

  function onCardPointerMove(e: ReactPointerEvent<HTMLElement>) {
    const press = pressRef.current;
    if (!press || e.pointerId !== press.pointerId) return;
    if (!dragRef.current) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < DRAG_THRESHOLD_PX) return;
      press.card.setPointerCapture(press.pointerId);
      const rect = press.card.getBoundingClientRect();
      const started: PointerDrag = {
        id: press.id,
        from: press.from,
        over: null,
        width: rect.width,
        offsetX: press.x - rect.left,
        offsetY: press.y - rect.top,
        pointerX: e.clientX,
        pointerY: e.clientY,
      };
      dragRef.current = started;
      setDrag(started);
      rafRef.current = requestAnimationFrame(dragLoop);
    }
    const d = dragRef.current;
    if (!d) return;
    d.pointerX = e.clientX;
    d.pointerY = e.clientY;
    placeGhost();
  }

  function onCardPointerUp(e: ReactPointerEvent<HTMLElement>) {
    if (e.pointerId !== pressRef.current?.pointerId) return;
    pressRef.current = null;
    if (!dragRef.current) return;
    suppressClickRef.current = true;
    setTimeout(() => {
      suppressClickRef.current = false;
    }, 0);
    finishPointerDrag(true);
  }

  function onCardPointerCancel(e: ReactPointerEvent<HTMLElement>) {
    if (e.pointerId !== pressRef.current?.pointerId) return;
    pressRef.current = null;
    finishPointerDrag(false);
  }

  function onCardClickCapture(e: ReactMouseEvent<HTMLElement>) {
    if (!suppressClickRef.current) return;
    e.preventDefault();
    e.stopPropagation();
  }

  function finishPointerDrag(commit: boolean) {
    const d = dragRef.current;
    if (!d) return;
    cancelAnimationFrame(rafRef.current);
    dragRef.current = null;
    setDrag(null);
    setDropStatus(null);
    const target = commit ? statusAt(d.pointerX, d.pointerY) : null;
    if (target && target !== d.from) changeStatus(d.id, target);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>, item: KanbanItem) {
    if (dragRef.current) {
      if (e.key === "Escape") {
        e.preventDefault();
        finishPointerDrag(false);
      }
      return;
    }

    const isPick = e.key === " " || e.key === "Enter";
    const isMove = e.key.startsWith("Arrow");

    if (!picked || picked.id !== item.id) {
      if (!isPick) return;
      e.preventDefault();
      const status = statusOf(item);
      setPicked({ id: item.id, target: status });
      setAnnouncement(`${item.companyName} 카드를 집었습니다. 방향키로 칸을 고르고 Space로 놓으세요.`);
      return;
    }

    if (e.key === "Escape") {
      e.preventDefault();
      setPicked(null);
      setAnnouncement("이동을 취소했습니다.");
    } else if (isMove) {
      e.preventDefault();
      const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
      const index = Math.min(STATUS_ORDER.length - 1, Math.max(0, STATUS_ORDER.indexOf(picked.target) + step));
      const target = STATUS_ORDER[index];
      setPicked({ id: item.id, target });
      setAnnouncement(`${STATUS_LABEL[target]} 칸`);
    } else if (isPick) {
      e.preventDefault();
      setPicked(null);
      const status = statusOf(item);
      if (picked.target === status) {
        setAnnouncement("제자리에 놓았습니다.");
        return;
      }
      focusAfterMoveRef.current = item.id;
      changeStatus(item.id, picked.target);
    }
  }

  const draggedItem = drag ? items.find((item) => item.id === drag.id) : undefined;
  const highlightStatus = drag ? dropStatus : picked?.target ?? null;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-slate-500">
        카드를 끌어 다른 칸에 놓으세요. 모바일은 ⋮⋮ 손잡이를 끌어야 합니다. 키보드는 손잡이에서 Space로 집고 방향키로 옮긴 뒤 Space로 놓을 수 있습니다.
      </p>
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <div ref={boardRef} className="flex flex-col gap-4 md:flex-row md:items-start md:overflow-x-auto md:pb-4">
        {STATUS_ORDER.map((status) => {
          const column = items.filter((item) => statusOf(item) === status);
          const highlighted = highlightStatus === status;
          return (
            <section
              key={status}
              data-status={status}
              aria-labelledby={`column-${status}`}
              className={`flex min-w-0 flex-col gap-3 rounded-xl p-2 transition-shadow md:w-60 md:shrink-0 ${
                highlighted ? "bg-indigo-50 ring-2 ring-indigo-300" : "ring-2 ring-transparent"
              }`}
            >
              <header className="flex items-center justify-between gap-2">
                <h2 id={`column-${status}`}>
                  <Badge className={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>
                </h2>
                <span className="text-xs font-medium text-slate-500">{column.length}건</span>
              </header>
              {column.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-300 px-3 py-3 text-center text-xs text-slate-400">없음</p>
              ) : (
                column.map((item) => {
                  const isLifted = drag?.id === item.id || picked?.id === item.id;
                  return (
                    <article
                      key={item.id}
                      data-card-id={item.id}
                      onPointerDown={(e) => onCardPointerDown(e, item)}
                      onPointerMove={onCardPointerMove}
                      onPointerUp={onCardPointerUp}
                      onPointerCancel={onCardPointerCancel}
                      onClickCapture={onCardClickCapture}
                      className={`kanban-card ${cardCls} flex select-none gap-2 p-3 md:cursor-grab ${
                        drag?.id === item.id ? "opacity-40" : ""
                      } ${busyId === item.id ? "opacity-70" : ""} ${isLifted ? "ring-2 ring-indigo-400" : ""}`}
                    >
                      <button
                        type="button"
                        data-handle-id={item.id}
                        aria-label={`${item.companyName} 카드 옮기기`}
                        aria-keyshortcuts="Space Enter ArrowLeft ArrowRight ArrowUp ArrowDown Escape"
                        aria-pressed={picked?.id === item.id}
                        onKeyDown={(e) => handleKeyDown(e, item)}
                        className="flex h-10 w-7 shrink-0 touch-none cursor-grab items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-2 focus-visible:outline-indigo-600 active:cursor-grabbing"
                      >
                        <svg width="10" height="16" viewBox="0 0 10 16" aria-hidden="true" fill="currentColor">
                          <circle cx="2" cy="2" r="1.5" />
                          <circle cx="8" cy="2" r="1.5" />
                          <circle cx="2" cy="8" r="1.5" />
                          <circle cx="8" cy="8" r="1.5" />
                          <circle cx="2" cy="14" r="1.5" />
                          <circle cx="8" cy="14" r="1.5" />
                        </svg>
                      </button>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/applications/${item.id}`}
                          draggable={false}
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
                      </div>
                    </article>
                  );
                })
              )}
            </section>
          );
        })}
      </div>
      {drag && draggedItem ? (
        <div
          ref={ghostRef}
          aria-hidden="true"
          style={{ width: drag.width }}
          className={`${cardCls} pointer-events-none fixed left-0 top-0 z-50 p-3 shadow-xl ring-2 ring-indigo-400`}
        >
          <p className="font-semibold text-slate-900">{draggedItem.companyName}</p>
          <p className="mt-0.5 text-sm text-slate-600">{draggedItem.positionTitle}</p>
        </div>
      ) : null}
    </div>
  );
}
