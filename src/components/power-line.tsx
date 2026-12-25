"use client";

import React, { useEffect, useRef } from "react";
import { Crow } from "@/components/crow";

/** The sagging wire, in percent of the strip: 22 at the poles, 64 in the middle. */
const WIRE = "M0,22 Q50,106 100,22";
const wireY = (x: number) => 22 + 168 * (x / 100) * (1 - x / 100);

/** Where each crow sits, in percent of the width, and the way it leaves. */
const CROWS = [
  { x: 27, className: "", fly: "14vw, 4.6vw" },
  { x: 31, className: "crow-left", fly: "17vw, 0px" },
  { x: 72, className: "hidden sm:block", fly: "19vw, 0px" },
];

/**
 * The line that feeds the house in the live bill. Current runs along it each time the units
 * change, and the crows leave when the bill goes over the limit.
 */
export function PowerLine({ units, over }: { units: number; over: boolean }) {
  const wiresRef = useRef<HTMLDivElement | null>(null);
  const currentRef = useRef<SVGSVGElement | null>(null);
  const before = useRef({ units, over });

  useEffect(() => {
    const last = before.current;
    before.current = { units, over };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const current = currentRef.current;
    if (last.units !== units && current && current.getAnimations().length === 0) {
      current.animate(
        { clipPath: ["inset(0 100% 0 0)", "inset(0 38% 0 34%)", "inset(0 0 0 100%)"] },
        { duration: 700, easing: "cubic-bezier(0.45, 0.05, 0.55, 0.95)" },
      );
    }
    if (last.over !== over) {
      wiresRef.current?.animate(
        { transform: ["scaleY(1)", "scaleY(0.72)", "scaleY(1.16)", "scaleY(0.94)", "scaleY(1)"] },
        { duration: 800, easing: "ease-out" },
      );
    }
  }, [units, over]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-8 overflow-x-clip lg:h-12"
    >
      <div ref={wiresRef} className="absolute inset-0 origin-top">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="wire absolute inset-0 h-full w-full">
          <path d="M0,4 Q50,72 100,4" opacity="0.55" />
          <path d={WIRE} />
        </svg>
        <svg
          ref={currentRef}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="wire wire-current absolute inset-0 h-full w-full"
        >
          <path d={WIRE} />
        </svg>
        {CROWS.map((crow) => (
          <Crow
            key={crow.x}
            away={over}
            className={crow.className}
            style={{ left: `${crow.x}%`, top: `${wireY(crow.x)}%`, "--fly": crow.fly } as React.CSSProperties}
          />
        ))}
      </div>
    </div>
  );
}
