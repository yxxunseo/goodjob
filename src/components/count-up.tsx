"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { prefersReducedMotion } from "@/lib/motion";

gsap.registerPlugin(useGSAP);

export function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      if (value === 0 || prefersReducedMotion()) return;
      const counter = { n: 0 };
      gsap.to(counter, {
        n: value,
        duration: 0.8,
        ease: "power2.out",
        onUpdate: () => {
          if (ref.current) ref.current.textContent = String(Math.round(counter.n));
        },
      });
    },
    { dependencies: [value] },
  );

  return (
    <span ref={ref} className="tabular-nums">
      {value}
    </span>
  );
}
