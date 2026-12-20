"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FileSearch,
  HelpCircle,
  Printer,
  ShieldAlert,
} from "lucide-react";
import { AnimatedNumber, GsapPageScope } from "@/components/gsap-motion";
import { StepProgress } from "@/components/step-progress";
import { PaybackChart } from "@/components/report/payback-chart";
import { CliffHistoryChart } from "@/components/report/cliff-history-chart";
import { BoqBreakdownCard } from "@/components/report/boq-breakdown";
import { BatteryValueCard } from "@/components/report/battery-value-card";
import { MultiQuoteShowdown } from "@/components/report/multi-quote-showdown";
import { NegotiationCard } from "@/components/report/negotiation-card";
import { useScribbleRouter } from "@/components/scribble-transition";
import { useAuditStore } from "@/lib/audit-store";
import {
  auditQuote,
  billDraftToHistory,
  buildCliffShareMessage,
  compareQuotes,
  evaluateCliff,
  quoteDraftToSpec,
  type RuleResult,
} from "@/core";
import { Button } from "@/components/ui/button";

function formatPkr(val: number): string {
  return `Rs ${Math.round(val).toLocaleString("en-PK")}`;
}

function RuleBadge({ rule }: { rule: RuleResult }) {
  if (rule.state === "red_flag") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-[var(--status-red-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--status-red)]">
        <AlertCircle className="h-3 w-3" strokeWidth={1.9} />
        {rule.tone === "amber" ? "Watch" : "Red flag"}
      </span>
    );
  }
  if (rule.state === "looks_solid") {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
          rule.tone === "amber"
            ? "bg-[var(--status-amber-bg)] text-[var(--status-amber)]"
            : rule.tone === "muted"
              ? "bg-[var(--surface-subtle)] text-[var(--foreground-secondary)]"
              : "bg-[var(--status-solid-bg)] text-[var(--status-solid)]"
        }`}
      >
        <CheckCircle2 className="h-3 w-3" strokeWidth={1.9} />
        {rule.tone === "amber" ? "Mild warning" : rule.tone === "muted" ? "N/A" : "Looks solid"}
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
        rule.tone === "amber"
          ? "bg-[var(--status-amber-bg)] text-[var(--status-amber)]"
          : "bg-[var(--surface-subtle)] text-[var(--foreground-secondary)]"
      }`}
    >
      {rule.tone === "amber" ? (
        <AlertTriangle className="h-3 w-3" strokeWidth={1.9} />
      ) : (
        <HelpCircle className="h-3 w-3" strokeWidth={1.9} />
      )}
      {rule.tone === "amber" ? "Verify" : "Cannot check"}
    </span>
  );
}

export default function ReportPage() {
  const { push } = useScribbleRouter();
  const {
    mode,
    quotes,
    bill,
    realityAnswers,
    loadInstantQuotesComparison,
    loadInstantCaseCBill,
  } = useAuditStore();

  const billHistory = useMemo(
    () => (bill ? billDraftToHistory(bill) : null),
    [bill],
  );

  const audits = useMemo(
    () =>
      quotes.map((q) =>
        auditQuote(quoteDraftToSpec(q), {
          bill: billHistory,
          answers: realityAnswers,
        }),
      ),
    [quotes, billHistory, realityAnswers],
  );

  const comparison = useMemo(() => compareQuotes(audits), [audits]);

  const cliff = useMemo(() => {
    if (!billHistory) return null;
    return evaluateCliff({
      sanctionedLoadKw: billHistory.sanctionedLoadKw,
      phase: billHistory.phase,
      currentUnits: billHistory.currentUnits,
      monthlyUnitsHistory: billHistory.monthlyUnitsHistory,
    });
  }, [billHistory]);

  const [selectedQuoteId, setSelectedQuoteId] = useState<string>("");
  const [cliffCopied, setCliffCopied] = useState(false);

  const activeAudit =
    audits.find((a) => a.quoteId === selectedQuoteId) ?? audits[0] ?? null;

  const handleCopyCliff = async () => {
    if (!cliff) return;
    const text = buildCliffShareMessage(cliff);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCliffCopied(true);
    window.setTimeout(() => setCliffCopied(false), 2200);
  };

  // Empty state with instant one-click demo loaders
  if (quotes.length === 0 && !bill) {
    return (
      <GsapPageScope>
        <div
          data-gsap="hero"
          className="mx-auto max-w-xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center"
        >
          <h1 className="text-[22px] font-semibold text-[var(--surface-ink)]">
            No confirmed audit ready yet
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-[var(--foreground-secondary)]">
            Upload and confirm your own documents, or open an instant synthetic audit report to
            explore R1–R9, Recharts payback curves, and the 200-unit cliff shield.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button type="button" onClick={loadInstantQuotesComparison}>
              <FileSearch className="h-4 w-4" strokeWidth={1.7} />
              Open Case A vs. B report
            </Button>
            <Button type="button" variant="secondary" onClick={loadInstantCaseCBill}>
              <ShieldAlert className="h-4 w-4" strokeWidth={1.7} />
              Open Case C (194 units)
            </Button>
          </div>
          <button
            type="button"
            onClick={() => push("/upload")}
            className="mt-4 text-xs font-medium text-[var(--accent)] hover:underline"
          >
            Or upload your own PDF / bill photo
          </button>
        </div>
      </GsapPageScope>
    );
  }

  // Mode B: 200-Unit Cliff Shield View
  if ((mode === "cliff_shield" || quotes.length === 0) && cliff) {
    return (
      <GsapPageScope className="space-y-8">
        <div
          data-gsap="hero"
          className="flex flex-col gap-4 border-b border-[var(--border)] pb-6 sm:flex-row sm:items-end sm:justify-between"
        >
          <div className="space-y-3">
            <StepProgress current={3} />
            <div>
              <h1 className="text-[28px] leading-[1.15] font-semibold tracking-[-0.024em] text-[var(--surface-ink)]">
                200-Unit Cliff Shield report
              </h1>
              <p className="mt-1 text-[13px] text-[var(--foreground-secondary)]">
                Rule as of {cliff.ruleAsOf} · {cliff.disclaimer}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            <Button type="button" size="sm" onClick={() => void handleCopyCliff()}>
              {cliffCopied ? (
                <>
                  <Check className="wm-pop h-3.5 w-3.5" strokeWidth={2} />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.7} />
                  Copy summary
                </>
              )}
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" strokeWidth={1.7} />
              Print
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => push("/confirm")}>
              Edit bill
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={loadInstantQuotesComparison}>
              Try solar audit
            </Button>
          </div>
        </div>

        {/* Status banner + core metrics */}
        <section
          data-gsap="hero"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="wm-card-hover rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <p className="text-xs text-[var(--foreground-muted)]">Protected status</p>
            <p
              className={`mt-1.5 text-[22px] font-semibold capitalize ${
                cliff.status === "protected" || cliff.status === "lifeline"
                  ? "text-[var(--status-solid)]"
                  : cliff.status === "unprotected"
                    ? "text-[var(--status-red)]"
                    : "text-[var(--surface-ink)]"
              }`}
            >
              {cliff.status === "not_eligible" ? "Not applicable" : cliff.status.replace("_", " ")}
            </p>
            <p className="mt-1 text-xs text-[var(--foreground-muted)]">{cliff.lifelineReason}</p>
          </div>

          <div className="wm-card-hover rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <p className="text-xs text-[var(--foreground-muted)]">Headroom this month</p>
            <p className="mt-1.5 font-mono text-[26px] leading-none font-semibold text-[var(--surface-ink)] tabular-nums">
              {cliff.headroomUnitsThisMonth !== null ? (
                <AnimatedNumber value={cliff.headroomUnitsThisMonth} suffix=" kWh" />
              ) : (
                "—"
              )}
            </p>
            <p className="mt-2 text-xs text-[var(--foreground-muted)] tabular-nums">
              {cliff.dailyKwhBudget !== null
                ? `~${cliff.dailyKwhBudget.toFixed(2)} kWh/day left (30-day cycle)`
                : "ToU / unknown eligibility"}
            </p>
          </div>

          <div className="wm-card-hover rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <p className="text-xs text-[var(--foreground-muted)]">200 → 201 jump (1 mo)</p>
            <p className="mt-1.5 font-mono text-[26px] leading-none font-semibold text-[var(--status-red)] tabular-nums">
              +
              <AnimatedNumber
                value={cliff.singleUnitJumpEnergyPkr}
                prefix="Rs "
                formatLocale
              />
            </p>
            <p className="mt-2 text-xs text-[var(--foreground-muted)]">
              Energy only, before taxes &amp; FCA
            </p>
          </div>

          <div className="wm-card-hover rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <p className="text-xs text-[var(--foreground-muted)]">
              {cliff.status === "unprotected" ? "Recovery left" : "6-mo lock impact"}
            </p>
            <p className="mt-1.5 font-mono text-[26px] leading-none font-semibold text-[var(--surface-ink)] tabular-nums">
              {cliff.status === "unprotected" ? (
                cliff.recoveryMonthsRemaining !== null ? (
                  <AnimatedNumber value={cliff.recoveryMonthsRemaining} suffix=" mo" />
                ) : (
                  "— mo"
                )
              ) : cliff.lockWindowImpact ? (
                <AnimatedNumber
                  value={cliff.lockWindowImpact.totalExtraEnergyOnlyPkr}
                  prefix="Rs "
                  formatLocale
                />
              ) : (
                "—"
              )}
            </p>
            <p className="mt-2 text-xs text-[var(--foreground-muted)]">
              {cliff.status === "unprotected"
                ? "Months ≤ 200 units needed"
                : cliff.lockWindowImpact
                  ? `If ${cliff.lockWindowImpact.breachMonthlyUnits} units once, then ${cliff.lockWindowImpact.normalMonthlyUnits}/mo`
                  : "Threshold data from tariffs.json"}
            </p>
          </div>
        </section>

        {/* Rule Summary + 12-month Chart */}
        <section
          data-gsap="hero"
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-[var(--surface-ink)]">
              {cliff.rule.title} (R8)
            </h2>
            <RuleBadge rule={cliff.rule} />
          </div>
          <p className="mt-2 text-[14px] leading-relaxed text-[var(--foreground-secondary)]">
            {cliff.rule.summary}
          </p>
        </section>

        {billHistory && billHistory.monthlyUnitsHistory.length > 0 ? (
          <div data-gsap="reveal">
            <CliffHistoryChart
              history={billHistory.monthlyUnitsHistory}
              thresholdUnits={cliff.thresholdUnits}
            />
          </div>
        ) : null}

        <aside
          data-gsap="reveal"
          className="rounded-xl border border-amber-200 bg-[var(--status-amber-bg)] p-4 text-[13px] leading-relaxed text-[#5c3603]"
        >
          <p className="font-semibold">Rule as of {cliff.ruleAsOf} — pending policy change</p>
          <p className="mt-1">{cliff.ruleChangeNote}</p>
        </aside>
      </GsapPageScope>
    );
  }

  if (!activeAudit) return null;

  const activeQuoteSpec = quotes.find((q) => q.id === activeAudit.quoteId);
  const claimedPayback = activeQuoteSpec
    ? quoteDraftToSpec(activeQuoteSpec).claimedPaybackYears
    : null;
  const eb = activeAudit.energyBalance;

  return (
    <GsapPageScope className="space-y-8">
      {/* Header + Flag Strip */}
      <div
        data-gsap="hero"
        className="flex flex-col gap-4 border-b border-[var(--border)] pb-6 sm:flex-row sm:items-end sm:justify-between"
      >
        <div className="space-y-3">
          <StepProgress current={3} />
          <div>
            <h1 className="text-[28px] leading-[1.15] font-semibold tracking-[-0.024em] text-[var(--surface-ink)]">
              Solar Quote Audit Report
            </h1>
            <p className="mt-1 text-[13px] text-[var(--foreground-secondary)]">
              Deterministic check under NEPRA (Prosumer) Regulations, 2026 · data as of{" "}
              {activeAudit.dataAsOf}. Not an engineering sign-off.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="secondary" onClick={() => push("/confirm")}>
            Edit specs
          </Button>
          {cliff ? (
            <Button type="button" variant="ghost" onClick={loadInstantCaseCBill}>
              View Cliff mode
            </Button>
          ) : null}
        </div>
      </div>

      {/* Multi-Quote Showdown (R7) */}
      {comparison.rankings.length >= 2 ? (
        <div data-gsap="hero">
          <MultiQuoteShowdown
            comparison={comparison}
            selectedQuoteId={activeAudit.quoteId}
            onSelectQuote={setSelectedQuoteId}
          />
        </div>
      ) : null}

      {/* Quote Selector Tabs when multiple quotes */}
      {audits.length > 1 ? (
        <div data-gsap="hero" className="flex flex-wrap gap-2">
          {audits.map((a) => (
            <button
              key={a.quoteId}
              type="button"
              onClick={() => setSelectedQuoteId(a.quoteId)}
              className={`rounded-[8px] border px-3.5 py-2 text-[13px] font-medium transition-colors ${
                a.quoteId === activeAudit.quoteId
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)] hover:border-[var(--border-strong)]"
              }`}
            >
              {a.label}
            </button>
          ))}
        </div>
      ) : null}

      {/* Summary Counts Strip */}
      <section data-gsap="hero" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="wm-card-hover rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs text-[var(--foreground-muted)]">Red flags</p>
          <p className="mt-1 font-mono text-[28px] leading-none font-semibold text-[var(--status-red)] tabular-nums">
            <AnimatedNumber value={activeAudit.counts.redFlags} />
          </p>
          <p className="mt-2 text-xs text-[var(--foreground-muted)]">{activeAudit.label}</p>
        </div>
        <div className="wm-card-hover rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs text-[var(--foreground-muted)]">Looks solid</p>
          <p className="mt-1 font-mono text-[28px] leading-none font-semibold text-[var(--status-solid)] tabular-nums">
            <AnimatedNumber value={activeAudit.counts.looksSolid} />
          </p>
          <p className="mt-2 text-xs text-[var(--foreground-muted)]">
            {activeAudit.counts.cannotCheck} cannot check / verify
          </p>
        </div>
        <div className="wm-card-hover rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs text-[var(--foreground-muted)]">Realistic payback</p>
          <p className="mt-1 font-mono text-[28px] leading-none font-semibold text-[var(--surface-ink)] tabular-nums">
            {activeAudit.realisticPaybackYears !== null ? (
              <AnimatedNumber
                value={activeAudit.realisticPaybackYears}
                decimals={1}
                suffix=" yrs"
              />
            ) : (
              "—"
            )}
          </p>
          <p className="mt-2 text-xs text-[var(--foreground-muted)] tabular-nums">
            {activeAudit.realisticPaybackRangeYears
              ? `Range ${activeAudit.realisticPaybackRangeYears[0]}–${activeAudit.realisticPaybackRangeYears[1]} yrs`
              : "Needs bill history"}
          </p>
        </div>
        <div className="wm-card-hover rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs text-[var(--foreground-muted)]">True All-In Cost (mid)</p>
          <p className="mt-1 font-mono text-[28px] leading-none font-semibold text-[var(--surface-ink)] tabular-nums">
            {activeAudit.missingBoq.trueAllInCostMidpointPkr !== null ? (
              <AnimatedNumber
                value={activeAudit.missingBoq.trueAllInCostMidpointPkr / 100000}
                decimals={1}
                suffix="L"
              />
            ) : (
              "—"
            )}
          </p>
          <p className="mt-2 text-xs text-[var(--foreground-muted)] tabular-nums">
            {activeAudit.annualSavingsPkr !== null
              ? `Saves ~${formatPkr(activeAudit.annualSavingsPkr)}/yr`
              : "Add bill to model savings"}
          </p>
        </div>
      </section>

      {/* Hero Payback Chart */}
      {activeAudit.paybackCurve.length > 0 &&
      activeAudit.missingBoq.trueAllInCostMidpointPkr !== null ? (
        <div data-gsap="reveal">
          <PaybackChart
            data={activeAudit.paybackCurve}
            claimedPaybackYears={claimedPayback}
            realisticPaybackYears={activeAudit.realisticPaybackYears}
            allInCostMidpointPkr={activeAudit.missingBoq.trueAllInCostMidpointPkr}
          />
        </div>
      ) : null}

      {/* Energy Balance (Self-consumed vs Exported at Rs 8.13/kWh) */}
      {eb ? (
        <section
          data-gsap="reveal"
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h3 className="text-[15px] font-semibold text-[var(--surface-ink)]">
                Annual energy fit — {eb.cityName} ({eb.dcKw} kW DC)
              </h3>
              <p className="mt-0.5 text-xs text-[var(--foreground-secondary)]">
                Generates ~{eb.annualGenKwh.toLocaleString("en-PK")} kWh/yr vs.{" "}
                {eb.annualConsumptionKwh.toLocaleString("en-PK")} kWh/yr used · Export credit Rs{" "}
                {eb.exportRatePkrPerKwh}/kWh (effective {eb.exportRateEffectiveFrom})
                {eb.isEstimate ? " · estimate" : ""}
              </p>
            </div>
            <span className="font-mono text-xs font-medium text-[var(--surface-ink)] tabular-nums">
              {Math.round(eb.exportedShare * 100)}% exported
            </span>
          </div>

          <div
            key={activeAudit.quoteId}
            className="mt-4 flex h-4 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]"
          >
            <div
              data-gsap="bar"
              className="h-full origin-left bg-[var(--accent)] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ width: `${Math.round((1 - eb.exportedShare) * 100)}%` }}
            />
            <div
              data-gsap="bar"
              className="h-full origin-left bg-[var(--bolt-yellow)] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ width: `${Math.round(eb.exportedShare * 100)}%` }}
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-6 text-xs text-[var(--foreground-secondary)] tabular-nums">
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />
              Self-consumed: {eb.selfConsumedKwh.toLocaleString("en-PK")} kWh/yr
              {eb.batteryShiftKwh > 0
                ? ` (incl. ${eb.batteryShiftKwh.toLocaleString("en-PK")} battery shift)`
                : ""}
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--bolt-yellow)]" />
              Exported at Rs {eb.exportRatePkrPerKwh}: {eb.exportedKwh.toLocaleString("en-PK")}{" "}
              kWh/yr
            </span>
          </div>
        </section>
      ) : null}

      {/* Missing BOQ + Optional Battery Value Card */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div
          data-gsap="reveal"
          className={activeAudit.batteryValue ? "lg:col-span-7" : "lg:col-span-12"}
        >
          <BoqBreakdownCard
            summary={activeAudit.missingBoq}
            quotedPricePkr={activeAudit.quotedPricePkr}
          />
        </div>
        {activeAudit.batteryValue ? (
          <div data-gsap="reveal" className="lg:col-span-5">
            <BatteryValueCard data={activeAudit.batteryValue} />
          </div>
        ) : null}
      </div>

      {/* Full Rules Ledger (R1-R6, R9) */}
      <section
        data-gsap="reveal"
        className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
      >
        <div className="border-b border-[var(--border)] px-5 py-4">
          <h3 className="text-[15px] font-semibold text-[var(--surface-ink)]">
            Rule-by-rule findings
          </h3>
        </div>
        <ul className="divide-y divide-[var(--border)]">
          {activeAudit.rules.map((rule) => (
            <li
              key={rule.id}
              className="wm-row-hover grid gap-2 px-5 py-4 hover:bg-[var(--background)]/70 lg:grid-cols-12 lg:items-start lg:gap-4"
            >
              <div className="flex items-center gap-2.5 lg:col-span-3">
                <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--accent)]">
                  {rule.id}
                </span>
                <span className="text-[14px] font-semibold text-[var(--surface-ink)]">
                  {rule.title}
                </span>
              </div>
              <div className="font-mono text-xs text-[var(--foreground-secondary)] tabular-nums lg:col-span-3">
                <p className="text-[var(--surface-ink)]">{rule.quoteValue}</p>
                <p className="mt-0.5 text-[var(--foreground-muted)]">
                  Ref: {rule.benchmarkValue}
                </p>
              </div>
              <div className="space-y-1.5 lg:col-span-6">
                <RuleBadge rule={rule} />
                <p className="text-[13px] leading-relaxed text-[var(--foreground-secondary)]">
                  {rule.summary}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Negotiation Card + Plain-language summary (Phase 4) */}
      <div data-gsap="reveal">
        <NegotiationCard key={activeAudit.quoteId} findings={activeAudit} />
      </div>

      {/* Explicit Assumptions & Honest Disclaimer */}
      <aside
        data-gsap="reveal"
        className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-xs leading-relaxed text-[var(--foreground-muted)]"
      >
        <p className="font-semibold text-[var(--foreground)]">Assumptions &amp; scope</p>
        <ul className="mt-2 list-disc space-y-1 pl-4">
          {activeAudit.assumptionsUsed.map((line) => (
            <li key={line}>{line}</li>
          ))}
          <li>
            This report is a second-opinion buyer check, not a certified engineering sign-off or
            guarantee of utility billing.
          </li>
        </ul>
      </aside>
    </GsapPageScope>
  );
}
