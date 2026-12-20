import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { GsapPageScope } from "@/components/gsap-motion";

export const metadata: Metadata = {
  title: "Audit Rules",
  description:
    "The nine deterministic TypeScript checks powering every Wattmark solar quote audit and 200-unit cliff calculation.",
};

const RULES = [
  {
    id: "R1",
    title: "DC/AC sizing ratio",
    formula: "dcKw = (panelWatts × panelCount) / 1000; ratio = dcKw / inverterKw",
    thresholds:
      "Solid 1.00–1.30 · Warning 0.90–1.00 or 1.30–1.35 · Red flag <0.90 or >1.35",
    why: "Catches under-paneled arrays sold as larger headline kW packages or excessive inverter clipping.",
  },
  {
    id: "R2",
    title: "Fair Rs/Watt market band",
    formula: "effectivePkrPerWatt = (totalPrice − batteryBenchmark) / (dcKw × 1000)",
    thresholds:
      "Size-banded public lists (on-grid ≤/> 7 kW DC; hybrid ≤/> 8 kW DC). Flags >15% above high or >20% below low.",
    why: "Spots padded pricing and suspiciously cheap quotes that often omit hardware or use lower-grade stock.",
  },
  {
    id: "R3",
    title: "System vs. load fit (2026 Net Billing)",
    formula: "selfConsumed = min(annualGen, annualUse × daytimeFactor + batteryShift)",
    thresholds:
      "Exports credited at NAEPP Rs 8.13/kWh (CY2026). Flags on-grid quotes exporting >45% of annual generation.",
    why: "Exposes oversized export-heavy systems pitched using pre-Feb 2026 1-to-1 net-metering math.",
  },
  {
    id: "R4",
    title: "Payback reality delta & battery value",
    formula: "annualSavings = billBefore − billAfter − annualMaintenance",
    thresholds:
      "Re-bills all 12 months with NEPRA slabs (ToU offsets Rs 34.53 off-peak). Flags realistic payback >1.0 yr slower than claimed.",
    why: "Also computes payback with vs. without a battery and the battery's own payback from extra bill savings.",
  },
  {
    id: "R5",
    title: "Missing safety & hidden-cost BOQ",
    formula: "dc_spd · ac_spd · earthing_pits · dc_breakers_fuses · structure_spec · green_meter_fee",
    thresholds:
      "Adds each missing item's [min, max] PKR range. Flags if ≥2 missing or critical DC/earthing protection is absent.",
    why: "Prevents Rs 1.0–4.4 lakh post-advance surprises before the buyer signs an installer quote.",
  },
  {
    id: "R6",
    title: "Outage & technology compatibility",
    formula: "systemType vs. dailyOutageHours · panelCellType vs. price band",
    thresholds:
      "Flags on-grid inverter quoted with ≥2 hrs/day load-shedding; flags P-Type PERC priced like TOPCon.",
    why: "Standard on-grid inverters shut down during grid blackouts unless paired with hybrid backup.",
  },
  {
    id: "R7",
    title: "Multi-quote normalization",
    formula: "trueAllInCost = quotedPrice + midpoint(missingBoqCost)",
    thresholds:
      "Ranks 2–3 quotes by True All-In Cost, safety items included (x/6), and 5-year net savings.",
    why: "Stops bare-bones lowball quotes from looking cheaper than complete installations.",
  },
  {
    id: "R8",
    title: "200-unit Protected cliff forensics",
    formula: "Rolling 6-month look-back: each of prior 6 months ≤ 200 units (load < 5 kW)",
    thresholds:
      "Protected is tiered (Rs 10.54 / Rs 13.01); Unprotected reprices every unit (+Rs 4,298.10 at 200 → 201).",
    why: "Outputs unit headroom, daily kWh budget, and 6-month lock window cost. Rule as of 13 Dec 2026.",
  },
  {
    id: "R9",
    title: "Capacity vs. sanctioned load (Reg 3(2))",
    formula: "Compare inverterKw and dcKw against sanctionedLoadKw",
    thresholds:
      "Red flag if inverter kW > load; amber verify-with-DISCO if only panels exceed load; cannot_check if missing.",
    why: "Prosumer Regulations require proposed capacity not to exceed sanctioned load, avoiding DISCO rejection.",
  },
];

export default function RulesPage() {
  return (
    <GsapPageScope className="space-y-8">
      <div
        data-gsap="hero"
        className="flex flex-col gap-4 border-b border-[var(--border)] pb-6 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <h1 className="text-[28px] leading-[1.15] font-semibold tracking-[-0.024em] text-[var(--surface-ink)]">
            Deterministic audit rules
          </h1>
          <p className="mt-1.5 max-w-[65ch] text-[14px] leading-relaxed text-[var(--foreground-secondary)]">
            AI only reads documents and extracts verbatim snippets. Every flag, payback curve,
            BOQ add-on, and 200-unit cliff figure comes from pure TypeScript functions backed by
            unit tests.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--status-solid-bg)] px-3 py-1.5 text-xs font-medium text-[var(--status-solid)]">
          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.8} />
          Zero AI math
        </span>
      </div>

      {/* Crisp hairline ledger instead of a 3x3 card wall */}
      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <ul className="divide-y divide-[var(--border)]">
          {RULES.map((rule) => (
            <li
              key={rule.id}
              data-gsap="reveal"
              className="wm-row-hover grid gap-3 px-5 py-5 hover:bg-[var(--background)]/70 sm:px-6 lg:grid-cols-12 lg:items-start lg:gap-6"
            >
              <div className="flex items-start gap-3 lg:col-span-4">
                <span className="mt-0.5 inline-flex h-6 min-w-[34px] items-center justify-center rounded-md bg-[var(--accent-soft)] px-1.5 font-mono text-xs font-semibold text-[var(--accent)]">
                  {rule.id}
                </span>
                <div>
                  <h2 className="text-[15px] font-semibold text-[var(--surface-ink)]">
                    {rule.title}
                  </h2>
                  <p className="mt-1 text-[13px] leading-relaxed text-[var(--foreground-secondary)]">
                    {rule.why}
                  </p>
                </div>
              </div>

              <div className="lg:col-span-4">
                <code className="block rounded-lg bg-[var(--background)] px-3 py-2 font-mono text-[11.5px] leading-relaxed text-[var(--surface-ink)]">
                  {rule.formula}
                </code>
              </div>

              <p className="text-[13px] leading-relaxed text-[var(--foreground-secondary)] lg:col-span-4">
                {rule.thresholds}
              </p>
            </li>
          ))}
        </ul>
      </div>

      <p
        data-gsap="reveal"
        className="max-w-[75ch] text-[13px] leading-relaxed text-[var(--foreground-muted)]"
      >
        When any required input is unavailable (such as sanctioned load for R8/R9, or bill
        history for R4), Wattmark returns an explicit{" "}
        <code className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[12px] text-[var(--surface-ink)]">
          cannot_check
        </code>{" "}
        state naming the missing field rather than fabricating defaults.
      </p>
    </GsapPageScope>
  );
}
