import { billKElectricA1R, billKElectricToU } from "@/core/billing";
import dec271 from "@/core/fixtures/k-electric-tou-dec-2026-271-units.json";
import nov98 from "@/core/fixtures/k-electric-a1r-nov-2026-98-units.json";
import oct131 from "@/core/fixtures/k-electric-a1r-oct-2026-131-units.json";

export interface RealBillCheck {
  id: string;
  month: string;
  units: number;
  status: "Protected" | "Time-of-Use";
  /** "Current month charges" as printed on the paper bill. */
  printedPkr: number;
  /** The same total, recalculated by the rule engine from the units and rates. */
  computedPkr: number;
}

function checkA1R(bill: typeof oct131 | typeof nov98, month: string): RealBillCheck {
  const line = (prefix: string) => bill.printedLines.find((l) => l.id.startsWith(prefix))!;
  const { inputs } = bill;
  return {
    id: bill.id,
    month,
    units: inputs.unitsThisMonth,
    status: "Protected",
    printedPkr: bill.printedTotals.currentMonthCharges,
    computedPkr: billKElectricA1R({
      sanctionedLoadKw: inputs.sanctionedLoadKw,
      units: inputs.unitsThisMonth,
      status: "protected",
      qtaRatePerKwh: line("qta").ratePkr,
      fcaRatePerKwh: line("fca").ratePkr,
      fcaUnits: inputs.fcaUnits,
    }).currentMonthChargesPkr,
  };
}

/** The three real K-Electric bills, recalculated live. Numbers only, no personal details. */
export const REAL_BILL_CHECKS: RealBillCheck[] = [
  checkA1R(oct131, "Oct 2026"),
  checkA1R(nov98, "Nov 2026"),
  {
    id: dec271.id,
    month: "Dec 2026",
    units: dec271.inputs.unitsThisMonth,
    status: "Time-of-Use",
    printedPkr: dec271.printedTotals.currentMonthCharges,
    computedPkr: billKElectricToU({
      sanctionedLoadKw: dec271.inputs.sanctionedLoadKw,
      mdiKw: dec271.inputs.mdiOffPeakKw,
      offPeakUnits: dec271.inputs.offPeakUnits,
      peakUnits: dec271.inputs.peakUnits,
      qtaLines: dec271.printedLines
        .filter((l) => l.id === "qta")
        .map((l) => ({ units: l.units, ratePerKwh: l.ratePkr })),
      fcaRatePerKwh: dec271.printedLines.find((l) => l.id === "fca")!.ratePkr,
    }).currentMonthChargesPkr,
  },
];
