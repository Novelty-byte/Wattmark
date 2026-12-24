import React from "react";
import type { QuoteComparisonResult } from "@/core/types";
import { Sheet, SheetHeader } from "@/components/ui/sheet";
import { formatPkr } from "@/lib/format";

const money = (value: number | null) => (value === null ? "Not known" : formatPkr(value));

/** Quotes ranked on the same basis. The table is also how you choose which quote to read about. */
export function MultiQuoteShowdown({
  comparison,
  selectedQuoteId,
  onSelectQuote,
}: {
  comparison: QuoteComparisonResult;
  selectedQuoteId: string;
  onSelectQuote: (id: string) => void;
}) {
  return (
    <Sheet>
      <SheetHeader
        title="Quotes on the same footing"
        note="Ranked on all-in cost, safety items and five-year result. Choose one to read its report."
      />
      <div className="overflow-x-auto">
        <table className="w-full text-left whitespace-nowrap sm:min-w-[720px] text-[14px]">
          <thead className="bg-sunken text-[13px] text-ink-3">
            <tr className="border-b border-line">
              <th className="px-4 py-2 font-medium sm:px-5">Quote</th>
              <th className="hidden px-3 py-2 text-right font-medium sm:table-cell">Quoted</th>
              <th className="px-3 py-2 text-right font-medium">All-in cost</th>
              <th className="hidden px-3 py-2 text-right font-medium sm:table-cell">Safety items</th>
              <th className="py-2 pr-4 pl-3 text-right font-medium sm:pr-3">Payback</th>
              <th className="hidden px-5 py-2 text-right font-medium sm:table-cell">After 5 years</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {comparison.rankings.map((row) => {
              const active = row.quoteId === selectedQuoteId;
              return (
                <tr
                  key={row.quoteId}
                  className={`transition-colors duration-150 ${active ? "bg-accent-soft" : "hover:bg-sunken"}`}
                >
                  <th scope="row" className="p-0 font-semibold">
                    <label className="flex cursor-pointer items-center gap-3 px-4 py-3 whitespace-normal sm:px-5">
                      <input
                        type="radio"
                        name="quote"
                        checked={active}
                        onChange={() => onSelectQuote(row.quoteId)}
                        className="h-4 w-4 accent-[var(--accent)]"
                      />
                      {row.rank}. {row.label}
                    </label>
                  </th>
                  <td className="hidden px-3 py-3 text-right text-ink-2 sm:table-cell">{money(row.quotedPricePkr)}</td>
                  <td className="px-3 py-3 text-right font-semibold">
                    {money(row.trueAllInCostMidpointPkr)}
                  </td>
                  <td className="hidden px-3 py-3 text-right sm:table-cell">
                    {row.safetyScore} of {row.safetyTotal}
                  </td>
                  <td className="py-3 pr-4 pl-3 text-right sm:pr-3">
                    {row.realisticPaybackYears !== null
                      ? `${row.realisticPaybackYears} years`
                      : "Not known"}
                  </td>
                  <td
                    className={`hidden px-5 py-3 text-right font-semibold sm:table-cell ${
                      (row.fiveYearNetSavingsPkr ?? 0) < 0 ? "text-bad" : "text-good"
                    }`}
                  >
                    {row.fiveYearNetSavingsPkr === null
                      ? "Not known"
                      : `${row.fiveYearNetSavingsPkr < 0 ? "−" : "+"}${formatPkr(Math.abs(row.fiveYearNetSavingsPkr))}`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Sheet>
  );
}
