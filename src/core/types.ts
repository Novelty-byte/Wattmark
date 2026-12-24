export type RuleState = "red_flag" | "looks_solid" | "cannot_check";

export type SystemType = "on_grid" | "hybrid" | "off_grid";
export type PanelCellType = "n_type_topcon" | "p_type" | "unknown";
export type BoqStatus = "included" | "missing" | "unclear";
export type OccupancyProfile = "daytime_high" | "mixed" | "evening_only";
export type MeterType = "single_non_tou" | "three_tou" | "protected" | "unknown";
export type BoqItemKey =
  | "dc_spd"
  | "ac_spd"
  | "earthing_pits"
  | "dc_breakers_fuses"
  | "structure_spec"
  | "green_meter_fee";

export interface BoqInclusions {
  dc_spd: BoqStatus;
  ac_spd: BoqStatus;
  earthing_pits: BoqStatus;
  dc_breakers_fuses: BoqStatus;
  structure_spec: BoqStatus;
  green_meter_fee: BoqStatus;
}

export interface QuoteSpec {
  id: string;
  label: string;
  systemType: SystemType | null;
  totalPricePkr: number | null;
  panelBrand?: string;
  panelWatts: number | null;
  panelCount: number | null;
  panelCellType: PanelCellType;
  inverterBrand?: string;
  inverterKw: number | null;
  batteryKwh: number;
  /** Extracted battery line-item price if the quote lists it separately. */
  batteryPricePkr: number | null;
  claimedPaybackYears: number | null;
  claimedMonthlyUnits: number | null;
  sanctionedLoadKw: number | null;
  phase: "single" | "three" | null;
  boq: BoqInclusions;
}

export interface MonthlyUnitRecord {
  month: string;
  units: number;
}

export interface BillHistory {
  disco?: string;
  tariffCategory?: string;
  statusPrinted?: "protected" | "unprotected" | "lifeline" | "tou" | "unknown";
  sanctionedLoadKw: number | null;
  phase: "single" | "three" | null;
  currentUnits: number | null;
  /** Units used in peak hours. Only printed on Time-of-Use bills. */
  peakUnits?: number | null;
  currentBillPkr: number | null;
  /** Ordered oldest -> newest. Last element may be the current month. */
  monthlyUnitsHistory: MonthlyUnitRecord[];
  /** Optional fallback when no 12-month history table is available. */
  fallbackMonthlyUnits?: number | null;
}

export interface RealityAnswers {
  occupancy: OccupancyProfile;
  dailyOutageHours: number;
  meterType: MeterType;
  cityId: string;
}

export interface RuleResult {
  id: "R1" | "R2" | "R3" | "R4" | "R5" | "R6" | "R7" | "R8" | "R9";
  title: string;
  state: RuleState;
  /** Optional visual nuance: "amber" marks mild warnings or "verify with DISCO" states. */
  tone?: "red" | "amber" | "green" | "muted";
  missingInput?: string;
  quoteValue: string;
  benchmarkValue: string;
  impactPkr?: number;
  impactRangePkr?: [number, number];
  summary: string;
}

export interface BoqItemResult {
  key: BoqItemKey;
  label: string;
  status: BoqStatus;
  critical: boolean;
  addOnMinPkr: number;
  addOnMaxPkr: number;
  confidence: string;
}

export interface MissingBoqSummary {
  items: BoqItemResult[];
  includedCount: number;
  missingOrUnclearCount: number;
  missingMinPkr: number;
  missingMaxPkr: number;
  missingMidpointPkr: number;
  trueAllInCostMinPkr: number | null;
  trueAllInCostMaxPkr: number | null;
  trueAllInCostMidpointPkr: number | null;
}

export interface PaybackPoint {
  year: number;
  claimedCumulativePkr: number | null;
  realisticCumulativePkr: number;
  allInCostMidpointPkr: number;
}

export interface BatteryValueResult {
  state: "calculated" | "cannot_check";
  batteryKwh: number;
  batteryCostPkr: number;
  batteryCostSource: "quoted_line_item" | "market_benchmark_midpoint";
  paybackWithBatteryYears: number | null;
  paybackWithoutBatteryYears: number | null;
  annualSavingsWithBatteryPkr: number;
  annualSavingsWithoutBatteryPkr: number;
  extraAnnualSavingsPkr: number;
  batteryOwnPaybackYears: number | null;
  summary: string;
  unpricedBenefitNote: string;
}

export interface EnergyBalanceSummary {
  dcKw: number | null;
  cityId: string;
  cityName: string;
  annualGenKwh: number;
  annualConsumptionKwh: number;
  daytimeFactor: number;
  batteryShiftKwh: number;
  selfConsumedKwh: number;
  exportedKwh: number;
  exportedShare: number;
  exportRatePkrPerKwh: number;
  exportRateEffectiveFrom: string;
  isEstimate: boolean;
}

export interface QuoteAuditFindings {
  quoteId: string;
  label: string;
  dcKw: number | null;
  quotedPricePkr: number | null;
  rules: RuleResult[];
  counts: {
    redFlags: number;
    looksSolid: number;
    cannotCheck: number;
  };
  missingBoq: MissingBoqSummary;
  energyBalance: EnergyBalanceSummary | null;
  annualSavingsPkr: number | null;
  realisticPaybackYears: number | null;
  realisticPaybackRangeYears: [number, number] | null;
  fiveYearNetSavingsPkr: number | null;
  paybackCurve: PaybackPoint[];
  batteryValue: BatteryValueResult | null;
  assumptionsUsed: string[];
  dataAsOf: string;
}

export interface RankedQuoteComparison {
  quoteId: string;
  label: string;
  rank: number;
  quotedPricePkr: number | null;
  trueAllInCostMidpointPkr: number | null;
  trueAllInCostRangePkr: [number, number] | null;
  safetyScore: number;
  safetyTotal: number;
  realisticPaybackYears: number | null;
  fiveYearNetSavingsPkr: number | null;
  redFlags: number;
}

export interface QuoteComparisonResult {
  rule: RuleResult;
  rankings: RankedQuoteComparison[];
  bestQuoteId: string | null;
}

export interface MonthBillResult {
  status: "protected" | "unprotected" | "lifeline" | "tou";
  units: number;
  sanctionedLoadKw: number;
  energyPkr: number;
  fixedPkr: number;
  subtotalBeforeTaxesPkr: number;
  bandLabel: string;
}

/** One printed-bill style line: quantity x rate = amount. */
export interface WorkedBillLine {
  id: string;
  label: string;
  quantity: number;
  unit: "kW" | "units";
  ratePkr: number;
  amountPkr: number;
}

export interface KElectricBillBreakdown {
  fixedPkr: number;
  variablePkr: number;
  qtaPkr: number;
  fcaPkr: number;
  phlPkr: number;
  electricityChargesPkr: number;
  electricityDutyPkr: number;
  salesTaxPkr: number;
  muctPkr: number;
  taxesAndDutiesPkr: number;
  currentMonthChargesPkr: number;
  payableWithinDueDatePkr: number;
  latePaymentSurcharge5Pkr: number;
  latePaymentSurcharge10Pkr: number;
}

export interface CliffResult {
  rule: RuleResult;
  eligible: boolean;
  ineligibilityReason?: string;
  status: "protected" | "unprotected" | "lifeline" | "not_eligible" | "cannot_check";
  ruleAsOf: string;
  ruleChangeNote: string;
  thresholdUnits: number;
  lookbackMonths: number;
  penaltyMonthsOnBreach: number;
  currentUnits: number | null;
  maxUnitsInPrevious6Months: number | null;
  monthsOverThresholdInHistory: number;
  headroomUnitsThisMonth: number | null;
  dailyKwhBudget: number | null;
  recoveryMonthsRemaining: number | null;
  lifeline: boolean;
  lifelineReason: string;
  singleUnitJumpEnergyPkr: number;
  protected200EnergyPkr: number;
  unprotected201EnergyPkr: number;
  lockWindowImpact: {
    normalMonthlyUnits: number;
    breachMonthlyUnits: number;
    extraInBreachMonthEnergyPkr: number;
    extraPerMonthForLockEnergyPkr: number;
    totalExtraEnergyOnlyPkr: number;
  } | null;
  disclaimer: string;
}
