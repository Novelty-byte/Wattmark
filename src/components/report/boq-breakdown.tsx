import React from "react";
import { AlertCircle, CheckCircle2, HelpCircle } from "lucide-react";
import type { MissingBoqSummary } from "@/core/types";

function formatPkr(val: number): string {
  return `Rs ${Math.round(val).toLocaleString("en-PK")}`;
}

export function BoqBreakdownCard({
  summary,
  quotedPricePkr,
}: {
  summary: MissingBoqSummary;
  quotedPricePkr: number | null;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
        <div>
          <h3 className="text-[15px] font-semibold text-[var(--surface-ink)]">
            Mandatory safety &amp; hidden-cost BOQ (R5)
          </h3>
          <p className="mt-0.5 text-xs text-[var(--foreground-secondary)]">
            {summary.includedCount}/6 items included ·{" "}
            {summary.missingOrUnclearCount > 0
              ? `est. +${formatPkr(summary.missingMinPkr)}–${formatPkr(summary.missingMaxPkr)} add-on`
              : "no missing-item add-on estimated"}
          </p>
        </div>
        {summary.trueAllInCostMinPkr !== null && summary.trueAllInCostMaxPkr !== null ? (
          <div className="text-right">
            <p className="text-[11px] text-[var(--foreground-muted)]">True All-In Cost</p>
            <p className="font-mono text-sm font-semibold text-[var(--surface-ink)] tabular-nums">
              {formatPkr(summary.trueAllInCostMinPkr)}
              {summary.missingMaxPkr > 0
                ? ` – ${formatPkr(summary.trueAllInCostMaxPkr)}`
                : ""}
            </p>
          </div>
        ) : null}
      </div>

      <ul className="divide-y divide-[var(--border)]">
        {summary.items.map((item) => {
          const isIncluded = item.status === "included";
          const isMissing = item.status === "missing";
          return (
            <li
              key={item.key}
              className="wm-row-hover flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-[13px] hover:bg-[var(--background)]/70"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                {isIncluded ? (
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-[var(--status-solid)]"
                    strokeWidth={1.8}
                  />
                ) : isMissing ? (
                  <AlertCircle
                    className="h-4 w-4 shrink-0 text-[var(--status-red)]"
                    strokeWidth={1.8}
                  />
                ) : (
                  <HelpCircle
                    className="h-4 w-4 shrink-0 text-[var(--status-amber)]"
                    strokeWidth={1.8}
                  />
                )}
                <div className="min-w-0">
                  <p className="font-medium text-[var(--surface-ink)]">
                    {item.label}
                    {item.critical && !isIncluded ? (
                      <span className="ml-2 rounded bg-[var(--status-red-bg)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--status-red)]">
                        Critical
                      </span>
                    ) : null}
                  </p>
                  <p className="text-[11px] text-[var(--foreground-muted)]">
                    Confidence: {item.confidence}
                  </p>
                </div>
              </div>

              <div className="text-right font-mono text-xs tabular-nums">
                {isIncluded ? (
                  <span className="text-[var(--status-solid)]">Included</span>
                ) : (
                  <span className={isMissing ? "text-[var(--status-red)]" : "text-[var(--status-amber)]"}>
                    +{formatPkr(item.addOnMinPkr)}–{formatPkr(item.addOnMaxPkr)}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {quotedPricePkr !== null && summary.missingOrUnclearCount > 0 ? (
        <div className="border-t border-[var(--border)] bg-[var(--background)] px-5 py-3 text-xs text-[var(--foreground-secondary)] tabular-nums">
          Quoted headline {formatPkr(quotedPricePkr)} + missing items midpoint{" "}
          {formatPkr(summary.missingMidpointPkr)} ={" "}
          <span className="font-mono font-semibold text-[var(--surface-ink)]">
            {formatPkr(summary.trueAllInCostMidpointPkr ?? quotedPricePkr)}
          </span>{" "}
          true all-in estimate.
        </div>
      ) : null}
    </div>
  );
}
