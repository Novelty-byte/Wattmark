import React from "react";
import { Check } from "lucide-react";

interface StepProgressProps {
  current: 1 | 2 | 3;
}

const STEPS = [
  { id: 1, label: "Upload" },
  { id: 2, label: "Confirm" },
  { id: 3, label: "Report" },
] as const;

export function StepProgress({ current }: StepProgressProps) {
  return (
    <ol
      aria-label="Audit progress"
      className="flex items-center gap-2 text-xs font-medium"
    >
      {STEPS.map((step, index) => {
        const isDone = step.id < current;
        const isCurrent = step.id === current;
        return (
          <React.Fragment key={step.id}>
            <li className="flex items-center gap-1.5">
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full font-mono text-[11px] tabular-nums transition-colors ${
                  isDone
                    ? "bg-[var(--status-solid)] text-white"
                    : isCurrent
                      ? "bg-[var(--accent)] text-white"
                      : "bg-[var(--surface-subtle)] text-[var(--foreground-muted)]"
                }`}
              >
                {isDone ? <Check className="h-3 w-3" strokeWidth={2.4} /> : step.id}
              </span>
              <span
                className={
                  isCurrent
                    ? "text-[var(--foreground)]"
                    : "text-[var(--foreground-muted)]"
                }
              >
                {step.label}
              </span>
            </li>
            {index < STEPS.length - 1 ? (
              <span
                aria-hidden="true"
                className={`h-[1px] w-5 sm:w-8 ${
                  step.id < current ? "bg-[var(--status-solid)]" : "bg-[var(--border-strong)]"
                }`}
              />
            ) : null}
          </React.Fragment>
        );
      })}
    </ol>
  );
}
