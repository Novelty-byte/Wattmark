"use client";

import React, { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const AWAY_MS = 2600;

/**
 * A house crow, the bird on every power line in Pakistan. It sits with its feet on the top edge
 * of whatever it is placed at, and flies off when `away` is set or a pointer gets too close.
 */
export function Crow({
  away = false,
  className,
  style,
}: {
  away?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  const [startled, setStartled] = useState(false);

  useEffect(() => {
    if (!startled) return;
    const timer = window.setTimeout(() => setStartled(false), AWAY_MS);
    return () => window.clearTimeout(timer);
  }, [startled]);

  return (
    <span
      aria-hidden="true"
      data-gone={away || startled || undefined}
      onPointerEnter={() => setStartled(true)}
      className={cn("crow", className)}
      style={style}
    >
      <svg viewBox="0 0 48 40">
        <g className="crow-perched">
          <path className="crow-leg" d="M24 30 L23 39.5 M29 29 L29.5 39.5" />
          <path
            className="crow-body"
            d="M1 35.5 L13 24.5 C16 17.5 22 12.5 29.5 11 L38.5 15.5 C39 23 34.5 30 26 31.2 C20.5 32 15.5 31.3 11.5 32.4 L3 37.5 Z"
          />
          <path
            className="crow-wing"
            d="M17 21.5 C21.5 17.5 28 17.5 31 21 C28.5 26.5 20 28.8 6.5 33.6 C9.5 29 12.5 25 17 21.5 Z"
          />
          <g className="crow-head">
            <path
              className="crow-neck"
              d="M27.6 11.6 C28.6 7 32 5 35.6 5.6 L40 12 C40.4 15.6 39.4 18.6 37.6 21 C32.4 20.2 28.4 16.6 27.6 11.6 Z"
            />
            <path
              className="crow-body"
              d="M29.8 9.4 C30.4 5 33.4 2.6 36.8 2.8 C39.6 3 41.4 4.6 41.9 6.8 C45 6.2 47.4 8 48 11 C45.6 10.6 43.6 11 41.8 11.8 C39.4 13.6 32.6 13.4 29.8 9.4 Z"
            />
            <circle className="crow-eye" cx="38.2" cy="6.8" r="0.9" />
          </g>
        </g>
        <g className="crow-flying">
          <path className="crow-wing crow-flap" d="M22 19 C24 10 30 3 39 -1 C38 7 35 14 30 19 Z" />
          <path
            className="crow-body"
            d="M1 23 L13 19.5 C20 15.5 29 14.6 35 15.4 C37.4 13 41.4 13 42.8 15 C45.4 15 47.4 16.6 48 18.8 L42.4 19.6 C40 23.4 30 25.6 19 23.6 L3 27 Z"
          />
          <path className="crow-body crow-flap" d="M17 20 C14 10 16 1 23 -6 C27 2 30 11 29 20 Z" />
        </g>
      </svg>
    </span>
  );
}
