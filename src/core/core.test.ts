import { describe, expect, it } from "vitest";
import keNovFixture from "@/core/fixtures/k-electric-a1r-nov-2026-98-units.json";
import keTouFixture from "@/core/fixtures/k-electric-tou-dec-2026-271-units.json";
import tariffs from "@/data/tariffs.json";
import {
  auditQuote,
  batteryValue,
  billDomesticMonth,
  billKElectricA1R,
  billKElectricToU,
  buildCliffShareMessage,
  checkR1SizingRatio,
  checkR2MarketBand,
  checkR5MissingBoq,
  checkR6OutageAndTech,
  checkR9SanctionedLoad,
  compareQuotes,
  evaluateCliff,
  REAL_BILL_CHECKS,
  workedBillLines,
  type BillHistory,
  type QuoteSpec,
  type RealityAnswers,
} from "@/core";

const CASE_A_QUOTE: QuoteSpec = {
  id: "case-a",
  label: "Case A — 10.03 kW On-Grid",
  systemType: "on_grid",
  totalPricePkr: 1_060_000,
  panelWatts: 590,
  panelCount: 17,
  panelCellType: "p_type",
  inverterKw: 10,
  batteryKwh: 0,
  batteryPricePkr: null,
  claimedPaybackYears: 2,
  claimedMonthlyUnits: null,
  sanctionedLoadKw: 10,
  phase: "three",
  boq: {
    dc_spd: "missing",
    ac_spd: "missing",
    earthing_pits: "missing",
    dc_breakers_fuses: "missing",
    structure_spec: "unclear",
    green_meter_fee: "missing",
  },
};

const CASE_B_QUOTE: QuoteSpec = {
  id: "case-b",
  label: "Case B — 6.0 kW Hybrid",
  systemType: "hybrid",
  totalPricePkr: 1_150_000,
  panelWatts: 600,
  panelCount: 10,
  panelCellType: "n_type_topcon",
  inverterKw: 6,
  batteryKwh: 5.12,
  batteryPricePkr: 255_000,
  claimedPaybackYears: 5.5,
  claimedMonthlyUnits: null,
  sanctionedLoadKw: 10,
  phase: "three",
  boq: {
    dc_spd: "included",
    ac_spd: "included",
    earthing_pits: "included",
    dc_breakers_fuses: "included",
    structure_spec: "included",
    green_meter_fee: "included",
  },
};

const FAMILY_LAHORE_10KW_BILL: BillHistory = {
  disco: "LESCO",
  statusPrinted: "tou",
  sanctionedLoadKw: 10,
  phase: "three",
  currentUnits: 550,
  currentBillPkr: null,
  monthlyUnitsHistory: [
    { month: "Jan", units: 300 },
    { month: "Feb", units: 300 },
    { month: "Mar", units: 400 },
    { month: "Apr", units: 500 },
    { month: "May", units: 650 },
    { month: "Jun", units: 700 },
    { month: "Jul", units: 700 },
    { month: "Aug", units: 650 },
    { month: "Sep", units: 550 },
    { month: "Oct", units: 350 },
    { month: "Nov", units: 300 },
    { month: "Dec", units: 300 },
  ],
};

const LAHORE_EVENING_ANSWERS: RealityAnswers = {
  occupancy: "evening_only",
  dailyOutageHours: 2,
  meterType: "three_tou",
  cityId: "lahore",
};

describe("billing engine (tariffs.json fixtures)", () => {
  it("matches every workedExample in tariffs.json", () => {
    const p194 = tariffs.workedExamples.find((w) => w.id === "protected_194")!;
    const p200 = tariffs.workedExamples.find((w) => w.id === "protected_200")!;
    const u200 = tariffs.workedExamples.find((w) => w.id === "unprotected_200")!;
    const u201 = tariffs.workedExamples.find((w) => w.id === "unprotected_201")!;

    const r194 = billDomesticMonth(194, 3, "protected");
    expect(r194.energyPkr).toBeCloseTo(p194.energyPkr!, 2);
    expect(r194.fixedPkr).toBeCloseTo(p194.fixedPkr!, 2);

    const r200 = billDomesticMonth(200, 3, "protected");
    expect(r200.energyPkr).toBeCloseTo(p200.energyPkr!, 2);
    expect(r200.fixedPkr).toBeCloseTo(p200.fixedPkr!, 2);

    const ru200 = billDomesticMonth(200, 3, "unprotected");
    expect(ru200.energyPkr).toBeCloseTo(u200.energyPkr!, 2);
    expect(ru200.fixedPkr).toBeCloseTo(u200.fixedPkr!, 2);

    const ru201 = billDomesticMonth(201, 3, "unprotected");
    expect(ru201.energyPkr).toBeCloseTo(u201.energyPkr!, 2);
    expect(ru201.fixedPkr).toBeCloseTo(u201.fixedPkr!, 2);

    expect(ru201.energyPkr - r200.energyPkr).toBeCloseTo(4298.1, 2);
  });

  it("reproduces the real K-Electric Nov 2026 98-unit bill fixture to the paisa", () => {
    const out = billKElectricA1R({
      sanctionedLoadKw: keNovFixture.inputs.sanctionedLoadKw,
      units: keNovFixture.inputs.unitsThisMonth,
      status: "protected",
      qtaRatePerKwh: 0.5194,
      fcaRatePerKwh: 2.3673,
      fcaUnits: keNovFixture.inputs.fcaUnits,
      previousDuesPkr: keNovFixture.printedTotals.previousDuesPkr,
    });

    expect(out.fixedPkr).toBeCloseTo(200.0, 2);
    expect(out.variablePkr).toBeCloseTo(1032.92, 2);
    expect(out.qtaPkr).toBeCloseTo(50.9, 2);
    expect(out.fcaPkr).toBeCloseTo(281.71, 2);
    expect(out.phlPkr).toBeCloseTo(42.14, 2);
    expect(out.electricityChargesPkr).toBeCloseTo(
      keNovFixture.printedTotals.electricityCharges,
      2,
    );
    expect(out.electricityDutyPkr).toBeCloseTo(
      keNovFixture.printedTotals.electricityDutyPkr,
      2,
    );
    expect(out.salesTaxPkr).toBeCloseTo(keNovFixture.printedTotals.salesTaxPkr, 2);
    expect(out.muctPkr).toBe(0);
    expect(out.currentMonthChargesPkr).toBeCloseTo(
      keNovFixture.printedTotals.currentMonthCharges,
      2,
    );
    expect(out.payableWithinDueDatePkr).toBe(
      keNovFixture.printedTotals.payableWithinDueDatePkr,
    );
    expect(out.latePaymentSurcharge5Pkr).toBeCloseTo(
      keNovFixture.printedTotals.latePaymentSurcharge5PercentPkr,
      2,
    );
    expect(out.latePaymentSurcharge10Pkr).toBeCloseTo(
      keNovFixture.printedTotals.latePaymentSurcharge10PercentPkr,
      2,
    );
  });

  it("applies the second protected tier (101-200) and MUCT Rs 20 for >100 units (Oct 2026 KE check)", () => {
    const out = billKElectricA1R({
      sanctionedLoadKw: 1,
      units: 131,
      status: "protected",
      qtaRatePerKwh: 0.5194,
      fcaRatePerKwh: 0,
      fcaUnits: 0,
    });

    // 100 * 10.54 + 31 * 13.01 = 1054 + 403.31 = 1457.31; fixed = 300; MUCT = 20
    expect(out.fixedPkr).toBeCloseTo(300.0, 2);
    expect(out.variablePkr).toBeCloseTo(1457.31, 2);
    expect(out.muctPkr).toBe(20);
  });

  it("reproduces the real K-Electric Dec 2026 271-unit Time-of-Use bill to the paisa", () => {
    const { inputs, printedLines, printedTotals } = keTouFixture;
    const printed = (id: string) =>
      printedLines.filter((l) => l.id === id).reduce((sum, l) => sum + l.amountPkr, 0);
    const out = billKElectricToU({
      sanctionedLoadKw: inputs.sanctionedLoadKw,
      mdiKw: inputs.mdiOffPeakKw,
      offPeakUnits: inputs.offPeakUnits,
      peakUnits: inputs.peakUnits,
      qtaLines: [
        { units: 36.13, ratePerKwh: 1.1948 },
        { units: 234.87, ratePerKwh: 0.5194 },
      ],
      fcaRatePerKwh: 2.86,
      previousDuesPkr: printedTotals.previousDuesPkr,
    });

    expect(out.fixedPkr).toBeCloseTo(printed("fixed"), 2);
    expect(out.variablePkr).toBeCloseTo(printed("variable_off_peak") + printed("variable_peak"), 2);
    expect(out.qtaPkr).toBeCloseTo(printed("qta"), 2);
    expect(out.fcaPkr).toBeCloseTo(printed("fca"), 2);
    expect(out.phlPkr).toBeCloseTo(printed("phl_surcharge"), 2);
    expect(out.electricityChargesPkr).toBeCloseTo(printedTotals.electricityCharges, 2);
    expect(out.electricityDutyPkr).toBeCloseTo(printedTotals.electricityDutyPkr, 2);
    expect(out.salesTaxPkr).toBeCloseTo(printedTotals.salesTaxPkr, 2);
    expect(out.muctPkr).toBe(printedTotals.muctKmcPkr);
    expect(out.currentMonthChargesPkr).toBeCloseTo(printedTotals.currentMonthCharges, 2);
    expect(out.payableWithinDueDatePkr).toBe(printedTotals.payableWithinDueDatePkr);
    expect(out.latePaymentSurcharge5Pkr).toBeCloseTo(printedTotals.latePaymentSurcharge5PercentPkr, 2);
    expect(out.latePaymentSurcharge10Pkr).toBeCloseTo(printedTotals.latePaymentSurcharge10PercentPkr, 2);
  });

  it("charges the PHL surcharge by status and MUCT by unit band, not one flat figure", () => {
    const base = { sanctionedLoadKw: 3, qtaRatePerKwh: 0, fcaRatePerKwh: 0, fcaUnits: 0 };
    const prot = billKElectricA1R({ ...base, units: 150, status: "protected" });
    const unprot = billKElectricA1R({ ...base, units: 250, status: "unprotected" });
    expect(prot.phlPkr).toBeCloseTo(150 * 0.43, 2);
    expect(prot.muctPkr).toBe(20);
    expect(unprot.phlPkr).toBeCloseTo(250 * 3.23, 2);
    expect(unprot.muctPkr).toBe(40);
  });

  it("matches the printed total of every real bill it claims to match", () => {
    expect(REAL_BILL_CHECKS.map((b) => b.units)).toEqual([131, 98, 271]);
    for (const bill of REAL_BILL_CHECKS) {
      expect(bill.computedPkr).toBeCloseTo(bill.printedPkr, 2);
    }
  });

  it("shows worked lines that add up to the engine's own subtotal", () => {
    const cases = [
      [98, 1, "protected"],
      [194, 3, "protected"],
      [201, 3, "unprotected"],
      [271, 12, "tou"],
      [271, 12, "tou", 42],
      [40, 1, "lifeline"],
    ] as const;
    for (const [units, kw, status, peakUnits] of cases) {
      const lines = workedBillLines(units, kw, status, peakUnits);
      const total = billDomesticMonth(units, kw, status, {
        offPeakShare: peakUnits === undefined ? undefined : (units - peakUnits) / units,
      }).subtotalBeforeTaxesPkr;
      expect(lines.reduce((sum, l) => sum + l.amountPkr, 0)).toBeCloseTo(total, 1);
    }
    expect(workedBillLines(271, 12, "tou", 42).map((l) => l.amountPkr)).toEqual([4050, 7907.37, 1967.7]);
  });
});

describe("R1 — DC/AC sizing ratio", () => {
  it("flags under-paneled (<0.90) and over-paneled (>1.35) quotes", () => {
    const under = checkR1SizingRatio({
      ...CASE_A_QUOTE,
      panelWatts: 500,
      panelCount: 16, // 8.0 kW on 10 kW inverter = 0.80
      inverterKw: 10,
    });
    expect(under.state).toBe("red_flag");

    const over = checkR1SizingRatio({
      ...CASE_A_QUOTE,
      panelWatts: 585,
      panelCount: 24, // 14.04 kW on 10 kW inverter = 1.404
      inverterKw: 10,
    });
    expect(over.state).toBe("red_flag");
  });

  it("passes Case A (1.003) and Case B (1.000) as looks_solid", () => {
    expect(checkR1SizingRatio(CASE_A_QUOTE).state).toBe("looks_solid");
    expect(checkR1SizingRatio(CASE_B_QUOTE).state).toBe("looks_solid");
  });

  it("returns cannot_check when inverterKw is missing", () => {
    const res = checkR1SizingRatio({ ...CASE_A_QUOTE, inverterKw: null });
    expect(res.state).toBe("cannot_check");
    expect(res.missingInput).toBeTruthy();
  });
});

describe("R2 — Fair Rs/Watt market band", () => {
  it("passes Case A (Rs 105.7/W on >7 kW on-grid) and Case B (Rs 145.6-154.1/W ex-battery on <=8 kW hybrid)", () => {
    const r2a = checkR2MarketBand(CASE_A_QUOTE);
    expect(r2a.state).toBe("looks_solid");
    expect(r2a.quoteValue).toContain("105.7");

    const r2b = checkR2MarketBand(CASE_B_QUOTE);
    expect(r2b.state).toBe("looks_solid");
    expect(r2b.quoteValue).toContain("145.6");
    expect(r2b.summary.toLowerCase()).toContain("public price lists");
  });

  it("flags >15% overpriced and >20% suspiciously cheap quotes", () => {
    const pricey = checkR2MarketBand({ ...CASE_A_QUOTE, totalPricePkr: 1_600_000 });
    expect(pricey.state).toBe("red_flag");

    const bait = checkR2MarketBand({ ...CASE_A_QUOTE, totalPricePkr: 550_000 });
    expect(bait.state).toBe("red_flag");
  });
});

describe("R3, R4, R5, R6, R9 & batteryValue() — Case A vs Case B", () => {
  it("flags Case A across R3 (export share), R4 (2yr payback claim), R5 (5 missing BOQ), R6 (outage + P-type), and amber R9", () => {
    const audit = auditQuote(CASE_A_QUOTE, {
      bill: FAMILY_LAHORE_10KW_BILL,
      answers: LAHORE_EVENING_ANSWERS,
    });

    const byId = Object.fromEntries(audit.rules.map((r) => [r.id, r]));
    expect(byId.R1.state).toBe("looks_solid");
    expect(byId.R2.state).toBe("looks_solid");
    expect(byId.R3.state).toBe("red_flag");
    expect(audit.energyBalance!.exportedShare).toBeGreaterThan(0.8);
    expect(byId.R4.state).toBe("red_flag");
    expect(audit.realisticPaybackYears!).toBeGreaterThan(6.5);
    expect(byId.R5.state).toBe("red_flag");
    expect(audit.missingBoq.missingOrUnclearCount).toBe(6); // 5 missing + 1 unclear structure
    expect(byId.R6.state).toBe("red_flag");
    // R9: panels 10.03 kW > 10 kW sanctioned load, inverter exactly 10 kW -> amber verify
    expect(byId.R9.state).toBe("cannot_check");
    expect(byId.R9.tone).toBe("amber");
    expect(byId.R9.summary.toLowerCase()).toContain("verify");
    expect(audit.batteryValue).toBeNull();
  });

  it("passes Case B BOQ (6/6 included), checks R9 solid, and computes batteryValue using the extracted Rs 255,000 line item", () => {
    const audit = auditQuote(CASE_B_QUOTE, {
      bill: FAMILY_LAHORE_10KW_BILL,
      answers: LAHORE_EVENING_ANSWERS,
    });

    const byId = Object.fromEntries(audit.rules.map((r) => [r.id, r]));
    expect(byId.R1.state).toBe("looks_solid");
    expect(byId.R2.state).toBe("looks_solid");
    expect(byId.R5.state).toBe("looks_solid");
    expect(audit.missingBoq.includedCount).toBe(6);
    expect(byId.R6.state).toBe("looks_solid");
    expect(byId.R9.state).toBe("looks_solid");

    expect(audit.batteryValue).not.toBeNull();
    expect(audit.batteryValue!.batteryCostSource).toBe("quoted_line_item");
    expect(audit.batteryValue!.batteryCostPkr).toBe(255_000);
    expect(audit.batteryValue!.extraAnnualSavingsPkr).toBeGreaterThan(0);
    expect(audit.batteryValue!.batteryOwnPaybackYears).not.toBeNull();
    expect(audit.batteryValue!.unpricedBenefitNote.toLowerCase()).toContain("outage");
  });

  it("reports batteryValue cannot_check when daytime load + generation leave zero evening shift savings", () => {
    const bv = batteryValue({
      dcKw: 6,
      batteryKwh: 5.12,
      batteryPricePkr: null,
      allInCostPkr: 1_150_000,
      annualGenKwh: 9650,
      annualConsumptionKwh: 1200,
      daytimeFactor: 1.0,
      sanctionedLoadKw: 10,
      monthlyUnits: Array(12).fill(100),
      annualMaintenancePkr: 9000,
    });

    expect(bv.state).toBe("cannot_check");
    expect(bv.batteryCostSource).toBe("market_benchmark_midpoint");
    expect(bv.batteryCostPkr).toBe(Math.round(5.12 * 49_000));
    expect(bv.summary).toBe("the battery adds no bill savings here");
  });

  it("checks R5 structure_spec using perKwMin/Max * dcKw when dcKw is known", () => {
    const res = checkR5MissingBoq({
      ...CASE_B_QUOTE,
      boq: { ...CASE_B_QUOTE.boq, structure_spec: "missing" },
    });
    // 6.0 kW DC * 8,000..18,000 = 48,000..108,000
    expect(res.summary.missingMinPkr).toBe(48_000);
    expect(res.summary.missingMaxPkr).toBe(108_000);
    expect(res.rule.state).toBe("cannot_check"); // 1 non-critical item missing
  });

  it("checks R6 flags on-grid with 2+ hrs outage and R9 red_flag when inverter > sanctioned load", () => {
    const r6 = checkR6OutageAndTech(
      { ...CASE_A_QUOTE, panelCellType: "n_type_topcon" },
      { ...LAHORE_EVENING_ANSWERS, dailyOutageHours: 3 },
    );
    expect(r6.state).toBe("red_flag");

    const r9Red = checkR9SanctionedLoad({
      ...CASE_A_QUOTE,
      inverterKw: 12,
      sanctionedLoadKw: 10,
    });
    expect(r9Red.state).toBe("red_flag");

    const r9Missing = checkR9SanctionedLoad({
      ...CASE_A_QUOTE,
      sanctionedLoadKw: null,
    });
    expect(r9Missing.state).toBe("cannot_check");
    expect(r9Missing.missingInput).toContain("sanctioned load");
  });
});

describe("R7 — Multi-quote normalization (compareQuotes)", () => {
  it("normalizes Case A and Case B by True All-In Cost and ranks Case B ahead", () => {
    const auditA = auditQuote(CASE_A_QUOTE, {
      bill: FAMILY_LAHORE_10KW_BILL,
      answers: LAHORE_EVENING_ANSWERS,
    });
    const auditB = auditQuote(CASE_B_QUOTE, {
      bill: FAMILY_LAHORE_10KW_BILL,
      answers: LAHORE_EVENING_ANSWERS,
    });

    const cmp = compareQuotes([auditA, auditB]);
    expect(cmp.rule.state).toBe("looks_solid");
    expect(cmp.rankings).toHaveLength(2);
    expect(cmp.rankings[0].quoteId).toBe("case-b");
    expect(cmp.bestQuoteId).toBe("case-b");
    // Case A's true all-in midpoint exceeds Case B's Rs 1,150,000 once missing BOQ items are added
    expect(auditA.missingBoq.trueAllInCostMidpointPkr!).toBeGreaterThan(
      auditB.missingBoq.trueAllInCostMidpointPkr!,
    );
  });
});

describe("R8 — 200-unit Protected Cliff forensics", () => {
  it("matches Case C (194 units, 3 kW, max 199 in previous 6 months -> 6 units headroom)", () => {
    const res = evaluateCliff({
      sanctionedLoadKw: 3,
      phase: "single",
      currentUnits: 194,
      monthlyUnitsHistory: [
        { month: "Aug 2025", units: 196 },
        { month: "Sep 2025", units: 190 },
        { month: "Oct 2025", units: 171 },
        { month: "Nov 2025", units: 148 },
        { month: "Dec 2025", units: 139 },
        { month: "Jan 2026", units: 142 },
        { month: "Feb 2026", units: 150 },
        { month: "Mar 2026", units: 163 },
        { month: "Apr 2026", units: 178 },
        { month: "May 2026", units: 192 },
        { month: "Jun 2026", units: 199 },
        { month: "Jul 2026", units: 194 },
      ],
    });

    expect(res.eligible).toBe(true);
    expect(res.status).toBe("protected");
    expect(res.headroomUnitsThisMonth).toBe(6);
    expect(res.maxUnitsInPrevious6Months).toBe(199);
    expect(res.singleUnitJumpEnergyPkr).toBeCloseTo(4298.1, 2);
    expect(res.ruleAsOf).toBe("2026-12-13");
    expect(res.dailyKwhBudget).toBeCloseTo(6 / 30, 2);
  });

  it("matches the real K-Electric Nov 2026 fixture expectedR8", () => {
    const res = evaluateCliff({
      sanctionedLoadKw: keNovFixture.inputs.sanctionedLoadKw,
      phase: "single",
      currentUnits: keNovFixture.inputs.unitsThisMonth,
      monthlyUnitsHistory: keNovFixture.inputs.history13Months,
    });

    expect(res.eligible).toBe(keNovFixture.expectedR8.eligible);
    expect(res.status).toBe(keNovFixture.expectedR8.status);
    expect(res.headroomUnitsThisMonth).toBe(keNovFixture.expectedR8.headroomUnitsThisMonth);
    expect(res.maxUnitsInPrevious6Months).toBe(keNovFixture.expectedR8.maxUnitsInPrevious6Months);
    expect(res.monthsOverThresholdInHistory).toBe(keNovFixture.expectedR8.monthsOver200InHistory);
    expect(res.lifeline).toBe(keNovFixture.expectedR8.lifeline);
  });

  it("never offers Protected status to the real Time-of-Use home, even after months under 200 units", () => {
    const res = evaluateCliff({
      sanctionedLoadKw: keTouFixture.inputs.sanctionedLoadKw,
      phase: null,
      currentUnits: keTouFixture.inputs.unitsThisMonth,
      monthlyUnitsHistory: keTouFixture.inputs.history13Months,
    });
    expect(res.eligible).toBe(keTouFixture.expectedR8.eligible);
    expect(res.status).toBe(keTouFixture.expectedR8.status);
    expect(res.headroomUnitsThisMonth).toBeNull();
    const message = buildCliffShareMessage(res);
    expect(message).toContain("Time-of-Use");
    expect(message).not.toContain("201");
  });

  it("trusts a printed Time-of-Use status when the bill does not show the sanctioned load", () => {
    const input = { sanctionedLoadKw: null, phase: null, currentUnits: 271, monthlyUnitsHistory: [] };
    expect(evaluateCliff({ ...input, statusPrinted: "tou" }).status).toBe("not_eligible");
    expect(evaluateCliff(input).status).toBe("cannot_check");
  });

  it("matches tariffs.json spike_190_to_205_then_190 lock-window fixture", () => {
    const spike = tariffs.workedExamples.find((w) => w.id === "spike_190_to_205_then_190")!;
    const res = evaluateCliff({
      sanctionedLoadKw: 3,
      phase: "single",
      currentUnits: 190,
      monthlyUnitsHistory: Array(6)
        .fill(null)
        .map((_, i) => ({ month: `M${i + 1}`, units: 190 })),
      hypotheticalBreachUnits: 205,
    });

    expect(res.lockWindowImpact).not.toBeNull();
    expect(res.lockWindowImpact!.extraInBreachMonthEnergyPkr).toBeCloseTo(
      spike.extraInBreachMonthPkr!,
      2,
    );
    expect(res.lockWindowImpact!.extraPerMonthForLockEnergyPkr).toBeCloseTo(
      spike.extraPerMonthForSixMonthsPkr!,
      2,
    );
    expect(res.lockWindowImpact!.totalExtraEnergyOnlyPkr).toBeCloseTo(
      spike.totalExtraEnergyOnlyPkr!,
      2,
    );
  });

  it("returns unprotected with recovery months remaining after a recent breach", () => {
    const res = evaluateCliff({
      sanctionedLoadKw: 2,
      phase: "single",
      currentUnits: 185,
      monthlyUnitsHistory: [
        { month: "Jan", units: 150 },
        { month: "Feb", units: 160 },
        { month: "Mar", units: 215 }, // breach 3 months before current
        { month: "Apr", units: 170 },
        { month: "May", units: 180 },
        { month: "Jun", units: 185 }, // current month
      ],
    });

    expect(res.status).toBe("unprotected");
    expect(res.recoveryMonthsRemaining).toBe(3);
  });

  it("rejects sanctioned load >= 5 kW as Time-of-Use (not eligible) and cannot_check when missing", () => {
    const tou = evaluateCliff({
      sanctionedLoadKw: 5,
      phase: "three",
      currentUnits: 120,
      monthlyUnitsHistory: [{ month: "Jun", units: 120 }],
    });
    expect(tou.eligible).toBe(false);
    expect(tou.status).toBe("not_eligible");
    expect(tou.headroomUnitsThisMonth).toBeNull();

    const missing = evaluateCliff({
      sanctionedLoadKw: null,
      phase: null,
      currentUnits: 150,
      monthlyUnitsHistory: [],
    });
    expect(missing.status).toBe("cannot_check");
    expect(missing.rule.missingInput).toContain("sanctioned load");
  });
});
