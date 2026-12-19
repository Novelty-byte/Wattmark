"use client";

import {
  ArrowRight,
  BookOpen,
  FileSearch,
  FileText,
  ReceiptText,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useScribbleRouter, ScribbleLink } from "@/components/scribble-transition";
import { useAuditStore } from "@/lib/audit-store";
import { Button } from "@/components/ui/button";
import tariffs from "@/data/tariffs.json";
import marketBands from "@/data/market_bands.json";
import cityYields from "@/data/city_yields.json";

const exportRate = tariffs.prosumerNetBilling.nappExportRatePkrPerKwh;
const offPeakRate = tariffs.domesticSanctionedLoad5kwAndAbove.offPeakRatePkrPerKwh;
const protected200 = tariffs.workedExamples.find((w) => w.id === "protected_200")?.energyPkr ?? 2355;
const unprotected201 = tariffs.workedExamples.find((w) => w.id === "unprotected_201")?.energyPkr ?? 6653.1;
const cliffJump = Math.round(unprotected201 - protected200);
const minYield = Math.min(...cityYields.cities.map((c) => c.annualKwhPerKwp));
const maxYield = Math.max(...cityYields.cities.map((c) => c.annualKwhPerKwp));
const missingMinLakh = (marketBands.typicalMissingAddOnTotalPkr.allSixMissingMin / 100000).toFixed(1);
const missingMaxLakh = (marketBands.typicalMissingAddOnTotalPkr.allSixMissingMax / 100000).toFixed(1);

const SAMPLE_CASES = [
  {
    id: "case-a",
    tag: "Quote A · Red flags",
    tagClass: "bg-red-50 text-[#b42318] border-red-200",
    title: "10.03 kW On-Grid (P-Type)",
    price: "Rs 1,060,000",
    summary: "Claims 2-year payback. Omits SPDs, earthing, DC breakers & structure spec.",
    href: "/upload?mode=solar_audit&sample=case-a-pdf",
    mode: "solar_audit" as const,
  },
  {
    id: "case-b",
    tag: "Quote B · Clean hybrid",
    tagClass: "bg-emerald-50 text-[#157347] border-emerald-200",
    title: "6.0 kW Hybrid + 5.12 kWh",
    price: "Rs 1,150,000",
    summary: "N-Type TOPCon with all 6 safety BOQ items itemized for comparison.",
    href: "/upload?mode=solar_audit&sample=case-b-pdf",
    mode: "solar_audit" as const,
  },
  {
    id: "case-c",
    tag: "Bill C · Cliff alert",
    tagClass: "bg-amber-50 text-[#a16207] border-amber-200",
    title: "194 units · Protected (3 kW)",
    price: "Rs 4,160.37 bill",
    summary: "12-month history peaks at 199 units — only 6 units below the 6-month lock.",
    href: "/upload?mode=cliff_shield&sample=case-c-png",
    mode: "cliff_shield" as const,
  },
];

export default function HomePage() {
  const { push } = useScribbleRouter();
  const { setMode, quotes, bill } = useAuditStore();
  const docsLoaded = quotes.length + (bill ? 1 : 0);

  const openMode = (nextMode: "solar_audit" | "cliff_shield", sample?: string) => {
    setMode(nextMode);
    const params = new URLSearchParams({ mode: nextMode });
    if (sample) params.set("sample", sample);
    push(`/upload?${params.toString()}`);
  };

  return (
    <div className="wm-enter space-y-8">
      {/* Asymmetric Hero Workspace Band */}
      <section className="grid gap-6 lg:grid-cols-12 lg:items-stretch">
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 lg:col-span-7 lg:p-8">
          <div>
            <p className="font-mono text-xs font-medium text-[var(--accent)]">
              Pakistan CY2026 · NEPRA Prosumer Regulations
            </p>
            <h2 className="mt-3 text-[28px] leading-[1.12] font-semibold tracking-[-0.025em] text-[#04245c] sm:text-[34px]">
              A second opinion on any solar quote
            </h2>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[var(--foreground-secondary)]">
              Read your WhatsApp quote PDF and real DISCO or K-Electric bill side by side.
              Wattmark checks missing safety gear, Feb 2026 net-billing payback, battery value,
              and the 200-unit protected electricity cliff.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-[var(--foreground)]">
              <ShieldCheck className="h-4 w-4 text-[#157347]" strokeWidth={1.8} />
              No name, no phone number, no installer calls.
            </p>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button type="button" size="lg" onClick={() => openMode("solar_audit")}>
              <FileSearch className="h-4 w-4" strokeWidth={1.8} />
              Audit a solar quote
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => openMode("cliff_shield")}
            >
              <ShieldAlert className="h-4 w-4" strokeWidth={1.7} />
              Check 200-unit cliff
            </Button>
          </div>
        </div>

        {/* Verified CY2026 Market & Tariff Snapshot */}
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
            <h3 className="text-sm font-semibold text-[var(--foreground)]">
              CY2026 reference benchmarks
            </h3>
            <ScribbleLink
              href="/rates"
              className="text-xs font-medium text-[var(--accent)] hover:underline"
            >
              All rates
            </ScribbleLink>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-5">
            <div>
              <dt className="text-xs text-[var(--foreground-muted)]">NAEPP export credit</dt>
              <dd className="mt-1 font-mono text-[22px] font-semibold tracking-tight text-[#04245c] tabular-nums">
                Rs {exportRate.toFixed(2)}
              </dd>
              <p className="text-[11px] text-[var(--foreground-muted)]">per kWh exported</p>
            </div>
            <div>
              <dt className="text-xs text-[var(--foreground-muted)]">ToU off-peak base</dt>
              <dd className="mt-1 font-mono text-[22px] font-semibold tracking-tight text-[#04245c] tabular-nums">
                Rs {offPeakRate.toFixed(2)}
              </dd>
              <p className="text-[11px] text-[var(--foreground-muted)]">daytime import rate</p>
            </div>
            <div>
              <dt className="text-xs text-[var(--foreground-muted)]">200 → 201 cliff jump</dt>
              <dd className="mt-1 font-mono text-[22px] font-semibold tracking-tight text-[#b42318] tabular-nums">
                +Rs {cliffJump.toLocaleString("en-PK")}
              </dd>
              <p className="text-[11px] text-[var(--foreground-muted)]">energy charge in 1 mo</p>
            </div>
            <div>
              <dt className="text-xs text-[var(--foreground-muted)]">All 6 BOQ items</dt>
              <dd className="mt-1 font-mono text-[22px] font-semibold tracking-tight text-[var(--foreground)] tabular-nums">
                {missingMinLakh}–{missingMaxLakh}L
              </dd>
              <p className="text-[11px] text-[var(--foreground-muted)]">PKR hidden add-on</p>
            </div>
          </dl>

          <p className="mt-5 border-t border-[var(--border)] pt-3 text-[11px] text-[var(--foreground-muted)] tabular-nums">
            Solar yield range across 7 cities: {minYield.toLocaleString("en-PK")}–
            {maxYield.toLocaleString("en-PK")} kWh/kWp/yr (PVGIS).
          </p>
        </div>
      </section>

      {/* Active Session Banner (only when user has docs loaded) */}
      {docsLoaded > 0 ? (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--accent)]/25 bg-[var(--accent-soft)] px-5 py-4">
          <div>
            <p className="text-sm font-medium text-[#04245c]">
              Active session in browser memory
            </p>
            <p className="font-mono text-xs text-[var(--foreground-secondary)] tabular-nums">
              {quotes.length} quote(s) · {bill ? "1 bill attached" : "no bill yet"}
            </p>
          </div>
          <Button type="button" size="sm" onClick={() => push("/confirm")}>
            Open Confirm desk
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} />
          </Button>
        </section>
      ) : null}

      {/* Sample Cases Library */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-[var(--foreground)]">
              Try a sample document
            </h3>
            <p className="mt-0.5 text-sm text-[var(--foreground-secondary)]">
              Test the full PDF rendering and Gemini Vision read without uploading personal files.
            </p>
          </div>
          <ScribbleLink
            href="/rules"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--foreground-secondary)] hover:text-[var(--accent)]"
          >
            <BookOpen className="h-3.5 w-3.5" strokeWidth={1.7} />
            Inspect R1–R9 formulas
          </ScribbleLink>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {SAMPLE_CASES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => {
                setMode(sample.mode);
                push(sample.href);
              }}
              className="group flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 text-left transition-[border-color,transform] hover:-translate-y-0.5 hover:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded border px-2 py-0.5 text-[11px] font-medium ${sample.tagClass}`}
                  >
                    {sample.tag}
                  </span>
                  {sample.mode === "solar_audit" ? (
                    <FileText
                      className="h-4 w-4 text-[var(--foreground-muted)]"
                      strokeWidth={1.6}
                    />
                  ) : (
                    <ReceiptText
                      className="h-4 w-4 text-[var(--foreground-muted)]"
                      strokeWidth={1.6}
                    />
                  )}
                </div>
                <h4 className="mt-3 text-[15px] font-semibold text-[var(--foreground)]">
                  {sample.title}
                </h4>
                <p className="mt-0.5 font-mono text-xs text-[var(--accent)] tabular-nums">
                  {sample.price}
                </p>
                <p className="mt-2 text-[13px] leading-relaxed text-[var(--foreground-secondary)]">
                  {sample.summary}
                </p>
              </div>
              <div className="mt-4 flex items-center gap-1.5 text-xs font-medium text-[var(--foreground)] group-hover:text-[var(--accent)]">
                <span>Load sample</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  strokeWidth={1.8}
                />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Workflow Strip */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <h3 className="text-sm font-semibold text-[var(--foreground)]">
          How Wattmark audits work
        </h3>
        <div className="mt-4 grid gap-5 sm:grid-cols-3">
          <div>
            <span className="font-mono text-xs font-medium text-[var(--accent)]">01 · Read</span>
            <p className="mt-1 text-sm font-medium text-[var(--foreground)]">
              On-device PDF &amp; photo prep
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--foreground-secondary)]">
              Quotes convert to images in your browser (max 4 pages, ~1,568 px). Gemini only reads
              visible non-PII text and quotes it verbatim.
            </p>
          </div>
          <div>
            <span className="font-mono text-xs font-medium text-[var(--accent)]">02 · Verify</span>
            <p className="mt-1 text-sm font-medium text-[var(--foreground)]">
              Mandatory human confirm desk
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--foreground-secondary)]">
              Every field sits beside its verbatim quote snippet. Missing or unclear specs are
              flagged amber before anything runs.
            </p>
          </div>
          <div>
            <span className="font-mono text-xs font-medium text-[var(--accent)]">03 · Decide</span>
            <p className="mt-1 text-sm font-medium text-[var(--foreground)]">
              Deterministic rules (R1–R9)
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--foreground-secondary)]">
              Pure TypeScript calculates sizing, Rs/W bands, 2026 net-billing payback, missing BOQ
              costs, and 200-unit cliff headroom.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
