"use client";

import Image from "next/image";
import { ScribbleLink } from "@/components/scribble-transition";

interface SiteHeaderProps {
  rightLabel?: string;
}

export function SiteHeader({ rightLabel = "CY2026 rules" }: SiteHeaderProps) {
  return (
    <header className="flex items-center justify-between border-b border-[var(--border)] pb-4">
      <ScribbleLink
        href="/"
        aria-label="Wattmark home"
        className="flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 rounded"
      >
        <Image
          src="/wattmark-logo.png"
          alt="Wattmark"
          width={142}
          height={32}
          priority
          className="h-7 w-auto object-contain"
        />
      </ScribbleLink>
      <span className="font-mono text-xs text-[var(--foreground-muted)] tabular-nums">
        {rightLabel}
      </span>
    </header>
  );
}
