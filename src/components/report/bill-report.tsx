"use client";

import React from "react";
import {
  billDomesticMonth,
  tariffs,
  workedBillLines,
  type BillHistory,
  type CliffResult,
} from "@/core";
import { PageTitle } from "@/components/flow-bar";
import { UnitsChart } from "@/components/report/units-chart";
import { Marked, Sheet, SheetHeader, Statement, StatementRow, WorkedLines } from "@/components/ui/sheet";
import { formatAmount, formatDate, formatPkr, plural } from "@/lib/format";

const TOU = tariffs.domesticSanctionedLoad5kwAndAbove;
const SHIFT_UNITS = 10;

function verdict(cliff: CliffResult): { title: React.ReactNode; lead: string } {
  const cap = cliff.thresholdUnits;
  const left = cliff.headroomUnitsThisMonth;
  switch (cliff.status) {
    case "protected":
      return left === null
        ? { title: "You are on Protected rates", lead: "Add this month's units to see how much room is left." }
        : {
            title: (
              <>
                You have <Marked>{plural(left, "unit")}</Marked> left before the higher rate
              </>
            ),
            lead: `You are Protected. Over a 30-day month that is ${(cliff.dailyKwhBudget ?? 0).toFixed(2)} units a day to spare.`,
          };
    case "lifeline":
      return {
        title: (
          <>
            You are on the <Marked>Lifeline rate</Marked>
          </>
        ),
        lead: `Stay at 100 units or less to keep it. Up to ${cap} units you are still Protected.`,
      };
    case "unprotected":
      return cliff.recoveryMonthsRemaining
        ? {
            title: (
              <>
                You need <Marked>{plural(cliff.recoveryMonthsRemaining, "month")}</Marked> at {cap}{" "}
                units or less
              </>
            ),
            lead:
              cliff.currentUnits !== null && cliff.currentUnits > cap
                ? `This month went over ${cap}, so every unit is billed at the Unprotected rate until then.`
                : `A month over ${cap} units in the last ${cliff.lookbackMonths} keeps you on the Unprotected rate until then.`,
          }
        : { title: "You are on Unprotected rates", lead: cliff.rule.summary };
    case "not_eligible":
      return {
        title: (
          <>
            No 200-unit limit for you. Watch your <Marked>peak units</Marked>
          </>
        ),
        lead: `${cliff.ineligibilityReason ?? ""} What moves your bill is when you use power, not how much you stay under.`,
      };
    default:
      return {
        title: "We need your sanctioned load to check this",
        lead: "It is printed near the top of most bills, in kW. Add it with Edit bill and the check runs.",
      };
  }
}

/** This month as an itemised statement, down to the total printed on the bill. */
function MonthStatement({ bill, cliff }: { bill: BillHistory; cliff: CliffResult }) {
  const status = cliff.status === "not_eligible" ? "tou" : cliff.status;
  if (status === "cannot_check" || bill.currentUnits === null || bill.sanctionedLoadKw === null) {
    return (
      <Sheet>
        <SheetHeader title="This month" />
        <p className="px-4 py-4 text-[14px] text-ink-2 sm:px-5">
          Add {bill.sanctionedLoadKw === null ? "the sanctioned load" : "this month's units"} to see
          the charge worked out line by line.
        </p>
      </Sheet>
    );
  }

  const lines = workedBillLines(
    bill.currentUnits,
    bill.sanctionedLoadKw,
    status,
    bill.peakUnits ?? undefined,
  );
  const base = lines.reduce((sum, line) => sum + line.amountPkr, 0);
  const rest = bill.currentBillPkr !== null ? bill.currentBillPkr - base : null;

  return (
    <Sheet>
      <SheetHeader title={`This month, ${bill.currentUnits} units`} note="Quantity × rate, in Rs" />
      <div className="px-4 py-1.5 sm:px-5">
        <Statement>
          <WorkedLines lines={lines} />
          <StatementRow strong label="Base charge" value={formatAmount(base)} />
          {rest !== null && rest > 0 ? (
            <>
              <StatementRow label="Fuel, surcharges, taxes and the rest" value={formatAmount(rest)} />
              <StatementRow strong label="On your bill" value={formatAmount(bill.currentBillPkr!)} />
            </>
          ) : null}
        </Statement>
      </div>
      {status === "tou" ? (
        <p className="border-t border-line bg-sunken px-4 py-2.5 text-[13px] leading-snug text-ink-2 sm:px-5">
          {bill.peakUnits == null
            ? "The peak split is assumed at 22%. Add your peak units with Edit bill for the exact charge. "
            : ""}
          The fixed charge uses half your sanctioned load, or your highest recorded demand if that is
          more.
        </p>
      ) : null}
    </Sheet>
  );
}

function PeakUseSheet({ bill }: { bill: BillHistory }) {
  const history = bill.monthlyUnitsHistory;
  const highest = history.reduce((a, b) => (b.units > a.units ? b : a), history[0]);
  const gap = TOU.peakRatePkrPerKwh - TOU.offPeakRatePkrPerKwh;
  const peakShare =
    bill.peakUnits != null && bill.currentUnits ? (bill.peakUnits / bill.currentUnits) * 100 : null;

  return (
    <Sheet>
      <SheetHeader
        title="What a peak unit costs you"
        note={`Peak Rs ${TOU.peakRatePkrPerKwh.toFixed(2)}, off-peak Rs ${TOU.offPeakRatePkrPerKwh.toFixed(2)}`}
      />
      <div className="px-4 py-1.5 sm:px-5">
        <Statement>
          {peakShare !== null ? (
            <StatementRow label="Used at peak this month" value={`${peakShare.toFixed(1)}%`} />
          ) : null}
          {highest ? (
            <StatementRow label="Highest month" working={highest.month} value={`${highest.units} units`} />
          ) : null}
          <StatementRow
            strong
            label={`Move ${SHIFT_UNITS} units off peak`}
            working={`${SHIFT_UNITS} × ${gap.toFixed(2)}`}
            value={`Saves ${formatPkr(SHIFT_UNITS * gap)}`}
          />
        </Statement>
      </div>
    </Sheet>
  );
}

function CrossingSheet({ bill, cliff }: { bill: BillHistory; cliff: CliffResult }) {
  if (bill.sanctionedLoadKw === null || !cliff.lockWindowImpact) return null;
  const cap = cliff.thresholdUnits;
  const under = billDomesticMonth(cap, bill.sanctionedLoadKw, "protected").subtotalBeforeTaxesPkr;
  const over = billDomesticMonth(cap + 1, bill.sanctionedLoadKw, "unprotected").subtotalBeforeTaxesPkr;
  const lock = cliff.lockWindowImpact;

  return (
    <Sheet>
      <SheetHeader title={`What crossing ${cap} costs`} note="Base charge, before taxes and fuel" />
      <div className="px-4 py-1.5 sm:px-5">
        <Statement>
          <StatementRow label={`${cap} units, Protected`} value={formatAmount(under)} />
          <StatementRow label={`${cap + 1} units, Unprotected`} value={formatAmount(over)} />
          <StatementRow strong label="One extra unit" value={`+${formatPkr(over - under)}`} />
          <StatementRow
            strong
            label={`And the next ${cliff.penaltyMonthsOnBreach} months`}
            value={`+${formatPkr(lock.totalExtraEnergyOnlyPkr)}`}
          />
        </Statement>
      </div>
      <p className="border-t border-line bg-sunken px-4 py-2.5 text-[13px] leading-snug text-ink-2 sm:px-5">
        The last line is energy only: one month at {lock.breachMonthlyUnits} units, then{" "}
        {cliff.penaltyMonthsOnBreach} at {lock.normalMonthlyUnits} on Unprotected rates.
      </p>
    </Sheet>
  );
}

export function BillReport({ bill, cliff }: { bill: BillHistory; cliff: CliffResult }) {
  const { title, lead } = verdict(cliff);
  const isToU = cliff.status === "not_eligible";
  const hasHistory = bill.monthlyUnitsHistory.length > 0;

  return (
    <div className="wrap space-y-5 py-7 lg:py-9">
      <PageTitle title={title} lead={lead} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        {hasHistory ? (
          <UnitsChart
            history={bill.monthlyUnitsHistory}
            capUnits={isToU ? null : cliff.thresholdUnits}
          />
        ) : (
          <Sheet>
            <SheetHeader title="Units used" />
            <p className="px-4 py-4 text-[14px] text-ink-2 sm:px-5">
              Add the last 12 months with Edit bill to see which months count against you.
            </p>
          </Sheet>
        )}
        <div className="space-y-5">
          <MonthStatement bill={bill} cliff={cliff} />
          {isToU ? <PeakUseSheet bill={bill} /> : <CrossingSheet bill={bill} cliff={cliff} />}
        </div>
      </div>

      <p className="max-w-[92ch] text-[13px] leading-snug text-ink-2">
        <strong className="font-semibold text-ink">Rule as of {formatDate(cliff.ruleAsOf)}.</strong>{" "}
        {isToU
          ? "Base rates before fuel adjustment, surcharges, duty and GST, which change month to month."
          : cliff.ruleChangeNote}
      </p>
    </div>
  );
}
