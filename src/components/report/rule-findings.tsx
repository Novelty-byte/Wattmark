import React from "react";
import { Check, CircleHelp, TriangleAlert, X } from "lucide-react";
import type { RuleResult } from "@/core/types";
import { Sheet, SheetHeader, Tag } from "@/components/ui/sheet";
import { watchSeen } from "@/lib/watch-seen";

function describe(rule: RuleResult) {
  if (rule.state === "red_flag") {
    return rule.tone === "amber"
      ? { order: 1, tone: "warn" as const, label: "Watch", icon: TriangleAlert }
      : { order: 0, tone: "bad" as const, label: "Red flag", icon: X };
  }
  if (rule.state === "cannot_check") {
    return rule.tone === "amber"
      ? { order: 2, tone: "warn" as const, label: "Ask your DISCO", icon: CircleHelp }
      : { order: 3, tone: "neutral" as const, label: "Cannot check", icon: CircleHelp };
  }
  if (rule.tone === "amber") {
    return { order: 1, tone: "warn" as const, label: "Mild warning", icon: TriangleAlert };
  }
  return rule.tone === "muted"
    ? { order: 5, tone: "neutral" as const, label: "Not relevant", icon: Check }
    : { order: 4, tone: "good" as const, label: "Looks solid", icon: Check };
}

/** Every check that ran, worst first. */
export function RuleFindings({ rules }: { rules: RuleResult[] }) {
  const sorted = rules
    .map((rule) => ({ rule, status: describe(rule) }))
    .sort((a, b) => a.status.order - b.status.order);

  return (
    <Sheet>
      <SheetHeader title="What each check found" note="Worst first" />
      <ul className="divide-y divide-line">
        {sorted.map(({ rule, status }, i) => {
          const flagged = status.tone === "bad";
          const Icon = status.icon;
          return (
            <li
              key={rule.id}
              ref={watchSeen}
              className="grid gap-x-5 gap-y-1.5 px-4 py-3 sm:grid-cols-[118px_minmax(0,1fr)] sm:px-5"
            >
              <div style={{ "--d": `${150 + Math.min(i, 5) * 110}ms` } as React.CSSProperties}>
                <span className={flagged ? "stamp rounded-md outline-[1.5px] -outline-offset-1 outline-bad" : "inline-flex"}>
                  <Tag tone={status.tone}>
                    <Icon className={`h-3.5 w-3.5 ${flagged ? "" : "ink-icon"}`} strokeWidth={2.4} />
                    {status.label}
                  </Tag>
                </span>
              </div>
              <div>
                <h3 className="text-[14px] leading-6 font-semibold text-ink">
                  {rule.title}
                  <span className="ml-2 font-normal text-ink-3">{rule.id}</span>
                </h3>
                <p className="text-[14px] leading-snug text-ink-2">{rule.summary}</p>
                <p className="mt-1 text-[13px] leading-snug text-ink-3">
                  This quote: <span className="font-medium text-ink">{rule.quoteValue}</span>
                  <span className="mx-2 text-line-strong">/</span>
                  Expected: {rule.benchmarkValue}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
