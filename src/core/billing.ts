import { tariffs, MODEL_ASSUMPTIONS } from "@/core/data";
import type { KElectricBillBreakdown, MonthBillResult } from "@/core/types";

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function isToUConsumer(sanctionedLoadKw: number | null): boolean {
  if (sanctionedLoadKw === null) return false;
  return sanctionedLoadKw >= tariffs.domesticProtectedRule.eligibility.sanctionedLoadKwMustBeBelow;
}

/**
 * Computes base monthly electricity charge (energy + fixed, before FCA/QTA/GST/duty).
 * - Protected: tiered (first 100 @ Rs 10.54, units 101-200 @ Rs 13.01; fixed by band reached).
 * - Unprotected: non-tiered (every unit billed at the rate of the band reached).
 * - Lifeline: single band rate, no slab benefit; minimum charge applies if no fixed charge.
 * - Time-of-Use (sanctioned load >= 5 kW): peak/off-peak rates + fixed on max(50% load, MDI).
 */
export function billDomesticMonth(
  rawUnits: number,
  sanctionedLoadKw: number,
  status: "protected" | "unprotected" | "lifeline" | "tou",
  options?: {
    phase?: "single" | "three" | null;
    offPeakShare?: number;
    mdiKw?: number;
  },
): MonthBillResult {
  const units = Math.max(0, rawUnits);
  const loadKw = Math.max(0, sanctionedLoadKw);

  if (status === "tou" || isToUConsumer(loadKw)) {
    const tou = tariffs.domesticSanctionedLoad5kwAndAbove;
    const offPeakShare = Math.min(
      1,
      Math.max(0, options?.offPeakShare ?? MODEL_ASSUMPTIONS.touOffPeakDefaultLoadShare),
    );
    const offPeakUnits = units * offPeakShare;
    const peakUnits = units - offPeakUnits;
    const energyPkr = round2(
      offPeakUnits * tou.offPeakRatePkrPerKwh + peakUnits * tou.peakRatePkrPerKwh,
    );
    const billingKw = Math.max(loadKw * 0.5, options?.mdiKw ?? 0);
    const fixedPkr = round2(billingKw * tou.fixedChargePkrPerKwMonth);
    return {
      status: "tou",
      units,
      sanctionedLoadKw: loadKw,
      energyPkr,
      fixedPkr,
      subtotalBeforeTaxesPkr: round2(energyPkr + fixedPkr),
      bandLabel: `ToU (${Math.round(offPeakShare * 100)}% off-peak)`,
    };
  }

  if (status === "lifeline") {
    const slabs = tariffs.domesticSlabsSanctionedLoadUpTo5kw.lifeline;
    const slab =
      slabs.find((s) => units >= s.minUnits && units <= s.maxUnits) ??
      slabs[slabs.length - 1];
    const rawEnergy = round2(units * slab.ratePkrPerKwh);
    const minCharge =
      options?.phase === "three"
        ? tariffs.otherMonthlyCharges.minimumMonthlyChargeThreePhasePkr
        : tariffs.otherMonthlyCharges.minimumMonthlyChargeSinglePhasePkr;
    const energyPkr = Math.max(rawEnergy, units === 0 ? minCharge : rawEnergy);
    return {
      status: "lifeline",
      units,
      sanctionedLoadKw: loadKw,
      energyPkr,
      fixedPkr: 0,
      subtotalBeforeTaxesPkr: energyPkr,
      bandLabel: `Lifeline ${slab.minUnits}–${slab.maxUnits}`,
    };
  }

  if (status === "protected") {
    const slabs = tariffs.domesticSlabsSanctionedLoadUpTo5kw.protected;
    const first = slabs[0];
    const second = slabs[1];
    const tier1Units = Math.min(units, first.maxUnits);
    const tier2Units = Math.max(0, Math.min(units, second.maxUnits) - first.maxUnits);
    const overflowUnits = Math.max(0, units - second.maxUnits);

    const energyPkr = round2(
      tier1Units * first.ratePkrPerKwh +
        (tier2Units + overflowUnits) * second.ratePkrPerKwh,
    );
    const reached = units > first.maxUnits ? second : first;
    const fixedPkr = round2(loadKw * reached.fixedChargePkrPerKwMonth);

    return {
      status: "protected",
      units,
      sanctionedLoadKw: loadKw,
      energyPkr,
      fixedPkr,
      subtotalBeforeTaxesPkr: round2(energyPkr + fixedPkr),
      bandLabel:
        units > first.maxUnits
          ? `Protected tiered (1–${units})`
          : `Protected (1–100)`,
    };
  }

  // Unprotected: non-telescopic (every unit at the rate of the band reached)
  const unprotectedSlabs = tariffs.domesticSlabsSanctionedLoadUpTo5kw.unprotected;
  const band =
    unprotectedSlabs.find((s) => units >= s.minUnits && units <= s.maxUnits) ??
    (units === 0 ? unprotectedSlabs[0] : unprotectedSlabs[unprotectedSlabs.length - 1]);

  const energyPkr = round2(units * band.ratePkrPerKwh);
  const fixedPkr = round2(loadKw * band.fixedChargePkrPerKwMonth);
  const maxLabel = band.maxUnits >= 999999 ? `${band.minUnits}+` : `${band.minUnits}–${band.maxUnits}`;

  return {
    status: "unprotected",
    units,
    sanctionedLoadKw: loadKw,
    energyPkr,
    fixedPkr,
    subtotalBeforeTaxesPkr: round2(energyPkr + fixedPkr),
    bandLabel: `Unprotected ${maxLabel}`,
  };
}

/**
 * Reproduces K-Electric A1-R bill line-by-line per tariffs.json billFormulaKElectricA1R.
 * Verified to the paisa against the real Nov 2026 (98 units) and Oct 2026 (131 units) bills.
 */
export function billKElectricA1R(params: {
  sanctionedLoadKw: number;
  units: number;
  status: "protected" | "unprotected" | "lifeline";
  qtaRatePerKwh: number;
  fcaRatePerKwh: number;
  fcaUnits: number;
  previousDuesPkr?: number;
}): KElectricBillBreakdown {
  const base = billDomesticMonth(params.units, params.sanctionedLoadKw, params.status);
  const phlRate = tariffs.taxesAndFees.additionalSurchargePHL.value;
  const dutyRate = tariffs.taxesAndFees.electricityDutyPercent.value / 100;
  const gstRate = tariffs.taxesAndFees.gstPercent.value / 100;

  const qtaPkr = round2(params.units * params.qtaRatePerKwh);
  const fcaPkr = round2(params.fcaUnits * params.fcaRatePerKwh);
  const phlPkr = round2(params.units * phlRate);

  const electricityChargesPkr = round2(
    base.fixedPkr + base.energyPkr + qtaPkr + fcaPkr + phlPkr,
  );
  const electricityDutyPkr = round2((electricityChargesPkr - base.fixedPkr) * dutyRate);
  const salesTaxPkr = round2((electricityChargesPkr + electricityDutyPkr) * gstRate);
  const muctPkr = params.units > 100 ? 20 : 0;

  const taxesAndDutiesPkr = round2(electricityDutyPkr + salesTaxPkr);
  const currentMonthChargesPkr = round2(electricityChargesPkr + taxesAndDutiesPkr + muctPkr);
  const payableWithinDueDatePkr = Math.round(
    currentMonthChargesPkr + (params.previousDuesPkr ?? 0),
  );

  return {
    fixedPkr: base.fixedPkr,
    variablePkr: base.energyPkr,
    qtaPkr,
    fcaPkr,
    phlPkr,
    electricityChargesPkr,
    electricityDutyPkr,
    salesTaxPkr,
    muctPkr,
    taxesAndDutiesPkr,
    currentMonthChargesPkr,
    payableWithinDueDatePkr,
    latePaymentSurcharge5Pkr: round2(electricityChargesPkr * 0.05),
    latePaymentSurcharge10Pkr: round2(electricityChargesPkr * 0.1),
  };
}

/**
 * Re-bills one month under NEPRA (Prosumer) Regulations, 2026 Reg 14(1):
 * - Imports (consumption - selfConsumed) billed at applicable tariff.
 * - Exports credited as money at NAEPP rate (from tariffs.json) and subtracted.
 */
export function netBillMonthPkr(params: {
  consumptionUnits: number;
  selfConsumedUnits: number;
  exportedUnits: number;
  sanctionedLoadKw: number;
  preSolarStatus: "protected" | "unprotected" | "lifeline" | "tou";
  exportRatePkrPerKwh: number;
}): number {
  const imports = Math.max(0, params.consumptionUnits - params.selfConsumedUnits);
  if (params.preSolarStatus === "tou" || isToUConsumer(params.sanctionedLoadKw)) {
    const tou = tariffs.domesticSanctionedLoad5kwAndAbove;
    // Daytime solar displaces off-peak consumption first (WATTMARK_BUILD_NOTES R4).
    const before = billDomesticMonth(
      params.consumptionUnits,
      params.sanctionedLoadKw,
      "tou",
    );
    const avoidedImportPkr = params.selfConsumedUnits * tou.offPeakRatePkrPerKwh;
    const exportCreditPkr = params.exportedUnits * params.exportRatePkrPerKwh;
    return before.energyPkr + before.fixedPkr - avoidedImportPkr - exportCreditPkr;
  }

  const importBill = billDomesticMonth(
    imports,
    params.sanctionedLoadKw,
    params.preSolarStatus,
  );
  const exportCreditPkr = params.exportedUnits * params.exportRatePkrPerKwh;
  return importBill.energyPkr + importBill.fixedPkr - exportCreditPkr;
}
