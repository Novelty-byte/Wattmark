import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Audit Rules (R1–R9)",
  description:
    "The nine deterministic TypeScript checks powering every Wattmark solar quote audit and 200-unit cliff calculation.",
};

const RULES = [
  {
    id: "R1",
    title: "DC/AC sizing ratio",
    formula: "dcKw = (panelWatts × panelCount) / 1000; ratio = dcKw / inverterKw",
    thresholds: "Solid: 1.00–1.30 · Mild warning: 0.90–1.00 or 1.30–1.35 · Red flag: <0.90 or >1.35",
    why: "Spots under-paneled arrays sold as larger headline kW packages or excessive inverter clipping.",
  },
  {
    id: "R2",
    title: "Fair Rs/Watt market band",
    formula: "effectivePkrPerWatt = (totalPrice − batteryBenchmark) / (dcKw × 1000)",
    thresholds:
      "Compared to size-banded public lists (on-grid ≤/> 7 kW DC; hybrid ≤/> 8 kW DC). Red flag if >15% above high or >20% below low.",
    why: "Flags padded pricing and suspiciously cheap quotes that often hide omitted hardware or lower-grade stock.",
  },
  {
    id: "R3",
    title: "System vs. load fit (2026 Net Billing)",
    formula: "selfConsumed = min(annualGen, annualUse × daytimeFactor + batteryShift)",
    thresholds:
      "Exports credited at NAEPP Rs 8.13/kWh (CY2026). Red flag if on-grid system exports >45% of annual generation.",
    why: "Exposes oversized export-heavy systems pitched using pre-Feb 2026 1-to-1 net-metering math.",
  },
  {
    id: "R4",
    title: "Payback reality delta & battery value",
    formula: "annualSavings = billBefore − billAfter − annualMaintenance; payback = allInCost / annualSavings",
    thresholds:
      "Re-bills all 12 months with NEPRA slabs (ToU homes offset off-peak Rs 34.53). Red flag if realistic payback exceeds claimed by >1.0 year.",
    why: "Also computes payback with vs. without a battery and the battery's own payback from extra bill savings.",
  },
  {
    id: "R5",
    title: "Missing safety & hidden-cost BOQ",
    formula: "Checks dc_spd, ac_spd, earthing_pits, dc_breakers_fuses, structure_spec, green_meter_fee",
    thresholds:
      "Each missing or unclear item adds its [min, max] PKR range. Red flag if ≥2 missing or critical DC/earthing protection is absent.",
    why: "Prevents Rs 1.0–4.4 lakh post-advance surprises before the buyer signs an installer quote.",
  },
  {
    id: "R6",
    title: "Outage & technology compatibility",
    formula: "Checks systemType vs. dailyOutageHours and panelCellType vs. pricing band",
    thresholds: "Red flag if on-grid inverter quoted with ≥2 hrs/day load-shedding; flags older P-Type PERC at TOPCon pricing.",
    why: "Standard on-grid inverters shut down during grid blackouts unless paired with hybrid backup.",
  },
  {
    id: "R7",
    title: "Multi-quote normalization",
    formula: "trueAllInCost = quotedPrice + midpoint(missingBoqCost)",
    thresholds: "When 2–3 quotes are confirmed, ranks by True All-In Cost, safety items included (x/6), and 5-year net savings.",
    why: "Stops bare-bones lowball quotes from looking cheaper than complete installations.",
  },
  {
    id: "R8",
    title: "200-unit Protected cliff forensics",
    formula: "Rolling 6-month look-back: Protected only if each of prior 6 months ≤ 200 units (load < 5 kW)",
    thresholds:
      "Protected is tiered (Rs 10.54 / Rs 13.01); Unprotected reprices every unit. 200 → 201 jumps +Rs 4,298.10 in energy charges.",
    why: "Shows remaining unit headroom, daily kWh budget, and the 6-month lock window cost. Rule as of 13 Dec 2026.",
  },
  {
    id: "R9",
    title: "Capacity vs. sanctioned load (Reg 3(2))",
    formula: "Compares inverterKw and dcKw against sanctionedLoadKw",
    thresholds:
      "Red flag if inverter kW > sanctioned load; amber verify-with-DISCO if only panel kW exceeds load; cannot_check if unknown.",
    why: "Prosumer Regulations require proposed capacity not to exceed sanctioned load, avoiding DISCO rejection.",
  },
];

export default function RulesPage() {
  return (
    <div className="wm-enter space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-medium text-[var(--accent)]">
            Deterministic engine spec
          </p>
          <h2 className="mt-1 text-[24px] leading-tight font-semibold tracking-[-0.02em] text-[#04245c]">
            How Wattmark decides (R1–R9)
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-[var(--foreground-secondary)]">
            AI only reads documents and extracts verbatim snippets. Every flag, payback curve,
            BOQ add-on, and 200-unit cliff figure comes from pure TypeScript functions backed by
            unit tests.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-[8px] border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-[#157347]">
          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.8} />
          Zero AI math
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {RULES.map((rule) => (
          <article
            key={rule.id}
            className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--accent)]">
                  {rule.id}
                </span>
                <span className="font-mono text-[11px] text-[var(--foreground-muted)]">
                  Pure TS
                </span>
              </div>
              <h3 className="mt-3 text-[15px] font-semibold text-[var(--foreground)]">
                {rule.title}
              </h3>
              <p className="mt-2 rounded-lg bg-[var(--background)] px-2.5 py-2 font-mono text-[11px] leading-relaxed text-[#04245c]">
                {rule.formula}
              </p>
              <p className="mt-3 text-[13px] leading-relaxed text-[var(--foreground-secondary)]">
                {rule.thresholds}
              </p>
            </div>
            <p className="mt-4 border-t border-[var(--border)] pt-3 text-xs leading-relaxed text-[var(--foreground-muted)]">
              {rule.why}
            </p>
          </article>
        ))}
      </div>

      <aside className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-xs leading-relaxed text-[var(--foreground-secondary)]">
        <p className="font-semibold text-[var(--foreground)]">Explicit missing-input rule</p>
        <p className="mt-1">
          When any required field is unavailable (such as sanctioned load for R8/R9, or bill
          history for R4), Wattmark returns an explicit{" "}
          <code className="rounded bg-[var(--surface-subtle)] px-1 font-mono text-[11px]">
            cannot_check
          </code>{" "}
          state naming the exact missing input rather than guessing defaults.
        </p>
      </aside>
    </div>
  );
}
