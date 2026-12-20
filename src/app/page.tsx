"use client";

import {
  ArrowRight,
  ArrowUpRight,
  FileSearch,
  FileText,
  ReceiptText,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { GsapPageScope } from "@/components/gsap-motion";
import { CliffNetBillingInstrument } from "@/components/cliff-netbilling-instrument";
import { useScribbleRouter, ScribbleLink } from "@/components/scribble-transition";
import { useAuditStore } from "@/lib/audit-store";
import { Button } from "@/components/ui/button";
import marketBands from "@/data/market_bands.json";
import cityYields from "@/data/city_yields.json";

const missingMinLakh = (
  marketBands.typicalMissingAddOnTotalPkr.allSixMissingMin / 100000
).toFixed(1);
const missingMaxLakh = (
  marketBands.typicalMissingAddOnTotalPkr.allSixMissingMax / 100000
).toFixed(1);
const minYield = Math.min(...cityYields.cities.map((c) => c.annualKwhPerKwp));
const maxYield = Math.max(...cityYields.cities.map((c) => c.annualKwhPerKwp));

const SAMPLE_CASES = [
  {
    id: "case-a",
    tag: "Red flags",
    tagColor: "text-[var(--status-red)] bg-[var(--status-red-bg)]",
    title: "10.03 kW on-grid quote",
    subline: "P-Type panels · claims 2-year payback",
    figure: "Rs 1,060,000",
    detail: "Omits DC/AC SPDs, earthing pits, DC breakers & structure spec.",
    href: "/upload?mode=solar_audit&sample=case-a-pdf",
    mode: "solar_audit" as const,
  },
  {
    id: "case-b",
    tag: "Clean hybrid",
    tagColor: "text-[var(--status-solid)] bg-[var(--status-solid-bg)]",
    title: "6.0 kW hybrid + 5.12 kWh",
    subline: "N-Type TOPCon · all 6 BOQ items listed",
    figure: "Rs 1,150,000",
    detail: "Battery line item priced separately to run the battery payback check.",
    href: "/upload?mode=solar_audit&sample=case-b-pdf",
    mode: "solar_audit" as const,
  },
  {
    id: "case-c",
    tag: "Cliff alert",
    tagColor: "text-[var(--status-amber)] bg-[var(--status-amber-bg)]",
    title: "194 units protected bill",
    subline: "3 kW sanctioned load · 12-month table",
    figure: "Rs 4,160.37",
    detail: "Peaked at 199 units — only 6 units below the 6-month lock window.",
    href: "/upload?mode=cliff_shield&sample=case-c-png",
    mode: "cliff_shield" as const,
  },
];

const WORKFLOW_STEPS = [
  {
    id: "read",
    title: "Read documents on-device",
    body: "WhatsApp PDFs convert to images in your browser (first 4 pages). Gemini reads visible non-PII specs and returns verbatim quotes.",
  },
  {
    id: "verify",
    title: "Confirm every extracted field",
    body: "Nothing calculates until you review the highlighted amber values side by side against the document image.",
  },
  {
    id: "decide",
    title: "Audit with deterministic code",
    body: "Pure TypeScript checks R1–R9: DC/AC ratio, market band, net-billing payback, missing BOQ add-ons, and 200-unit cliff math.",
  },
];

export default function HomePage() {
  const { push } = useScribbleRouter();
  const {
    setMode,
    quotes,
    bill,
    loadInstantQuotesComparison,
    loadInstantCaseCBill,
  } = useAuditStore();
  const docsLoaded = quotes.length + (bill ? 1 : 0);

  const openMode = (nextMode: "solar_audit" | "cliff_shield", sample?: string) => {
    setMode(nextMode);
    const params = new URLSearchParams({ mode: nextMode });
    if (sample) params.set("sample", sample);
    push(`/upload?${params.toString()}`);
  };

  return (
    <GsapPageScope className="space-y-12 lg:space-y-16">
      {/* Asymmetric Split Hero: Plain voice on left, live Wattmark instrument on right */}
      <section className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
        <div className="space-y-6 lg:col-span-6">
          <h1
            data-gsap="hero"
            className="max-w-[14ch] text-[36px] leading-[1.06] font-semibold tracking-[-0.028em] text-[var(--surface-ink)] sm:text-[46px]"
          >
            A second opinion on any solar quote
          </h1>

          <p
            data-gsap="hero"
            className="max-w-[46ch] text-[16px] leading-[1.6] text-[var(--foreground-secondary)]"
          >
            Upload the quote an installer sent you and your real DISCO or K-Electric bill.
            Wattmark audits missing safety hardware, Feb 2026 net-billing payback, battery
            value, and the 200-unit protected cliff.
          </p>

          <div
            data-gsap="hero"
            className="flex flex-wrap items-center gap-3 pt-1"
          >
            <Button type="button" size="lg" onClick={() => openMode("solar_audit")}>
              <FileSearch className="h-4 w-4" strokeWidth={1.7} />
              Audit a solar quote
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => openMode("cliff_shield")}
            >
              <ShieldAlert className="h-4 w-4" strokeWidth={1.65} />
              Check 200-unit cliff
            </Button>
          </div>

          <div
            data-gsap="hero"
            className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[var(--border)] pt-5 text-[13px] text-[var(--foreground-secondary)]"
          >
            <span className="inline-flex items-center gap-2 font-medium text-[var(--foreground)]">
              <ShieldCheck className="h-4 w-4 text-[var(--status-solid)]" strokeWidth={1.75} />
              No name, no phone number, no installer calls
            </span>
            <span className="tabular-nums text-[var(--foreground-muted)]">
              Missing BOQ add-ons: Rs {missingMinLakh}–{missingMaxLakh}L · 7-city yields{" "}
              {minYield.toLocaleString("en-PK")}–{maxYield.toLocaleString("en-PK")} kWh/kWp
            </span>
          </div>
        </div>

        <div className="lg:col-span-6">
          <CliffNetBillingInstrument />
        </div>
      </section>

      {/* Active session resume strip */}
      {docsLoaded > 0 ? (
        <section
          data-gsap="reveal"
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--accent)]/25 bg-[var(--accent-soft)] px-5 py-4"
        >
          <div>
            <p className="text-[14px] font-medium text-[var(--surface-ink)]">
              Active audit session in browser memory
            </p>
            <p className="font-mono text-xs text-[var(--foreground-secondary)] tabular-nums">
              {quotes.length} quote(s) · {bill ? "1 bill attached" : "no bill attached"}
            </p>
          </div>
          <Button type="button" size="sm" onClick={() => push("/confirm")}>
            Resume review
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Button>
        </section>
      ) : null}

      {/* Sample Dossiers Ledger (open hairline rows — no box-soup) */}
      <section className="space-y-5">
        <div
          data-gsap="reveal"
          className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border)] pb-4"
        >
          <div>
            <h2 className="text-[20px] font-semibold tracking-[-0.018em] text-[var(--surface-ink)]">
              Sample documents
            </h2>
            <p className="mt-1 text-[14px] text-[var(--foreground-secondary)]">
              Run PDF rendering and Gemini Vision extraction on synthetic cases before uploading
              your own.
            </p>
          </div>
          <ScribbleLink
            href="/report"
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--accent)] hover:underline"
          >
            Open instant report demo
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.8} />
          </ScribbleLink>
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              loadInstantQuotesComparison();
              push("/report");
            }}
          >
            Try sample quotes (A vs. B report)
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              loadInstantCaseCBill();
              push("/report");
            }}
          >
            Try sample bill (Case C cliff report)
          </Button>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <ul className="divide-y divide-[var(--border)]">
            {SAMPLE_CASES.map((sample) => (
              <li key={sample.id} data-gsap="reveal">
                <button
                  type="button"
                  onClick={() => {
                    setMode(sample.mode);
                    push(sample.href);
                  }}
                  className="wm-row-hover group flex w-full flex-col gap-3 px-5 py-4 text-left hover:bg-[var(--background)] sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6 sm:py-5"
                >
                  <div className="flex min-w-0 items-start gap-3.5 sm:items-center">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-subtle)] text-[var(--foreground-secondary)] transition-colors group-hover:bg-[var(--accent-soft)] group-hover:text-[var(--accent)] sm:mt-0">
                      {sample.mode === "solar_audit" ? (
                        <FileText className="h-4 w-4" strokeWidth={1.65} />
                      ) : (
                        <ReceiptText className="h-4 w-4" strokeWidth={1.65} />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[15px] font-semibold text-[var(--surface-ink)]">
                          {sample.title}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${sample.tagColor}`}
                        >
                          {sample.tag}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[13px] text-[var(--foreground-secondary)]">
                        {sample.subline} — {sample.detail}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-4 pl-12 sm:justify-end sm:pl-0">
                    <span className="font-mono text-[14px] font-medium text-[var(--surface-ink)] tabular-nums">
                      {sample.figure}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--accent)]">
                      Load
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                        strokeWidth={1.8}
                      />
                    </span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Audit Flow Rail (GSAP scroll-drawn connector line) */}
      <section className="space-y-6">
        <div data-gsap="reveal">
          <h2 className="text-[20px] font-semibold tracking-[-0.018em] text-[var(--surface-ink)]">
            How every audit runs
          </h2>
        </div>

        <div className="relative">
          {/* Desktop horizontal connector line drawn by ScrollTrigger */}
          <div
            data-gsap="draw-line"
            aria-hidden="true"
            className="pointer-events-none absolute top-3.5 right-0 left-0 hidden h-[1.5px] origin-left bg-[var(--accent)]/40 md:block"
          />

          <div className="grid gap-8 md:grid-cols-3">
            {WORKFLOW_STEPS.map((step, i) => (
              <div key={step.id} data-gsap="reveal" className="relative">
                <div className="flex items-center gap-3">
                  <span
                    data-gsap="step-node"
                    className="relative z-10 flex h-7 w-7 items-center justify-center rounded-full border border-[var(--accent)] bg-[var(--surface)] font-mono text-[12px] font-medium text-[var(--accent)] tabular-nums transition-transform duration-200 hover:scale-110"
                  >
                    {i + 1}
                  </span>
                  <h3 className="text-[15px] font-semibold text-[var(--surface-ink)]">
                    {step.title}
                  </h3>
                </div>
                <p className="mt-3 max-w-[38ch] text-[14px] leading-relaxed text-[var(--foreground-secondary)]">
                  {step.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </GsapPageScope>
  );
}
