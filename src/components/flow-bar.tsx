import React from "react";
import { Check } from "lucide-react";
import { ScribbleLink } from "@/components/scribble-transition";

const STEPS = [
  { id: 1, label: "Upload", href: "/upload" },
  { id: 2, label: "Confirm", href: "/confirm" },
  { id: 3, label: "Report", href: "/report" },
] as const;

/** Sits under the top bar on the three working screens: where you are, and what you can do next. */
export function FlowBar({
  current,
  children,
}: {
  current: 1 | 2 | 3;
  children?: React.ReactNode;
}) {
  return (
    <div className="sticky top-[52px] z-20 border-b border-line bg-surface lg:top-[60px] print:hidden">
      <div className="wrap flex h-[52px] items-center justify-between gap-3">
        <ol aria-label="Progress" className="-ml-1.5 flex items-center gap-1 text-[13px] font-semibold sm:gap-2">
          {STEPS.map((step, index) => {
            const done = step.id < current;
            const active = step.id === current;
            return (
              <li
                key={step.id}
                aria-current={active ? "step" : undefined}
                className={`items-center gap-1 sm:gap-2 ${active ? "flex" : "hidden sm:flex"}`}
              >
                {index > 0 ? (
                  <span
                    aria-hidden="true"
                    className={`hidden h-px w-5 sm:block ${step.id <= current ? "sweep bg-good" : "bg-line-strong"}`}
                  />
                ) : null}
                {done ? (
                  <ScribbleLink
                    href={step.href}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md px-1.5 text-ink-2 hover:text-accent"
                  >
                    <Check className="ink-icon h-4 w-4 text-good" strokeWidth={2.2} />
                    {step.label}
                  </ScribbleLink>
                ) : (
                  <span
                    className={`inline-flex h-8 items-center gap-1.5 px-1.5 ${active ? "text-ink" : "text-ink-3"}`}
                  >
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full text-[12px] ${
                        active ? "pop bg-navy text-white" : "bg-ground text-ink-3"
                      }`}
                    >
                      {step.id}
                    </span>
                    {step.label}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
        <div className="flex items-center gap-2">{children}</div>
      </div>
    </div>
  );
}

export function PageTitle({ title, lead }: { title: React.ReactNode; lead?: React.ReactNode }) {
  return (
    <div>
      <h1 className="display text-[28px] text-ink sm:text-[34px]">{title}</h1>
      {lead ? (
        <p className="mt-2 max-w-[68ch] text-[15px] leading-normal text-pretty text-ink-2">{lead}</p>
      ) : null}
    </div>
  );
}
