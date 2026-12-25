import React from "react";
import { Check, CircleHelp, X } from "lucide-react";
import type { MissingBoqSummary } from "@/core/types";
import { Sheet, SheetHeader } from "@/components/ui/sheet";
import { formatPkr } from "@/lib/format";
import { watchSeen } from "@/lib/watch-seen";

export function BoqBreakdownCard({ summary }: { summary: MissingBoqSummary }) {
  return (
    <Sheet>
      <SheetHeader
        title="Safety and hidden-cost items"
        note={`${summary.includedCount} of 6 are in the quote`}
      />
      <ul ref={watchSeen} className="divide-y divide-line text-[14px]">
        {summary.items.map((item, i) => {
          const included = item.status === "included";
          const missing = item.status === "missing";
          return (
            <li
              key={item.key}
              className="flex items-start gap-3 px-4 py-2.5 sm:px-5"
              style={{ "--d": `${200 + i * 110}ms` } as React.CSSProperties}
            >
              {included ? (
                <Check className="ink-icon mt-0.5 h-4 w-4 shrink-0 text-good" strokeWidth={2.4} />
              ) : missing ? (
                <X className="ink-icon mt-0.5 h-4 w-4 shrink-0 text-bad" strokeWidth={2.4} />
              ) : (
                <CircleHelp className="ink-icon mt-0.5 h-4 w-4 shrink-0 text-warn" strokeWidth={2} />
              )}
              <div className="min-w-0 flex-1">
                <p className="leading-snug font-medium text-ink">
                  {included ? item.label.replace(/\s*\([^)]*\)/g, "") : item.label}
                </p>
                <p className={included ? "sr-only" : "text-[13px] leading-snug text-ink-3"}>
                  {included
                    ? "In the quote"
                    : `${missing ? "Missing" : "Unclear"}${item.critical ? ", critical for safety" : ""}. Adds ${formatPkr(item.addOnMinPkr)}–${Math.round(item.addOnMaxPkr).toLocaleString("en-PK")}, ${item.confidence.toLowerCase()} confidence.`}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      {summary.missingOrUnclearCount > 0 ? (
        <p className="flex items-baseline justify-between gap-3 border-t border-line bg-sunken px-4 py-2.5 text-[14px] font-semibold text-ink sm:px-5">
          Likely extra cost
          <span className="text-right">
            {formatPkr(summary.missingMinPkr)}–
            {Math.round(summary.missingMaxPkr).toLocaleString("en-PK")}
          </span>
        </p>
      ) : null}
    </Sheet>
  );
}
