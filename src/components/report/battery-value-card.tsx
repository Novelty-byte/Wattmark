import React from "react";
import { BatteryCharging } from "lucide-react";
import type { BatteryValueResult } from "@/core/types";

function formatPkr(val: number): string {
  return `Rs ${Math.round(val).toLocaleString("en-PK")}`;
}

export function BatteryValueCard({ data }: { data: BatteryValueResult }) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
            <BatteryCharging className="h-4 w-4" strokeWidth={1.8} />
          </span>
          <div>
            <h3 className="text-[15px] font-semibold text-[var(--surface-ink)]">
              Is the battery worth it?
            </h3>
            <p className="text-xs text-[var(--foreground-muted)]">
              {data.batteryKwh} kWh · {formatPkr(data.batteryCostPkr)} (
              {data.batteryCostSource === "quoted_line_item"
                ? "quoted line item"
                : "Rs 49k/kWh benchmark"}
              )
            </p>
          </div>
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="wm-card-hover rounded-xl bg-[var(--background)] p-3.5">
          <dt className="text-[11px] text-[var(--foreground-muted)]">With battery</dt>
          <dd className="mt-1 font-mono text-lg font-semibold text-[var(--surface-ink)] tabular-nums">
            {data.paybackWithBatteryYears !== null ? `${data.paybackWithBatteryYears} yrs` : "—"}
          </dd>
        </div>
        <div className="wm-card-hover rounded-xl bg-[var(--background)] p-3.5">
          <dt className="text-[11px] text-[var(--foreground-muted)]">Without battery</dt>
          <dd className="mt-1 font-mono text-lg font-semibold text-[var(--surface-ink)] tabular-nums">
            {data.paybackWithoutBatteryYears !== null
              ? `${data.paybackWithoutBatteryYears} yrs`
              : "—"}
          </dd>
        </div>
        <div className="wm-card-hover rounded-xl bg-[var(--background)] p-3.5">
          <dt className="text-[11px] text-[var(--foreground-muted)]">Extra savings / yr</dt>
          <dd className="mt-1 font-mono text-lg font-semibold text-[var(--status-solid)] tabular-nums">
            {formatPkr(data.extraAnnualSavingsPkr)}
          </dd>
        </div>
        <div className="wm-card-hover rounded-xl bg-[var(--background)] p-3.5">
          <dt className="text-[11px] text-[var(--foreground-muted)]">Battery own payback</dt>
          <dd className="mt-1 font-mono text-lg font-semibold text-[var(--surface-ink)] tabular-nums">
            {data.batteryOwnPaybackYears !== null ? `${data.batteryOwnPaybackYears} yrs` : "—"}
          </dd>
        </div>
      </dl>

      <p className="mt-4 text-[13px] leading-relaxed text-[var(--foreground-secondary)]">
        {data.summary}
      </p>
      <p className="mt-2 text-xs text-[var(--foreground-muted)]">
        Note: {data.unpricedBenefitNote}
      </p>
    </div>
  );
}
