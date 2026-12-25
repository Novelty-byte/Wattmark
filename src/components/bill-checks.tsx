import React from "react";
import { Check } from "lucide-react";
import { Seen } from "@/components/seen";
import { REAL_BILL_CHECKS } from "@/core";
import { formatAmount } from "@/lib/format";

/** Every real bill the engine has been tested on: what the paper says against what we calculate. */
export function BillChecks() {
  return (
    <table className="w-full text-left text-[14px]">
      <thead className="bg-sunken text-[13px] text-ink-3">
        <tr className="border-b border-line">
          <th className="px-4 py-2 font-medium sm:px-5">K-Electric bill</th>
          <th className="px-2 py-2 text-right font-medium">Printed</th>
          <th className="py-2 pr-4 pl-2 text-right font-medium sm:pr-2">Wattmark</th>
          <th className="hidden px-4 py-2 text-right font-medium sm:table-cell sm:px-5">Difference</th>
        </tr>
      </thead>
      <Seen as="tbody" className="divide-y divide-line">
        {REAL_BILL_CHECKS.map((bill, i) => (
          <tr key={bill.id} className="transition-colors duration-150 hover:bg-sunken">
            <th scope="row" className="px-4 py-2.5 font-semibold sm:px-5">
              {bill.units} units
              <span className="block text-[13px] font-normal text-ink-3 sm:ml-2 sm:inline">
                {bill.status}, {bill.month}
              </span>
            </th>
            <td className="px-2 py-2.5 text-right">{formatAmount(bill.printedPkr)}</td>
            <td className="py-2.5 pr-4 pl-2 text-right sm:pr-2">{formatAmount(bill.computedPkr)}</td>
            <td className="hidden px-4 py-2.5 text-right font-semibold text-good sm:table-cell sm:px-5">
              <Check
                aria-hidden="true"
                className="ink-icon mr-1 inline-block h-4 w-4 align-[-3px]"
                style={{ "--d": `${200 + i * 160}ms` } as React.CSSProperties}
                strokeWidth={2.6}
              />
              {formatAmount(Math.abs(bill.printedPkr - bill.computedPkr))}
            </td>
          </tr>
        ))}
      </Seen>
    </table>
  );
}
