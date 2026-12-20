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
                className={`flex h-5 w-5 items-center justify-center rounded-full font-mono text-[11px] tabular-nums transition-[background-color,color,transform] duration-200 ${
                  isDone
                    ? "wm-pop bg-[var(--status-solid)] text-white"
                    : isCurrent
                      ? "wm-step-pulse bg-[var(--accent)] text-white"
                      : "bg-[var(--surface-subtle)] text-[var(--foreground-muted)]"
                }`}
              >
                {isDone ? <Check className="h-3 w-3" strokeWidth={2.4} /> : step.id}
              </span>
              <span
                className={`transition-colors duration-200 ${
                  isCurrent
                    ? "text-[var(--foreground)]"
                    : "text-[var(--foreground-muted)]"
                }`}
              >
                {step.label}
              </span>
            </li>
            {index < STEPS.length - 1 ? (
              <span
                aria-hidden="true"
                className="relative h-[1.5px] w-5 overflow-hidden rounded-full bg-[var(--border-strong)] sm:w-8"
              >
                <span
                  className={`absolute inset-0 origin-left bg-[var(--status-solid)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    step.id < current ? "scale-x-100" : "scale-x-0"
                  }`}
                />
              </span>
            ) : null}
          </React.Fragment>
        );
      })}
    </ol>
  );
}
