import React from "react";
import type { QuoteComparisonResult } from "@/core/types";

function formatPkr(val: number | null): string {
  if (val === null) return "—";
  return `Rs ${Math.round(val).toLocaleString("en-PK")}`;
}

export function MultiQuoteShowdown({
  comparison,
  selectedQuoteId,
  onSelectQuote,
}: {
  comparison: QuoteComparisonResult;
  selectedQuoteId: string;
  onSelectQuote: (id: string) => void;
}) {
  if (comparison.rankings.length < 2) return null;

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
      <div className="border-b border-[var(--border)] px-5 py-4">
        <h3 className="text-[15px] font-semibold text-[var(--surface-ink)]">
          Normalized multi-quote showdown (R7)
        </h3>
        <p className="mt-0.5 text-xs text-[var(--foreground-secondary)]">
          {comparison.rule.summary}
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[var(--background)] text-xs text-[var(--foreground-muted)]">
            <tr>
              <th className="px-5 py-2.5 font-medium">Quote</th>
              <th className="px-4 py-2.5 text-right font-medium">Headline</th>
              <th className="px-4 py-2.5 text-right font-medium">True All-In (mid)</th>
              <th className="px-4 py-2.5 text-right font-medium">Safety BOQ</th>
              <th className="px-4 py-2.5 text-right font-medium">Payback</th>
              <th className="px-5 py-2.5 text-right font-medium">5-yr net</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)] text-[13px] tabular-nums">
            {comparison.rankings.map((row) => {
              const active = row.quoteId === selectedQuoteId;
              return (
                <tr
                  key={row.quoteId}
                  onClick={() => onSelectQuote(row.quoteId)}
                  className={`wm-row-hover cursor-pointer ${
                    active
                      ? "bg-[var(--accent-soft)]/70 shadow-[inset_3px_0_0_var(--accent)]"
                      : "hover:bg-[var(--background)]"
                  }`}
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex h-5 w-5 items-center justify-center rounded-full font-mono text-[11px] font-semibold ${
                          row.rank === 1
                            ? "bg-[var(--status-solid)] text-white"
                            : "bg-[var(--surface-subtle)] text-[var(--foreground-secondary)]"
                        }`}
                      >
                        {row.rank}
                      </span>
                      <span className="font-medium text-[var(--surface-ink)]">
                        {row.label}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[var(--foreground-secondary)]">
                    {formatPkr(row.quotedPricePkr)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-medium text-[var(--surface-ink)]">
                    {formatPkr(row.trueAllInCostMidpointPkr)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[var(--foreground-secondary)]">
                    {row.safetyScore}/{row.safetyTotal}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[var(--surface-ink)]">
                    {row.realisticPaybackYears !== null
                      ? `${row.realisticPaybackYears} yrs`
                      : "—"}
                  </td>
                  <td
                    className={`px-5 py-3 text-right font-mono font-medium ${
                      (row.fiveYearNetSavingsPkr ?? 0) >= 0
                        ? "text-[var(--status-solid)]"
                        : "text-[var(--status-red)]"
                    }`}
                  >
                    {formatPkr(row.fiveYearNetSavingsPkr)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
