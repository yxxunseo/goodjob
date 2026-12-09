"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { prefersReducedMotion } from "@/lib/motion";

gsap.registerPlugin(useGSAP);

type Tone = "success" | "error";
type Toast = { id: number; message: string; tone: Tone };

const ToastContext = createContext<(message: string, tone?: Tone) => void>(() => {});

function ToastItem({ toast, onDone }: { toast: Toast; onDone: (id: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const hold = toast.tone === "error" ? 6 : 3;
      const timeline = gsap.timeline({ onComplete: () => onDone(toast.id) });
      if (prefersReducedMotion()) {
        timeline.to({}, { duration: hold });
        return;
      }
      timeline
        .from(ref.current, { opacity: 0, y: 16, scale: 0.96, duration: 0.3, ease: "power3.out" })
        .to({}, { duration: hold })
        .to(ref.current, { opacity: 0, y: 8, duration: 0.25, ease: "power2.in" });
    },
    { scope: ref },
  );

  return (
    <div
      ref={ref}
      role={toast.tone === "error" ? "alert" : "status"}
      className={`pointer-events-auto w-full max-w-sm rounded-lg px-4 py-3 text-sm font-medium shadow-lg sm:w-auto ${
        toast.tone === "error" ? "bg-rose-600 text-white" : "bg-slate-900 text-white"
      }`}
    >
      {toast.message}
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const push = useCallback((message: string, tone: Tone = "success") => {
    const id = nextId.current++;
    setToasts((prev) => [...prev, { id, message, tone }]);
  }, []);

  const remove = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 left-4 z-[60] flex flex-col items-end gap-2 sm:left-auto">
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onDone={remove} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
