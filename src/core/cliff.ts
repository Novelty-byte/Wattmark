import { billDomesticMonth } from "@/core/billing";
import { MODEL_ASSUMPTIONS, tariffs } from "@/core/data";
import type { BillHistory, CliffResult, MonthlyUnitRecord, RuleResult } from "@/core/types";

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export interface CliffInput {
  sanctionedLoadKw: number | null;
  phase: "single" | "three" | null;
  currentUnits: number | null;
  monthlyUnitsHistory: MonthlyUnitRecord[];
  /** Status read from the bill. A printed Time-of-Use status settles eligibility without the load. */
  statusPrinted?: BillHistory["statusPrinted"];
  /** Optional usage to price the 6-month breach lock window (defaults to breach at threshold + 5). */
  hypotheticalBreachUnits?: number;
}

/**
 * R8 — 200-Unit Protected Cliff Forensics.
 * Thresholds come strictly from tariffs.json (domesticProtectedRule, ruleChangeRisk).
 */
export function evaluateCliff(input: CliffInput): CliffResult {
  const ruleCfg = tariffs.domesticProtectedRule;
  const maxUnits = ruleCfg.maxMonthlyUnits;
  const lookback = ruleCfg.lookbackMonths;
  const penaltyMonths = ruleCfg.penaltyMonthsOnBreach;
  const ruleAsOf = tariffs.asOf;
  const ruleChangeNote = tariffs.ruleChangeRisk.summary;
  const disclaimer = `Rule as of ${ruleAsOf}. Energy plus fixed charges only, before taxes and fuel adjustments. The government has indicated this rule may change from January 2027.`;

  const loadForExample = input.sanctionedLoadKw && input.sanctionedLoadKw > 0 ? input.sanctionedLoadKw : 3;
  const protected200 = billDomesticMonth(maxUnits, loadForExample, "protected");
  const unprotected201 = billDomesticMonth(maxUnits + 1, loadForExample, "unprotected");
  const singleUnitJumpEnergyPkr = round2(unprotected201.energyPkr - protected200.energyPkr);

  const minToULoadKw = ruleCfg.eligibility.sanctionedLoadKwMustBeBelow;
  const loadUnknown = input.sanctionedLoadKw === null || !Number.isFinite(input.sanctionedLoadKw);
  const printedToU = loadUnknown && input.statusPrinted === "tou";

  // Missing sanctioned load -> explicit cannot_check
  if (!printedToU && (input.sanctionedLoadKw === null || !Number.isFinite(input.sanctionedLoadKw))) {
    const rule: RuleResult = {
      id: "R8",
      title: "200-unit Protected cliff check",
      state: "cannot_check",
      tone: "amber",
      missingInput: "sanctioned load (kW) printed on the bill",
      quoteValue: "Sanctioned load missing",
      benchmarkValue: `Eligible only below ${ruleCfg.eligibility.sanctionedLoadKwMustBeBelow} kW`,
      summary:
        "Cannot check Protected eligibility without your sanctioned load (kW). Read it from the top block of your bill.",
    };
    return {
      rule,
      eligible: false,
      status: "cannot_check",
      ruleAsOf,
      ruleChangeNote,
      thresholdUnits: maxUnits,
      lookbackMonths: lookback,
      penaltyMonthsOnBreach: penaltyMonths,
      currentUnits: input.currentUnits,
      maxUnitsInPrevious6Months: null,
      monthsOverThresholdInHistory: 0,
      headroomUnitsThisMonth: null,
      dailyKwhBudget: null,
      recoveryMonthsRemaining: null,
      lifeline: false,
      lifelineReason: "Unknown without sanctioned load and 12-month history",
      singleUnitJumpEnergyPkr,
      protected200EnergyPkr: protected200.energyPkr,
      unprotected201EnergyPkr: unprotected201.energyPkr,
      lockWindowImpact: null,
      disclaimer,
    };
  }

  // Eligibility gate: >= 5 kW is Time-of-Use and can NEVER be Protected.
  if (input.sanctionedLoadKw === null || printedToU || input.sanctionedLoadKw >= minToULoadKw) {
    const reason = printedToU
      ? "Your bill is Time-of-Use, which cannot qualify for Protected status."
      : `Sanctioned load ${input.sanctionedLoadKw} kW is billed Time-of-Use and cannot qualify for Protected status.`;
    const rule: RuleResult = {
      id: "R8",
      title: "200-unit Protected cliff check",
      state: "looks_solid",
      tone: "muted",
      quoteValue: printedToU ? "Time-of-Use bill" : `${input.sanctionedLoadKw} kW load (ToU)`,
      benchmarkValue: `Below ${minToULoadKw} kW required`,
      summary: `This rule does not apply to you. ${reason}`,
    };
    return {
      rule,
      eligible: false,
      ineligibilityReason: reason,
      status: "not_eligible",
      ruleAsOf,
      ruleChangeNote,
      thresholdUnits: maxUnits,
      lookbackMonths: lookback,
      penaltyMonthsOnBreach: penaltyMonths,
      currentUnits: input.currentUnits,
      maxUnitsInPrevious6Months: null,
      monthsOverThresholdInHistory: 0,
      headroomUnitsThisMonth: null,
      dailyKwhBudget: null,
      recoveryMonthsRemaining: null,
      lifeline: false,
      lifelineReason: "Not eligible for Lifeline above 1 kW load",
      singleUnitJumpEnergyPkr,
      protected200EnergyPkr: protected200.energyPkr,
      unprotected201EnergyPkr: unprotected201.energyPkr,
      lockWindowImpact: null,
      disclaimer,
    };
  }

  const historyValues = input.monthlyUnitsHistory
    .map((h) => h.units)
    .filter((u) => Number.isFinite(u) && u >= 0);

  // Separate previous months from current month when the latest entry matches currentUnits
  const lastHist = historyValues.length > 0 ? historyValues[historyValues.length - 1] : null;
  const previousSeries =
    input.currentUnits !== null && lastHist === input.currentUnits
      ? historyValues.slice(0, -1)
      : historyValues;

  const previous6 = previousSeries.slice(-lookback);
  const all12PlusCurrent = [
    ...historyValues.slice(-12),
    ...(input.currentUnits !== null && lastHist !== input.currentUnits
      ? [input.currentUnits]
      : []),
  ];

  const maxInPrev6 = previous6.length > 0 ? Math.max(...previous6) : null;
  const monthsOverThresholdInHistory = historyValues.filter((u) => u > maxUnits).length;

  // Lifeline check: single-phase, load <= 1 kW, max of last 12 months + current <= 100
  const max12 = all12PlusCurrent.length > 0 ? Math.max(...all12PlusCurrent) : 0;
  const lifelineEligible =
    (input.phase === null || input.phase === "single") &&
    input.sanctionedLoadKw <= 1 &&
    all12PlusCurrent.length > 0 &&
    max12 <= 100;
  const lifelineReason = lifelineEligible
    ? `Single-phase, ${input.sanctionedLoadKw} kW load, and 12-month peak (${max12}) is ≤ 100 units.`
    : input.sanctionedLoadKw > 1
      ? `Sanctioned load (${input.sanctionedLoadKw} kW) exceeds 1 kW Lifeline limit.`
      : max12 > 100
        ? `12-month maximum (${max12}) is above 100 units.`
        : "Not a Lifeline consumer.";

  // Find the most recent breach in history (rolling look-back).
  let lastBreachIdxFromCurrent: number | null = null;
  for (let i = previousSeries.length - 1; i >= 0; i--) {
    if (previousSeries[i] > maxUnits) {
      lastBreachIdxFromCurrent = previousSeries.length - i; // 1 = immediately prior month
      break;
    }
  }

  const currentBreached = input.currentUnits !== null && input.currentUnits > maxUnits;
  const isUnprotectedByLookback =
    currentBreached ||
    (lastBreachIdxFromCurrent !== null && lastBreachIdxFromCurrent <= lookback);

  let recoveryMonthsRemaining: number | null = null;
  if (currentBreached) {
    recoveryMonthsRemaining = penaltyMonths;
  } else if (lastBreachIdxFromCurrent !== null && lastBreachIdxFromCurrent <= lookback) {
    // Example: breached 3 months before current -> needs 3 more <=200 months including/after?
    // If Mar breached (idx 3 before Jun), Apr(1), May(2), Jun(3) are <=200 -> 3 more months (Jul, Aug, Sep).
    recoveryMonthsRemaining = Math.max(0, penaltyMonths - lastBreachIdxFromCurrent);
  }

  const headroomUnitsThisMonth =
    input.currentUnits !== null ? Math.max(0, maxUnits - input.currentUnits) : null;
  const dailyKwhBudget =
    headroomUnitsThisMonth !== null
      ? round2(headroomUnitsThisMonth / MODEL_ASSUMPTIONS.billingCycleDays)
      : null;

  // Lock window cost simulation (normal usage <= 200, one breach, then 6 months unprotected)
  const normalMonthlyUnits =
    input.currentUnits !== null && input.currentUnits > 0 && input.currentUnits <= maxUnits
      ? Math.round(input.currentUnits)
      : 190;
  const breachMonthlyUnits =
    input.hypotheticalBreachUnits !== undefined
      ? Math.round(input.hypotheticalBreachUnits)
      : maxUnits + 5;

  const baseProt = billDomesticMonth(normalMonthlyUnits, input.sanctionedLoadKw, "protected");
  const breachUnprot = billDomesticMonth(
    breachMonthlyUnits,
    input.sanctionedLoadKw,
    "unprotected",
  );
  const normalUnprot = billDomesticMonth(
    normalMonthlyUnits,
    input.sanctionedLoadKw,
    "unprotected",
  );
  const extraInBreachMonthEnergyPkr = round2(breachUnprot.energyPkr - baseProt.energyPkr);
  const extraPerMonthForLockEnergyPkr = round2(normalUnprot.energyPkr - baseProt.energyPkr);
  const totalExtraEnergyOnlyPkr = round2(
    extraInBreachMonthEnergyPkr + extraPerMonthForLockEnergyPkr * penaltyMonths,
  );

  const lockWindowImpact = {
    normalMonthlyUnits,
    breachMonthlyUnits,
    extraInBreachMonthEnergyPkr,
    extraPerMonthForLockEnergyPkr,
    totalExtraEnergyOnlyPkr,
  };

  if (lifelineEligible) {
    const rule: RuleResult = {
      id: "R8",
      title: "200-unit Protected cliff check",
      state: "looks_solid",
      tone: "green",
      quoteValue: `${input.currentUnits ?? "—"} units (Lifeline)`,
      benchmarkValue: `≤ ${maxUnits} units for Protected`,
      summary: `Eligible as Lifeline. Stay at or below 100 units to keep Lifeline rates, or ≤ ${maxUnits} units to stay Protected (rule as of ${ruleAsOf}).`,
    };
    return {
      rule,
      eligible: true,
      status: "lifeline",
      ruleAsOf,
      ruleChangeNote,
      thresholdUnits: maxUnits,
      lookbackMonths: lookback,
      penaltyMonthsOnBreach: penaltyMonths,
      currentUnits: input.currentUnits,
      maxUnitsInPrevious6Months: maxInPrev6,
      monthsOverThresholdInHistory,
      headroomUnitsThisMonth,
      dailyKwhBudget,
      recoveryMonthsRemaining: 0,
      lifeline: true,
      lifelineReason,
      singleUnitJumpEnergyPkr,
      protected200EnergyPkr: protected200.energyPkr,
      unprotected201EnergyPkr: unprotected201.energyPkr,
      lockWindowImpact,
      disclaimer,
    };
  }

  if (isUnprotectedByLookback) {
    const rule: RuleResult = {
      id: "R8",
      title: "200-unit Protected cliff check",
      state: "red_flag",
      tone: "red",
      quoteValue: `${input.currentUnits ?? "—"} units (Unprotected)`,
      benchmarkValue: `≤ ${maxUnits} units for ${lookback} consecutive months`,
      impactPkr: totalExtraEnergyOnlyPkr,
      summary: currentBreached
        ? `Above ${maxUnits} units this month. You will be billed Unprotected for the next ${penaltyMonths} months of ≤ ${maxUnits} usage (rule as of ${ruleAsOf}).`
        : `Unprotected due to a month over ${maxUnits} units in the last ${lookback} months. Hold usage ≤ ${maxUnits} for ${recoveryMonthsRemaining} more month(s) to regain Protected status.`,
    };
    return {
      rule,
      eligible: true,
      status: "unprotected",
      ruleAsOf,
      ruleChangeNote,
      thresholdUnits: maxUnits,
      lookbackMonths: lookback,
      penaltyMonthsOnBreach: penaltyMonths,
      currentUnits: input.currentUnits,
      maxUnitsInPrevious6Months: maxInPrev6,
      monthsOverThresholdInHistory,
      headroomUnitsThisMonth: currentBreached ? 0 : headroomUnitsThisMonth,
      dailyKwhBudget: currentBreached ? 0 : dailyKwhBudget,
      recoveryMonthsRemaining,
      lifeline: false,
      lifelineReason,
      singleUnitJumpEnergyPkr,
      protected200EnergyPkr: protected200.energyPkr,
      unprotected201EnergyPkr: unprotected201.energyPkr,
      lockWindowImpact,
      disclaimer,
    };
  }

  const tightHeadroom = headroomUnitsThisMonth !== null && headroomUnitsThisMonth <= 15;
  const rule: RuleResult = {
    id: "R8",
    title: "200-unit Protected cliff check",
    state: tightHeadroom ? "red_flag" : "looks_solid",
    tone: tightHeadroom ? "amber" : "green",
    quoteValue: `${input.currentUnits ?? "—"} units (Protected)`,
    benchmarkValue: `${headroomUnitsThisMonth ?? "—"} units headroom`,
    impactPkr: singleUnitJumpEnergyPkr,
    summary:
      headroomUnitsThisMonth !== null
        ? `Protected now with ${headroomUnitsThisMonth} unit(s) of headroom (${dailyKwhBudget?.toFixed(2)} kWh/day remaining over a 30-day cycle). Crossing ${maxUnits} → ${maxUnits + 1} adds Rs ${singleUnitJumpEnergyPkr.toLocaleString("en-PK")} in energy charges in one month (rule as of ${ruleAsOf}).`
        : `Protected based on available history (rule as of ${ruleAsOf}).`,
  };

  return {
    rule,
    eligible: true,
    status: "protected",
    ruleAsOf,
    ruleChangeNote,
    thresholdUnits: maxUnits,
    lookbackMonths: lookback,
    penaltyMonthsOnBreach: penaltyMonths,
    currentUnits: input.currentUnits,
    maxUnitsInPrevious6Months: maxInPrev6,
    monthsOverThresholdInHistory,
    headroomUnitsThisMonth,
    dailyKwhBudget,
    recoveryMonthsRemaining: 0,
    lifeline: false,
    lifelineReason,
    singleUnitJumpEnergyPkr,
    protected200EnergyPkr: protected200.energyPkr,
    unprotected201EnergyPkr: unprotected201.energyPkr,
    lockWindowImpact,
    disclaimer,
  };
}
