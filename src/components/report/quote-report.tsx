"use client";

import React from "react";
import type { QuoteAuditFindings, QuoteComparisonResult } from "@/core";
import { PageTitle } from "@/components/flow-bar";
import { BatteryValueCard } from "@/components/report/battery-value-card";
import { BoqBreakdownCard } from "@/components/report/boq-breakdown";
import { MultiQuoteShowdown } from "@/components/report/multi-quote-showdown";
import { NegotiationCard } from "@/components/report/negotiation-card";
import { PaybackChart } from "@/components/report/payback-chart";
import { RuleFindings } from "@/components/report/rule-findings";
import { Marked, Sheet, SheetHeader, Statement, StatementRow } from "@/components/ui/sheet";
import { formatDate, formatPkr, plural } from "@/lib/format";
import { watchSeen } from "@/lib/watch-seen";

function CostStatement({
  audit,
  claimedPaybackYears,
}: {
  audit: QuoteAuditFindings;
  claimedPaybackYears: number | null;
}) {
  const { missingBoq: boq, realisticPaybackRangeYears: range } = audit;
  const net = audit.fiveYearNetSavingsPkr;
  return (
    <Sheet className="flex flex-col">
      <SheetHeader title="What it really costs" note="Midpoint estimates" />
      <div className="flex-1 px-4 py-1.5 sm:px-5">
        <Statement>
          <StatementRow
            label="Quoted price"
            value={audit.quotedPricePkr !== null ? formatPkr(audit.quotedPricePkr) : "Not given"}
          />
          <StatementRow
            label="Items left out"
            working={boq.missingOrUnclearCount > 0 ? `${boq.missingOrUnclearCount} of 6` : undefined}
            value={boq.missingMidpointPkr > 0 ? `+${formatPkr(boq.missingMidpointPkr)}` : "None"}
          />
          <StatementRow
            strong
            label="All-in cost"
            value={
              boq.trueAllInCostMidpointPkr !== null
                ? formatPkr(boq.trueAllInCostMidpointPkr)
                : "Needs a price"
            }
          />
          <StatementRow
            label="Saved each year"
            value={audit.annualSavingsPkr !== null ? formatPkr(audit.annualSavingsPkr) : "Add a bill"}
          />
          <StatementRow
            label="Installer's payback"
            value={claimedPaybackYears !== null ? `${claimedPaybackYears} years` : "Not claimed"}
          />
          <StatementRow
            strong
            label="Realistic payback"
            working={range && range[0] !== range[1] ? `${range[0]}–${range[1]}` : undefined}
            value={
              audit.realisticPaybackYears !== null
                ? `${audit.realisticPaybackYears} years`
                : "Add a bill"
            }
          />
          {net !== null ? (
            <StatementRow
              label="After 5 years"
              value={`${formatPkr(Math.abs(net))} ${net < 0 ? "still to recover" : "ahead"}`}
            />
          ) : null}
        </Statement>
      </div>
    </Sheet>
  );
}

function EnergyFit({ audit }: { audit: QuoteAuditFindings }) {
  const eb = audit.energyBalance;
  if (!eb) return null;
  const exported = Math.round(eb.exportedShare * 100);
  const kwh = (value: number) => `${value.toLocaleString("en-PK")} units`;
  return (
    <Sheet>
      <SheetHeader
        title="Where a year of solar goes"
        note={`${kwh(eb.annualGenKwh)} made by ${eb.dcKw} kW in ${eb.cityName}, ${kwh(eb.annualConsumptionKwh)} used at home${eb.isEstimate ? ", estimated" : ""}`}
      />
      <div ref={watchSeen} className="shares px-4 py-4 sm:px-5">
        <div className="sweep flex h-7 gap-0.5" aria-hidden="true">
          <div data-share="home" className="rounded bg-accent transition-[width,opacity] duration-300" style={{ width: `${100 - exported}%` }} />
          <div data-share="grid" className="rounded bg-[#ffc61a] transition-[width,opacity] duration-300" style={{ width: `${exported}%` }} />
        </div>
        <dl className="mt-3 grid gap-3 text-[14px]">
          <div data-share="home">
            <dt className="flex items-center gap-2 font-semibold text-ink">
              <span className="h-3 w-3 rounded-[3px] bg-accent" />
              Used at home, {100 - exported}%
            </dt>
            <dd className="text-ink-2">
              {kwh(eb.selfConsumedKwh)}, each replacing one you would buy
              {eb.batteryShiftKwh > 0 ? `. ${kwh(eb.batteryShiftKwh)} of it through the battery` : ""}
            </dd>
          </div>
          <div data-share="grid">
            <dt className="flex items-center gap-2 font-semibold text-ink">
              <span className="h-3 w-3 rounded-[3px] bg-[#ffc61a]" />
              Sent to the grid, {exported}%
            </dt>
            <dd className="text-ink-2">
              {kwh(eb.exportedKwh)}, credited at Rs {eb.exportRatePkrPerKwh} since{" "}
              {formatDate(eb.exportRateEffectiveFrom)}
            </dd>
          </div>
        </dl>
      </div>
    </Sheet>
  );
}

export function QuoteReport({
  audit,
  comparison,
  claimedPaybackYears,
  onSelectQuote,
}: {
  audit: QuoteAuditFindings;
  comparison: QuoteComparisonResult;
  claimedPaybackYears: number | null;
  onSelectQuote: (id: string) => void;
}) {
  const name = audit.label.replace(/\s*\(.*\)$/, "");
  const flags = audit.counts.redFlags;
  const real = audit.realisticPaybackYears;
  const slower = real !== null && claimedPaybackYears !== null && real > claimedPaybackYears;
  const costMid = audit.missingBoq.trueAllInCostMidpointPkr;

  return (
    <div className="wrap space-y-5 py-7 lg:py-9">
      <PageTitle
        title={
          <>
            {name} has {flags === 0 ? "no red flags" : plural(flags, "red flag")}
            {real !== null ? (
              <>
                {" "}
                and pays back in <Marked>{real} years</Marked>
                {slower ? `, not ${claimedPaybackYears}` : ""}
              </>
            ) : null}
          </>
        }
        lead={`Checked against NEPRA's 2026 net-billing rules, data as of ${formatDate(audit.dataAsOf)}.`}
      />

      {comparison.rankings.length >= 2 ? (
        <MultiQuoteShowdown
          comparison={comparison}
          selectedQuoteId={audit.quoteId}
          onSelectQuote={onSelectQuote}
        />
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        {audit.paybackCurve.length > 0 && costMid !== null ? (
          <PaybackChart
            key={audit.quoteId}
            data={audit.paybackCurve}
            claimedPaybackYears={claimedPaybackYears}
            realisticPaybackYears={real}
            allInCostMidpointPkr={costMid}
          />
        ) : (
          <Sheet>
            <SheetHeader title="When the savings cover the cost" />
            <p className="px-4 py-4 text-[14px] text-ink-2 sm:px-5">
              Add an electricity bill, or the monthly units, and we can work out the payback for your
              home.
            </p>
          </Sheet>
        )}
        <CostStatement audit={audit} claimedPaybackYears={claimedPaybackYears} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-5">
          <RuleFindings key={audit.quoteId} rules={audit.rules} />
        </div>
        <div className="space-y-5">
          <BoqBreakdownCard key={audit.quoteId} summary={audit.missingBoq} />
          <EnergyFit audit={audit} />
          {audit.batteryValue ? <BatteryValueCard data={audit.batteryValue} /> : null}
        </div>
      </div>

      <NegotiationCard key={audit.quoteId} findings={audit} />
    </div>
  );
}
