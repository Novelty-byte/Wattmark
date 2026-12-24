import { billDomesticMonth, isToUConsumer, netBillMonthPkr } from "@/core/billing";
import {
  MANDATORY_BOQ_ITEMS,
  MODEL_ASSUMPTIONS,
  getBatteryBenchmarkMidpoint,
  getCityYield,
  getMarketSizeBand,
  marketBands,
  tariffs,
} from "@/core/data";
import type {
  BatteryValueResult,
  BillHistory,
  BoqItemResult,
  EnergyBalanceSummary,
  MissingBoqSummary,
  PaybackPoint,
  QuoteAuditFindings,
  QuoteSpec,
  RealityAnswers,
  RuleResult,
} from "@/core/types";

const SYSTEM_NAMES = {
  on_grid: "On-grid",
  hybrid: "Hybrid",
  off_grid: "Off-grid",
  unknown: "System type not given",
} as const;

const CELL_NAMES = {
  n_type_topcon: "N-Type TOPCon panels",
  p_type: "P-Type (PERC) panels",
  unknown: "cell type not given",
} as const;

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function getDcKw(quote: QuoteSpec): number | null {
  if (
    quote.panelWatts === null ||
    quote.panelCount === null ||
    quote.panelWatts <= 0 ||
    quote.panelCount <= 0
  ) {
    return null;
  }
  return round2((quote.panelWatts * quote.panelCount) / 1000);
}

/** R1 — DC/AC Sizing Ratio */
export function checkR1SizingRatio(quote: QuoteSpec): RuleResult {
  const dcKw = getDcKw(quote);
  if (dcKw === null) {
    return {
      id: "R1",
      title: "DC/AC sizing ratio",
      state: "cannot_check",
      tone: "muted",
      missingInput: "panel wattage and panel count",
      quoteValue: "Panel array missing",
      benchmarkValue: "1.00–1.30 ratio",
      summary: "Enter panel wattage and panel count to check the DC/AC sizing ratio.",
    };
  }
  if (quote.inverterKw === null || quote.inverterKw <= 0) {
    return {
      id: "R1",
      title: "DC/AC sizing ratio",
      state: "cannot_check",
      tone: "muted",
      missingInput: "inverter size (kW)",
      quoteValue: `${dcKw} kW DC`,
      benchmarkValue: "1.00–1.30 ratio",
      summary: "Enter inverter size (kW) to verify DC/AC sizing ratio.",
    };
  }

  const ratio = dcKw / quote.inverterKw;
  const ratioStr = ratio.toFixed(2);

  if (ratio >= 1.0 && ratio <= 1.3) {
    return {
      id: "R1",
      title: "DC/AC sizing ratio",
      state: "looks_solid",
      tone: "green",
      quoteValue: `${dcKw} kW / ${quote.inverterKw} kW (${ratioStr})`,
      benchmarkValue: "1.00–1.30",
      summary: `Balanced sizing: ${dcKw} kW DC array on a ${quote.inverterKw} kW inverter (ratio ${ratioStr}).`,
    };
  }

  if ((ratio >= 0.9 && ratio < 1.0) || (ratio > 1.3 && ratio <= 1.35)) {
    return {
      id: "R1",
      title: "DC/AC sizing ratio",
      state: "looks_solid",
      tone: "amber",
      quoteValue: `${dcKw} kW / ${quote.inverterKw} kW (${ratioStr})`,
      benchmarkValue: "1.00–1.30",
      summary:
        ratio < 1.0
          ? `Slightly under-paneled (${ratioStr}): panels sit below the headline inverter kW.`
          : `Slightly over-paneled (${ratioStr}): minor peak-hour clipping possible.`,
    };
  }

  return {
    id: "R1",
    title: "DC/AC sizing ratio",
    state: "red_flag",
    tone: "red",
    quoteValue: `${dcKw} kW / ${quote.inverterKw} kW (${ratioStr})`,
    benchmarkValue: "1.00–1.30",
    summary:
      ratio < 0.9
        ? `Under-paneled (${ratioStr}): array is noticeably smaller than the ${quote.inverterKw} kW inverter size.`
        : `Over-paneled (${ratioStr}): exceeds 1.35 ratio, risking clipping or inverter overload.`,
  };
}

/** R2 — Fair Rs/Watt Market Band (size-banded, ex-battery) */
export function checkR2MarketBand(quote: QuoteSpec): RuleResult {
  const dcKw = getDcKw(quote);
  if (dcKw === null || quote.totalPricePkr === null || quote.totalPricePkr <= 0) {
    return {
      id: "R2",
      title: "Fair Rs/Watt market band",
      state: "cannot_check",
      tone: "muted",
      missingInput:
        quote.totalPricePkr === null ? "total quoted price (PKR)" : "panel wattage and count",
      quoteValue: "Missing price or DC size",
      benchmarkValue: "Size-banded public price lists",
      summary: "Need total quoted price and panel DC capacity to compare against public price lists.",
    };
  }

  const systemKind: "on_grid" | "hybrid" = quote.systemType === "hybrid" ? "hybrid" : "on_grid";
  const band = getMarketSizeBand(systemKind, dcKw);
  const watts = dcKw * 1000;
  const highRedFlag = band.high * 1.15;
  const lowRedFlag = band.low * 0.8;

  const hasBattery = quote.batteryKwh > 0;
  const batLow = hasBattery ? quote.batteryKwh * marketBands.lithiumBatteryPkrPerKwh.low : 0;
  const batMid = hasBattery ? quote.batteryKwh * getBatteryBenchmarkMidpoint() : 0;
  const batHigh = hasBattery ? quote.batteryKwh * marketBands.lithiumBatteryPkrPerKwh.high : 0;

  const pkrPerWLow = round1((quote.totalPricePkr - batHigh) / watts);
  const pkrPerWMid = round1((quote.totalPricePkr - batMid) / watts);
  const pkrPerWHigh = round1((quote.totalPricePkr - batLow) / watts);

  const passesAtLowEnd = pkrPerWLow <= highRedFlag && pkrPerWLow >= lowRedFlag;
  const passesAtHighEnd = pkrPerWHigh <= highRedFlag && pkrPerWHigh >= lowRedFlag;
  const passesAtMid = pkrPerWMid <= highRedFlag && pkrPerWMid >= lowRedFlag;

  const valueLabel = hasBattery
    ? `Rs ${pkrPerWLow}–${pkrPerWHigh}/W ex-battery (mid Rs ${pkrPerWMid}/W)`
    : `Rs ${pkrPerWMid}/W`;

  if (passesAtLowEnd || passesAtHighEnd || passesAtMid) {
    return {
      id: "R2",
      title: "Fair Rs/Watt market band",
      state: "looks_solid",
      tone: "green",
      quoteValue: valueLabel,
      benchmarkValue: `Rs ${band.low}–${band.high}/W (${band.label})`,
      summary: `Looks in range against public price lists for ${band.label} (${band.confidence.toLowerCase()} confidence).`,
    };
  }

  const tooHigh = pkrPerWLow > highRedFlag;
  return {
    id: "R2",
    title: "Fair Rs/Watt market band",
    state: "red_flag",
    tone: "red",
    quoteValue: valueLabel,
    benchmarkValue: `Rs ${band.low}–${band.high}/W (${band.label})`,
    summary: tooHigh
      ? `Looks high against public price lists (above +15% threshold of Rs ${round1(highRedFlag)}/W for ${band.label}). Ask for an itemized breakdown.`
      : `Looks low against public price lists (below −20% threshold of Rs ${round1(lowRedFlag)}/W for ${band.label}). Check for omitted hardware or lower-grade stock.`,
  };
}

/** R5 — Missing Safety & Hidden-Cost BOQ Audit */
export function checkR5MissingBoq(quote: QuoteSpec): {
  rule: RuleResult;
  summary: MissingBoqSummary;
} {
  const dcKw = getDcKw(quote);
  const items: BoqItemResult[] = MANDATORY_BOQ_ITEMS.map(({ key, critical }) => {
    const rawItem = marketBands.missingBoqEstimatedAddOnPkr[key];
    const status = quote.boq[key];
    let addOnMinPkr = rawItem.min;
    let addOnMaxPkr = rawItem.max;

    if (key === "structure_spec" && dcKw !== null && "perKwMin" in rawItem && "perKwMax" in rawItem) {
      addOnMinPkr = Math.round(rawItem.perKwMin * dcKw);
      addOnMaxPkr = Math.round(rawItem.perKwMax * dcKw);
    }

    return {
      key,
      label: rawItem.label,
      status,
      critical,
      addOnMinPkr,
      addOnMaxPkr,
      confidence: rawItem.confidence,
    };
  });

  const missingItems = items.filter((item) => item.status !== "included");
  const includedCount = items.length - missingItems.length;
  const missingMinPkr = missingItems.reduce((sum, i) => sum + i.addOnMinPkr, 0);
  const missingMaxPkr = missingItems.reduce((sum, i) => sum + i.addOnMaxPkr, 0);
  const missingMidpointPkr = Math.round((missingMinPkr + missingMaxPkr) / 2);

  const trueAllInCostMinPkr =
    quote.totalPricePkr !== null ? quote.totalPricePkr + missingMinPkr : null;
  const trueAllInCostMaxPkr =
    quote.totalPricePkr !== null ? quote.totalPricePkr + missingMaxPkr : null;
  const trueAllInCostMidpointPkr =
    quote.totalPricePkr !== null ? quote.totalPricePkr + missingMidpointPkr : null;

  const criticalMissing = missingItems.filter((i) => i.critical);
  const isRed = missingItems.length >= 2 || criticalMissing.length > 0;

  let rule: RuleResult;
  if (missingItems.length === 0) {
    rule = {
      id: "R5",
      title: "Mandatory safety & BOQ check",
      state: "looks_solid",
      tone: "green",
      quoteValue: "6/6 items included",
      benchmarkValue: "6/6 mandatory items",
      summary: "All six safety, structure, and green-meter BOQ items are listed in this quote.",
    };
  } else if (isRed) {
    const names = missingItems.map((i) => i.label.replace(/\s*\([^)]*\)/g, "")).join("; ");
    rule = {
      id: "R5",
      title: "Mandatory safety & BOQ check",
      state: "red_flag",
      tone: "red",
      quoteValue: `${includedCount}/6 included (${missingItems.length} missing/unclear)`,
      benchmarkValue: "6/6 mandatory items",
      impactRangePkr: [missingMinPkr, missingMaxPkr],
      summary: `Missing or unclear: ${names}. Estimated add-on range: Rs ${missingMinPkr.toLocaleString("en-PK")}–${missingMaxPkr.toLocaleString("en-PK")}.`,
    };
  } else {
    const item = missingItems[0];
    rule = {
      id: "R5",
      title: "Mandatory safety & BOQ check",
      state: "cannot_check",
      tone: "amber",
      missingInput: item.label,
      quoteValue: `${includedCount}/6 included (1 unclear/missing)`,
      benchmarkValue: "6/6 mandatory items",
      impactRangePkr: [missingMinPkr, missingMaxPkr],
      summary: `Confirm whether "${item.label}" is included (est. Rs ${missingMinPkr.toLocaleString("en-PK")}–${missingMaxPkr.toLocaleString("en-PK")}).`,
    };
  }

  return {
    rule,
    summary: {
      items,
      includedCount,
      missingOrUnclearCount: missingItems.length,
      missingMinPkr,
      missingMaxPkr,
      missingMidpointPkr,
      trueAllInCostMinPkr,
      trueAllInCostMaxPkr,
      trueAllInCostMidpointPkr,
    },
  };
}

/** R6 — Outage & Tech Compatibility */
export function checkR6OutageAndTech(
  quote: QuoteSpec,
  answers: RealityAnswers,
): RuleResult {
  const issues: string[] = [];
  if (quote.systemType === "on_grid" && answers.dailyOutageHours >= 2) {
    issues.push(
      `On-grid inverter shuts down during blackouts (${answers.dailyOutageHours} hrs/day outage reported).`,
    );
  }
  if (quote.panelCellType === "p_type") {
    issues.push(
      "P-Type (PERC) panels are older technology largely phased out of Dec 2026 Tier-1 N-Type TOPCon stock.",
    );
  }

  if (issues.length > 0) {
    return {
      id: "R6",
      title: "Outage & panel tech compatibility",
      state: "red_flag",
      tone: "red",
      quoteValue: `${SYSTEM_NAMES[quote.systemType ?? "unknown"]}, ${CELL_NAMES[quote.panelCellType]}`,
      benchmarkValue: "Hybrid for ≥2h outages, N-Type TOPCon",
      summary: issues.join(" "),
    };
  }

  return {
    id: "R6",
    title: "Outage & panel tech compatibility",
    state: "looks_solid",
    tone: "green",
    quoteValue: `${SYSTEM_NAMES[quote.systemType ?? "unknown"]}, ${CELL_NAMES[quote.panelCellType]}`,
    benchmarkValue: "Matches outage & current cell tech",
    summary: "System type fits your reported outage profile with current panel technology.",
  };
}

/** R9 — Capacity vs. Sanctioned Load (NEPRA Prosumer Reg 3(2)) */
export function checkR9SanctionedLoad(quote: QuoteSpec): RuleResult {
  const dcKw = getDcKw(quote);
  if (quote.sanctionedLoadKw === null || quote.sanctionedLoadKw <= 0) {
    return {
      id: "R9",
      title: "Capacity vs. sanctioned load",
      state: "cannot_check",
      tone: "amber",
      missingInput: "sanctioned load (kW) from bill or quote",
      quoteValue: `Inv ${quote.inverterKw ?? "—"} kW · DC ${dcKw ?? "—"} kW`,
      benchmarkValue: "Reg 3(2): capacity ≤ sanctioned load",
      summary: "Cannot verify Reg 3(2) without your sanctioned load (kW).",
    };
  }

  if (quote.inverterKw !== null && quote.inverterKw > quote.sanctionedLoadKw) {
    return {
      id: "R9",
      title: "Capacity vs. sanctioned load",
      state: "red_flag",
      tone: "red",
      quoteValue: `${quote.inverterKw} kW inverter vs ${quote.sanctionedLoadKw} kW load`,
      benchmarkValue: `≤ ${quote.sanctionedLoadKw} kW`,
      summary: `Inverter (${quote.inverterKw} kW) exceeds sanctioned load (${quote.sanctionedLoadKw} kW). DISCO may reject the prosumer application unless load is extended first.`,
    };
  }

  if (dcKw !== null && dcKw > quote.sanctionedLoadKw) {
    return {
      id: "R9",
      title: "Capacity vs. sanctioned load",
      state: "cannot_check",
      tone: "amber",
      missingInput: "DISCO confirmation of panel-vs-inverter capacity definition",
      quoteValue: `${dcKw} kW DC / ${quote.inverterKw ?? "—"} kW inv vs ${quote.sanctionedLoadKw} kW load`,
      benchmarkValue: `≤ ${quote.sanctionedLoadKw} kW`,
      summary: `Verify with your DISCO: panel DC capacity (${dcKw} kW) is above the ${quote.sanctionedLoadKw} kW sanctioned load while the inverter is within limit. Reg 3(2) does not define which figure governs.`,
    };
  }

  return {
    id: "R9",
    title: "Capacity vs. sanctioned load",
    state: "looks_solid",
    tone: "green",
    quoteValue: `${dcKw ?? "—"} kW DC / ${quote.inverterKw ?? "—"} kW inv vs ${quote.sanctionedLoadKw} kW load`,
    benchmarkValue: `≤ ${quote.sanctionedLoadKw} kW`,
    summary: "Both panel array and inverter sit within your sanctioned load.",
  };
}

function getMonthlyUnitsArray(bill: BillHistory | null): {
  monthlyUnits: number[];
  isEstimate: boolean;
} | null {
  if (!bill) return null;
  const hist = bill.monthlyUnitsHistory
    .map((m) => m.units)
    .filter((u) => Number.isFinite(u) && u >= 0);
  if (hist.length >= 12) {
    return { monthlyUnits: hist.slice(-12), isEstimate: false };
  }
  if (hist.length > 0) {
    const avg = hist.reduce((s, u) => s + u, 0) / hist.length;
    const padded = [...hist, ...Array(12 - hist.length).fill(avg)];
    return { monthlyUnits: padded, isEstimate: true };
  }
  if (bill.fallbackMonthlyUnits && bill.fallbackMonthlyUnits > 0) {
    return {
      monthlyUnits: Array(12).fill(bill.fallbackMonthlyUnits),
      isEstimate: true,
    };
  }
  if (bill.currentUnits && bill.currentUnits > 0) {
    return {
      monthlyUnits: Array(12).fill(bill.currentUnits),
      isEstimate: true,
    };
  }
  return null;
}

function simulateAnnualSavingsPkr(params: {
  monthlyUnits: number[];
  sanctionedLoadKw: number;
  annualGenKwh: number;
  daytimeFactor: number;
  batteryShiftKwh: number;
  annualMaintenancePkr: number;
}): {
  annualSavingsPkr: number;
  selfConsumedKwh: number;
  exportedKwh: number;
} {
  const annualConsumptionKwh = params.monthlyUnits.reduce((s, u) => s + u, 0);
  const selfConsumedKwh = Math.min(
    params.annualGenKwh,
    annualConsumptionKwh * params.daytimeFactor + params.batteryShiftKwh,
  );
  const exportedKwh = Math.max(0, params.annualGenKwh - selfConsumedKwh);
  const exportRate = tariffs.prosumerNetBilling.nappExportRatePkrPerKwh;
  const preStatus: "tou" | "protected" | "unprotected" = isToUConsumer(
    params.sanctionedLoadKw,
  )
    ? "tou"
    : params.monthlyUnits.every((u) => u <= tariffs.domesticProtectedRule.maxMonthlyUnits)
      ? "protected"
      : "unprotected";

  let billBefore = 0;
  let billAfter = 0;

  for (const monthUnits of params.monthlyUnits) {
    const share = annualConsumptionKwh > 0 ? monthUnits / annualConsumptionKwh : 1 / 12;
    const selfM = selfConsumedKwh * share;
    const expM = exportedKwh * share;
    const beforeMonth = billDomesticMonth(monthUnits, params.sanctionedLoadKw, preStatus);
    billBefore += beforeMonth.energyPkr + beforeMonth.fixedPkr;
    billAfter += netBillMonthPkr({
      consumptionUnits: monthUnits,
      selfConsumedUnits: selfM,
      exportedUnits: expM,
      sanctionedLoadKw: params.sanctionedLoadKw,
      preSolarStatus: preStatus,
      exportRatePkrPerKwh: exportRate,
    });
  }

  return {
    annualSavingsPkr: Math.round(billBefore - billAfter - params.annualMaintenancePkr),
    selfConsumedKwh: Math.round(selfConsumedKwh),
    exportedKwh: Math.round(exportedKwh),
  };
}

/**
 * Battery value comparison (only when batteryKwh > 0).
 * Runs the same 12-month re-bill twice: with and without the battery shift and cost.
 */
export function batteryValue(params: {
  dcKw: number;
  batteryKwh: number;
  batteryPricePkr: number | null;
  allInCostPkr: number;
  annualGenKwh: number;
  annualConsumptionKwh: number;
  daytimeFactor: number;
  sanctionedLoadKw: number;
  monthlyUnits: number[];
  annualMaintenancePkr: number;
}): BatteryValueResult {
  const usingQuoted =
    params.batteryPricePkr !== null && params.batteryPricePkr > 0;
  const batteryCostPkr = usingQuoted
    ? params.batteryPricePkr!
    : Math.round(params.batteryKwh * getBatteryBenchmarkMidpoint());
  const batteryCostSource = usingQuoted
    ? "quoted_line_item"
    : "market_benchmark_midpoint";

  const maxShift =
    params.batteryKwh *
    MODEL_ASSUMPTIONS.batteryRoundTripEfficiency *
    MODEL_ASSUMPTIONS.batteryUsableDaysPerYear;
  const eveningLoad = params.annualConsumptionKwh * (1 - params.daytimeFactor);
  const batteryShiftKwh = Math.min(maxShift, Math.max(0, eveningLoad));

  const withBat = simulateAnnualSavingsPkr({
    monthlyUnits: params.monthlyUnits,
    sanctionedLoadKw: params.sanctionedLoadKw,
    annualGenKwh: params.annualGenKwh,
    daytimeFactor: params.daytimeFactor,
    batteryShiftKwh,
    annualMaintenancePkr: params.annualMaintenancePkr,
  });

  const withoutBat = simulateAnnualSavingsPkr({
    monthlyUnits: params.monthlyUnits,
    sanctionedLoadKw: params.sanctionedLoadKw,
    annualGenKwh: params.annualGenKwh,
    daytimeFactor: params.daytimeFactor,
    batteryShiftKwh: 0,
    annualMaintenancePkr: params.annualMaintenancePkr,
  });

  const extraAnnualSavingsPkr =
    withBat.annualSavingsPkr - withoutBat.annualSavingsPkr;
  const costWithoutBattery = Math.max(0, params.allInCostPkr - batteryCostPkr);

  const paybackWithBatteryYears =
    withBat.annualSavingsPkr > 0
      ? round1(params.allInCostPkr / withBat.annualSavingsPkr)
      : null;
  const paybackWithoutBatteryYears =
    withoutBat.annualSavingsPkr > 0
      ? round1(costWithoutBattery / withoutBat.annualSavingsPkr)
      : null;

  const unpricedBenefitNote =
    "Backup power during load-shedding/outages is a real benefit that these bill-savings numbers do not price.";

  if (extraAnnualSavingsPkr <= 0) {
    return {
      state: "cannot_check",
      batteryKwh: params.batteryKwh,
      batteryCostPkr,
      batteryCostSource,
      paybackWithBatteryYears,
      paybackWithoutBatteryYears,
      annualSavingsWithBatteryPkr: withBat.annualSavingsPkr,
      annualSavingsWithoutBatteryPkr: withoutBat.annualSavingsPkr,
      extraAnnualSavingsPkr,
      batteryOwnPaybackYears: null,
      summary: "the battery adds no bill savings here",
      unpricedBenefitNote,
    };
  }

  const batteryOwnPaybackYears = round1(batteryCostPkr / extraAnnualSavingsPkr);

  return {
    state: "calculated",
    batteryKwh: params.batteryKwh,
    batteryCostPkr,
    batteryCostSource,
    paybackWithBatteryYears,
    paybackWithoutBatteryYears,
    annualSavingsWithBatteryPkr: withBat.annualSavingsPkr,
    annualSavingsWithoutBatteryPkr: withoutBat.annualSavingsPkr,
    extraAnnualSavingsPkr,
    batteryOwnPaybackYears,
    summary: `The battery adds ~Rs ${extraAnnualSavingsPkr.toLocaleString("en-PK")}/yr in savings, paying back its own cost (${usingQuoted ? "quoted line item" : "Rs 49k/kWh benchmark"}) in ~${batteryOwnPaybackYears} years.`,
    unpricedBenefitNote,
  };
}

/**
 * Main pure entrypoint for auditing a single confirmed quote against R1-R6, R9,
 * payback simulation, and optional batteryValue().
 */
export function auditQuote(
  quote: QuoteSpec,
  options: {
    bill: BillHistory | null;
    answers: RealityAnswers;
  },
): QuoteAuditFindings {
  const dcKw = getDcKw(quote);
  const city = getCityYield(options.answers.cityId);
  const r1 = checkR1SizingRatio(quote);
  const r2 = checkR2MarketBand(quote);
  const r5 = checkR5MissingBoq(quote);
  const r6 = checkR6OutageAndTech(quote, options.answers);
  const r9 = checkR9SanctionedLoad(quote);

  const unitsData = getMonthlyUnitsArray(options.bill);
  const exportRate = tariffs.prosumerNetBilling.nappExportRatePkrPerKwh;
  const effectiveFrom = tariffs.prosumerNetBilling.effectiveDate;
  const sanctionedLoadKw =
    options.bill?.sanctionedLoadKw ?? quote.sanctionedLoadKw ?? 5;

  let r3: RuleResult;
  let r4: RuleResult;
  let energyBalance: EnergyBalanceSummary | null = null;
  let annualSavingsPkr: number | null = null;
  let realisticPaybackYears: number | null = null;
  let realisticPaybackRangeYears: [number, number] | null = null;
  let fiveYearNetSavingsPkr: number | null = null;
  let paybackCurve: PaybackPoint[] = [];
  let batteryVal: BatteryValueResult | null = null;

  if (dcKw === null || unitsData === null) {
    const missing = dcKw === null ? "panel wattage and count" : "bill history or monthly units";
    r3 = {
      id: "R3",
      title: "System vs. load fit (2026 Net Billing)",
      state: "cannot_check",
      tone: "muted",
      missingInput: missing,
      quoteValue: dcKw !== null ? `${dcKw} kW DC` : "DC size missing",
      benchmarkValue: `≤ 45% export for on-grid (Rs ${exportRate}/kWh)`,
      summary: `Need ${missing} to compute self-consumption vs. exported surplus.`,
    };
    r4 = {
      id: "R4",
      title: "Payback reality delta",
      state: "cannot_check",
      tone: "muted",
      missingInput: missing,
      quoteValue:
        quote.claimedPaybackYears !== null ? `${quote.claimedPaybackYears} yrs claimed` : "—",
      benchmarkValue: "Re-billed 2026 Net Billing payback",
      summary: `Need ${missing} to calculate realistic payback.`,
    };
  } else {
    const annualGenKwh = Math.round(dcKw * city.annualKwhPerKwp);
    const annualConsumptionKwh = Math.round(
      unitsData.monthlyUnits.reduce((s, u) => s + u, 0),
    );
    const daytimeFactor =
      MODEL_ASSUMPTIONS.daytimeFactorByOccupancy[options.answers.occupancy];
    const maxBatteryShift =
      quote.batteryKwh > 0
        ? quote.batteryKwh *
          MODEL_ASSUMPTIONS.batteryRoundTripEfficiency *
          MODEL_ASSUMPTIONS.batteryUsableDaysPerYear
        : 0;
    const batteryShiftKwh = Math.round(
      Math.min(maxBatteryShift, annualConsumptionKwh * (1 - daytimeFactor)),
    );
    const annualMaintenancePkr = Math.round(
      dcKw * MODEL_ASSUMPTIONS.annualMaintenancePkrPerKw,
    );

    const sim = simulateAnnualSavingsPkr({
      monthlyUnits: unitsData.monthlyUnits,
      sanctionedLoadKw,
      annualGenKwh,
      daytimeFactor,
      batteryShiftKwh,
      annualMaintenancePkr,
    });

    const exportedShare =
      annualGenKwh > 0 ? round2(sim.exportedKwh / annualGenKwh) : 0;

    energyBalance = {
      dcKw,
      cityId: city.id,
      cityName: city.name,
      annualGenKwh,
      annualConsumptionKwh,
      daytimeFactor,
      batteryShiftKwh,
      selfConsumedKwh: sim.selfConsumedKwh,
      exportedKwh: sim.exportedKwh,
      exportedShare,
      exportRatePkrPerKwh: exportRate,
      exportRateEffectiveFrom: effectiveFrom,
      isEstimate: unitsData.isEstimate,
    };

    const oversizedExporter =
      quote.systemType === "on_grid" && exportedShare > 0.45;
    r3 = {
      id: "R3",
      title: "System vs. load fit (2026 Net Billing)",
      state: oversizedExporter ? "red_flag" : "looks_solid",
      tone: oversizedExporter ? "red" : "green",
      quoteValue: `${Math.round(exportedShare * 100)}% exported`,
      benchmarkValue: `≤ 45% on-grid, exports earn Rs ${exportRate}/kWh`,
      summary: oversizedExporter
        ? `Oversized exporter: ~${sim.exportedKwh.toLocaleString("en-PK")} kWh/yr (${Math.round(exportedShare * 100)}%) is sold back at Rs ${exportRate}/kWh instead of offsetting daytime imports.`
        : `Self-consumes ~${sim.selfConsumedKwh.toLocaleString("en-PK")} of ${annualGenKwh.toLocaleString("en-PK")} kWh/yr (${Math.round((1 - exportedShare) * 100)}%).`,
    };

    annualSavingsPkr = sim.annualSavingsPkr;
    const costMin = r5.summary.trueAllInCostMinPkr ?? quote.totalPricePkr ?? 0;
    const costMax = r5.summary.trueAllInCostMaxPkr ?? quote.totalPricePkr ?? 0;
    const costMid = r5.summary.trueAllInCostMidpointPkr ?? quote.totalPricePkr ?? 0;

    if (annualSavingsPkr > 0 && costMid > 0) {
      realisticPaybackYears = round1(costMid / annualSavingsPkr);
      realisticPaybackRangeYears = [
        round1(costMin / annualSavingsPkr),
        round1(costMax / annualSavingsPkr),
      ];
      fiveYearNetSavingsPkr = Math.round(annualSavingsPkr * 5 - costMid);

      const claimedAnnualReturn =
        quote.claimedPaybackYears && quote.claimedPaybackYears > 0 && quote.totalPricePkr
          ? quote.totalPricePkr / quote.claimedPaybackYears
          : null;

      paybackCurve = Array.from({ length: 11 }, (_, year) => ({
        year,
        claimedCumulativePkr:
          claimedAnnualReturn !== null ? Math.round(claimedAnnualReturn * year) : null,
        realisticCumulativePkr: Math.round(annualSavingsPkr! * year),
        allInCostMidpointPkr: costMid,
      }));

      const delta =
        quote.claimedPaybackYears !== null
          ? round1(realisticPaybackYears - quote.claimedPaybackYears)
          : null;
      const isFlag = delta !== null && delta > 1.0;
      const [fastest, slowest] = realisticPaybackRangeYears;
      const rangeText = fastest === slowest ? "" : ` (range ${fastest}–${slowest} yrs)`;

      r4 = {
        id: "R4",
        title: "Payback reality delta",
        state: isFlag ? "red_flag" : "looks_solid",
        tone: isFlag ? "red" : "green",
        quoteValue:
          quote.claimedPaybackYears !== null
            ? `${quote.claimedPaybackYears} yrs claimed`
            : "No payback claimed",
        benchmarkValue: `${realisticPaybackYears} yrs`,
        impactPkr: annualSavingsPkr,
        summary: isFlag
          ? `Realistic 2026 Net Billing payback is ~${realisticPaybackYears} yrs${rangeText}, ${delta} yrs slower than the ${quote.claimedPaybackYears}-yr claim.`
          : `Estimated annual savings ~Rs ${annualSavingsPkr.toLocaleString("en-PK")}/yr; realistic payback ~${realisticPaybackYears} yrs${unitsData.isEstimate ? " (estimate)" : ""}.`,
      };
    } else {
      r4 = {
        id: "R4",
        title: "Payback reality delta",
        state: "cannot_check",
        tone: "muted",
        missingInput: "positive annual savings or total quoted price",
        quoteValue: "—",
        benchmarkValue: "—",
        summary: "Cannot calculate payback without a valid quoted price and positive savings.",
      };
    }

    if (quote.batteryKwh > 0 && costMid > 0) {
      batteryVal = batteryValue({
        dcKw,
        batteryKwh: quote.batteryKwh,
        batteryPricePkr: quote.batteryPricePkr,
        allInCostPkr: costMid,
        annualGenKwh,
        annualConsumptionKwh,
        daytimeFactor,
        sanctionedLoadKw,
        monthlyUnits: unitsData.monthlyUnits,
        annualMaintenancePkr,
      });
    }
  }

  const rules: RuleResult[] = [r1, r2, r3, r4, r5.rule, r6, r9];
  const counts = {
    redFlags: rules.filter((r) => r.state === "red_flag").length,
    looksSolid: rules.filter((r) => r.state === "looks_solid").length,
    cannotCheck: rules.filter((r) => r.state === "cannot_check").length,
  };

  return {
    quoteId: quote.id,
    label: quote.label,
    dcKw,
    quotedPricePkr: quote.totalPricePkr,
    rules,
    counts,
    missingBoq: r5.summary,
    energyBalance,
    annualSavingsPkr,
    realisticPaybackYears,
    realisticPaybackRangeYears,
    fiveYearNetSavingsPkr,
    paybackCurve,
    batteryValue: batteryVal,
    assumptionsUsed: [...MODEL_ASSUMPTIONS.labels],
    dataAsOf: tariffs.asOf,
  };
}
