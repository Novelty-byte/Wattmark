"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

/** Counts from the previous value to the new one when it changes. Never animates on first load. */
export function AnimatedNumber({
  value,
  format,
}: {
  value: number;
  format: (value: number) => string;
}) {
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const shown = useRef({ value });

  useGSAP(
    () => {
      const el = spanRef.current;
      if (!el || shown.current.value === value) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        shown.current.value = value;
        return;
      }
      el.textContent = format(shown.current.value);
      gsap.to(shown.current, {
        value,
        duration: 0.35,
        ease: "power3.out",
        overwrite: true,
        onUpdate: () => {
          el.textContent = format(shown.current.value);
        },
      });
    },
    { dependencies: [value] },
  );

  return <span ref={spanRef}>{format(value)}</span>;
}
