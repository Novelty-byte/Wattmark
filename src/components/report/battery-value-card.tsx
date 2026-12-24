import React from "react";
import type { BatteryValueResult } from "@/core/types";
import { Sheet, SheetHeader, Statement, StatementRow } from "@/components/ui/sheet";
import { formatPkr } from "@/lib/format";

const years = (value: number | null) => (value === null ? "Not reached" : `${value} years`);

export function BatteryValueCard({ data }: { data: BatteryValueResult }) {
  return (
    <Sheet>
      <SheetHeader
        title="Is the battery worth it?"
        note={`${data.batteryKwh} kWh at ${formatPkr(data.batteryCostPkr)}, ${
          data.batteryCostSource === "quoted_line_item" ? "as quoted" : "at the usual market price"
        }`}
      />
      <div className="px-4 py-1.5 sm:px-5">
        <Statement>
          <StatementRow label="Payback with it" value={years(data.paybackWithBatteryYears)} />
          <StatementRow label="Payback without it" value={years(data.paybackWithoutBatteryYears)} />
          <StatementRow label="Extra saved a year" value={formatPkr(data.extraAnnualSavingsPkr)} />
          <StatementRow
            strong
            label="Battery pays for itself in"
            value={years(data.batteryOwnPaybackYears)}
          />
        </Statement>
      </div>
      <p className="border-t border-line bg-sunken px-4 py-2.5 text-[13px] leading-snug text-ink-2 sm:px-5">
        {data.unpricedBenefitNote}
      </p>
    </Sheet>
  );
}
