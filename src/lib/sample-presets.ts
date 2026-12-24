import {
  createEmptyFields,
  type BillDraft,
  type QuoteDraft,
} from "@/lib/audit-draft";
import type { RealityAnswers } from "@/core/types";
import touBill from "@/core/fixtures/k-electric-tou-dec-2026-271-units.json";

export const DEFAULT_REALITY_ANSWERS: RealityAnswers = {
  occupancy: "evening_only",
  dailyOutageHours: 2,
  meterType: "three_tou",
  cityId: "lahore",
};

function makeQuote(
  id: string,
  label: string,
  sourceName: string,
  values: Partial<
    Record<keyof ReturnType<typeof createEmptyFields>, { value: string; quote: string }>
  >,
): QuoteDraft {
  const fields = createEmptyFields();
  for (const [k, entry] of Object.entries(values)) {
    const key = k as keyof typeof fields;
    if (!entry) continue;
    fields[key] = {
      value: entry.value,
      found: entry.value !== "",
      confidence: "high",
      quote: entry.quote,
      needsReview: false,
    };
  }
  return {
    id,
    label,
    sourceName,
    previewUrls: [],
    extractionMode: "manual",
    documentType: "solar_quote",
    confirmed: true,
    fields,
  };
}

export function buildSampleCaseAQuote(): QuoteDraft {
  return makeQuote(
    "sample-case-a",
    "Quote A (10.03 kW On-Grid)",
    "Sample 10 kW quote (made up)",
    {
      system_type: { value: "on_grid", quote: "10 kW On-Grid Solar System (Net Billing)" },
      total_price_pkr: { value: "1060000", quote: "TOTAL 1,060,000" },
      panel_watts: { value: "590", quote: "Mono PERC solar panels 590W (P-type)" },
      panel_count: { value: "17", quote: "17 pcs" },
      panel_cell_type: { value: "p_type", quote: "Mono PERC solar panels 590W (P-type)" },
      inverter_kw: { value: "10", quote: "On-grid inverter 10 kW (3-phase)" },
      battery_kwh: { value: "0", quote: "No battery" },
      claimed_payback_years: { value: "2", quote: "Payback in only 2 years" },
      sanctioned_load_kw: { value: "10", quote: "Sanctioned load: 10 kW" },
      phase: { value: "three", quote: "3-phase" },
      includes_dc_spd: { value: "missing", quote: "" },
      includes_ac_spd: { value: "missing", quote: "" },
      includes_earthing: { value: "missing", quote: "" },
      includes_breakers: { value: "missing", quote: "" },
      includes_structure: { value: "unclear", quote: "Mounting structure (standard)" },
      includes_green_meter: { value: "missing", quote: "" },
    },
  );
}

export function buildSampleCaseBQuote(): QuoteDraft {
  return makeQuote(
    "sample-case-b",
    "Quote B (6.0 kW Hybrid)",
    "Sample 6 kW hybrid quote (made up)",
    {
      system_type: { value: "hybrid", quote: "6.0 kW Hybrid Solar System" },
      total_price_pkr: { value: "1150000", quote: "Grand Total PKR 1,150,000" },
      panel_watts: { value: "600", quote: "N-Type TOPCon 600W Bifacial" },
      panel_count: { value: "10", quote: "10 panels" },
      panel_cell_type: { value: "n_type_topcon", quote: "N-Type TOPCon" },
      inverter_kw: { value: "6", quote: "6 kW Hybrid Inverter" },
      battery_kwh: { value: "5.12", quote: "5.12 kWh LiFePO4 Battery" },
      battery_price_pkr: { value: "255000", quote: "LiFePO4 5.12 kWh: Rs 255,000" },
      claimed_payback_years: { value: "5.5", quote: "Est. payback 5-6 years" },
      sanctioned_load_kw: { value: "10", quote: "Sanctioned load: 10 kW" },
      phase: { value: "three", quote: "3-phase" },
      includes_dc_spd: { value: "included", quote: "DC SPD included" },
      includes_ac_spd: { value: "included", quote: "AC SPD included" },
      includes_earthing: { value: "included", quote: "3 chemical earthing pits" },
      includes_breakers: { value: "included", quote: "DC breakers & string fuses" },
      includes_structure: {
        value: "included",
        quote: "Hot-dip galvanized 14-gauge elevated",
      },
      includes_green_meter: {
        value: "included",
        quote: "Bidirectional meter & DISCO fee",
      },
    },
  );
}

export function buildSampleLahoreBill(): BillDraft {
  const fields = createEmptyFields();
  fields.disco = {
    value: "LESCO",
    found: true,
    confidence: "high",
    quote: "Synthetic 10 kW ToU profile",
    needsReview: false,
  };
  fields.tariff_category = {
    value: "A-1 (ToU)",
    found: true,
    confidence: "high",
    quote: "Time-of-Use",
    needsReview: false,
  };
  fields.protected_status = {
    value: "tou",
    found: true,
    confidence: "high",
    quote: "ToU (>= 5 kW)",
    needsReview: false,
  };
  fields.sanctioned_load_kw = {
    value: "10",
    found: true,
    confidence: "high",
    quote: "10 kW",
    needsReview: false,
  };
  fields.phase = {
    value: "three",
    found: true,
    confidence: "high",
    quote: "Three phase",
    needsReview: false,
  };
  fields.current_units = {
    value: "550",
    found: true,
    confidence: "high",
    quote: "550 kWh",
    needsReview: false,
  };

  return {
    sourceName: "Sample 10 kW Lahore bill (made up)",
    previewUrls: [],
    entryMethod: "manual",
    extractionMode: "manual",
    documentType: "disco_bill",
    confirmed: true,
    fields,
    monthlyUnits: [
      { month: "Jan 26", units: "300" },
      { month: "Feb 26", units: "300" },
      { month: "Mar 26", units: "400" },
      { month: "Apr 26", units: "500" },
      { month: "May 26", units: "650" },
      { month: "Jun 26", units: "700" },
      { month: "Jul 26", units: "700" },
      { month: "Aug 26", units: "650" },
      { month: "Sep 26", units: "550" },
      { month: "Oct 26", units: "350" },
      { month: "Nov 26", units: "300" },
      { month: "Dec 26", units: "300" },
    ],
  };
}

export function buildSampleCaseCBill(): BillDraft {
  const fields = createEmptyFields();
  fields.disco = {
    value: "SAMPLE DISCO",
    found: true,
    confidence: "high",
    quote: "SAMPLE POWER DISTRIBUTION CO.",
    needsReview: false,
  };
  fields.tariff_category = {
    value: "A-1 Residential",
    found: true,
    confidence: "high",
    quote: "Tariff: A-1 Residential",
    needsReview: false,
  };
  fields.protected_status = {
    value: "protected",
    found: true,
    confidence: "high",
    quote: "PROTECTED CONSUMER",
    needsReview: false,
  };
  fields.sanctioned_load_kw = {
    value: "3",
    found: true,
    confidence: "high",
    quote: "Sanctioned load: 3 kW",
    needsReview: false,
  };
  fields.phase = {
    value: "single",
    found: true,
    confidence: "high",
    quote: "Phase: Single",
    needsReview: false,
  };
  fields.current_units = {
    value: "194",
    found: true,
    confidence: "high",
    quote: "194",
    needsReview: false,
  };
  fields.current_bill_pkr = {
    value: "4160.37",
    found: true,
    confidence: "high",
    quote: "4,160.37",
    needsReview: false,
  };

  return {
    sourceName: "Sample 194-unit bill (made up)",
    previewUrls: [],
    entryMethod: "manual",
    extractionMode: "manual",
    documentType: "disco_bill",
    confirmed: true,
    fields,
    monthlyUnits: [
      { month: "Aug 25", units: "196" },
      { month: "Sep 25", units: "190" },
      { month: "Oct 25", units: "171" },
      { month: "Nov 25", units: "148" },
      { month: "Dec 25", units: "139" },
      { month: "Jan 26", units: "142" },
      { month: "Feb 26", units: "150" },
      { month: "Mar 26", units: "163" },
      { month: "Apr 26", units: "178" },
      { month: "May 26", units: "192" },
      { month: "Jun 26", units: "199" },
      { month: "Jul 26", units: "194" },
    ],
  };
}

function monthLabel(isoMonth: string): string {
  const [year, month] = isoMonth.split("-").map(Number);
  return `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][month - 1]} ${String(year).slice(2)}`;
}

/** The real K-Electric Time-of-Use bill, figures only. The photo itself is not shipped with the app. */
export function buildRealTouBill(): BillDraft {
  const { inputs, printedTotals } = touBill;
  const fields = createEmptyFields();
  const read = (value: string, quote: string) => ({
    value,
    found: true,
    confidence: "high" as const,
    quote,
    needsReview: false,
  });
  fields.disco = read("K-Electric", "K-Electric");
  fields.tariff_category = read("Residential Time-of-Use", "Variable Peak / Variable Off Peak");
  fields.protected_status = read("tou", "Variable Peak / Variable Off Peak");
  fields.sanctioned_load_kw = read(
    String(inputs.sanctionedLoadKw),
    "Not printed. Worked out from Fixed Charges 6 x 675.00 (50% of load)",
  );
  fields.current_units = read(String(inputs.unitsThisMonth), "229 off peak + 42 peak");
  fields.peak_units = read(String(inputs.peakUnits), "Variable Peak 42 x 46.85");
  fields.current_bill_pkr = read(String(printedTotals.currentMonthCharges), "18,820.86");

  return {
    sourceName: "Real K-Electric bill, Dec 2026 (figures only)",
    previewUrls: [],
    entryMethod: "manual",
    extractionMode: "manual",
    documentType: "disco_bill",
    confirmed: true,
    fields,
    monthlyUnits: inputs.history13Months
      .slice(-12)
      .map((m) => ({ month: monthLabel(m.month), units: String(m.units) })),
  };
}
