import type { ExtractFieldName, ExtractionField, ExtractionResult } from "@/lib/extract-schema";

export type FieldMeta = {
  value: string;
  found: boolean;
  confidence: "high" | "low";
  quote: string;
  needsReview: boolean;
};

export interface QuoteDraft {
  id: string;
  label: string;
  sourceName: string;
  previewUrls: string[];
  extractionMode?: "structured" | "json_fallback" | "manual";
  extractionError?: string;
  documentType?: ExtractionResult["documentType"];
  confirmed: boolean;
  fields: Record<ExtractFieldName, FieldMeta>;
}

export interface MonthlyUnitEntry {
  month: string;
  units: string;
}

export interface BillDraft {
  sourceName: string;
  previewUrls: string[];
  entryMethod: "upload" | "manual";
  extractionMode?: "structured" | "json_fallback" | "manual";
  extractionError?: string;
  documentType?: ExtractionResult["documentType"];
  confirmed: boolean;
  fields: Record<ExtractFieldName, FieldMeta>;
  monthlyUnits: MonthlyUnitEntry[];
}

export const QUOTE_FIELD_GROUPS: Array<{
  title: string;
  fields: Array<{
    name: ExtractFieldName;
    label: string;
    placeholder?: string;
    kind: "text" | "number" | "select";
    options?: Array<{ value: string; label: string }>;
    critical?: boolean;
  }>;
}> = [
  {
    title: "System & pricing",
    fields: [
      {
        name: "system_type",
        label: "System type",
        kind: "select",
        options: [
          { value: "", label: "Unknown" },
          { value: "on_grid", label: "On-grid" },
          { value: "hybrid", label: "Hybrid" },
          { value: "off_grid", label: "Off-grid" },
        ],
        critical: true,
      },
      {
        name: "total_price_pkr",
        label: "Total quoted price (PKR)",
        placeholder: "e.g. 1060000",
        kind: "number",
        critical: true,
      },
      {
        name: "claimed_payback_years",
        label: "Claimed payback (years)",
        placeholder: "e.g. 2",
        kind: "text",
      },
      {
        name: "claimed_monthly_units",
        label: "Claimed monthly units",
        placeholder: "e.g. 1200",
        kind: "text",
      },
      {
        name: "sanctioned_load_kw",
        label: "Sanctioned load (kW)",
        placeholder: "e.g. 10",
        kind: "number",
        critical: true,
      },
      {
        name: "phase",
        label: "Phase",
        kind: "select",
        options: [
          { value: "", label: "Unknown" },
          { value: "single", label: "Single phase" },
          { value: "three", label: "Three phase" },
        ],
      },
    ],
  },
  {
    title: "Panels, inverter & battery",
    fields: [
      { name: "panel_brand", label: "Panel brand", placeholder: "e.g. Longi", kind: "text" },
      { name: "panel_watts", label: "Panel wattage (W)", placeholder: "e.g. 585", kind: "number", critical: true },
      { name: "panel_count", label: "Panel count", placeholder: "e.g. 17", kind: "number", critical: true },
      {
        name: "panel_cell_type",
        label: "Panel cell type",
        kind: "select",
        options: [
          { value: "", label: "Unknown" },
          { value: "n_type_topcon", label: "N-Type TOPCon" },
          { value: "p_type", label: "P-Type (PERC)" },
          { value: "unknown", label: "Unspecified" },
        ],
      },
      { name: "inverter_brand", label: "Inverter brand", placeholder: "e.g. Solis", kind: "text" },
      { name: "inverter_kw", label: "Inverter size (kW)", placeholder: "e.g. 10", kind: "number", critical: true },
      { name: "battery_kwh", label: "Battery size (kWh)", placeholder: "0 if none", kind: "number" },
      { name: "battery_price_pkr", label: "Battery line price (PKR)", placeholder: "If listed separately", kind: "number" },
    ],
  },
  {
    title: "Safety & BOQ items",
    fields: [
      { name: "includes_dc_spd", label: "DC SPD", kind: "select", options: boqOptions(), critical: true },
      { name: "includes_ac_spd", label: "AC SPD", kind: "select", options: boqOptions(), critical: true },
      { name: "includes_earthing", label: "Dedicated earthing pits", kind: "select", options: boqOptions(), critical: true },
      { name: "includes_breakers", label: "DC breakers & fuses", kind: "select", options: boqOptions(), critical: true },
      { name: "includes_structure", label: "Structure spec (gauge/galv.)", kind: "select", options: boqOptions(), critical: true },
      { name: "includes_green_meter", label: "Green-meter & DISCO fee", kind: "select", options: boqOptions(), critical: true },
    ],
  },
];

export const BILL_FIELDS: Array<{
  name: ExtractFieldName;
  label: string;
  placeholder?: string;
  kind: "text" | "number" | "select";
  options?: Array<{ value: string; label: string }>;
  critical?: boolean;
}> = [
  { name: "disco", label: "Utility (DISCO / K-Electric)", placeholder: "e.g. LESCO", kind: "text" },
  { name: "tariff_category", label: "Tariff category", placeholder: "e.g. A1-R", kind: "text" },
  {
    name: "protected_status",
    label: "Protected status",
    kind: "select",
    options: [
      { value: "", label: "Unknown" },
      { value: "protected", label: "Protected" },
      { value: "unprotected", label: "Unprotected" },
      { value: "lifeline", label: "Lifeline" },
      { value: "tou", label: "Time-of-Use (ToU)" },
      { value: "unknown", label: "Unclear" },
    ],
    critical: true,
  },
  { name: "sanctioned_load_kw", label: "Sanctioned load (kW)", placeholder: "e.g. 3", kind: "number", critical: true },
  {
    name: "phase",
    label: "Phase",
    kind: "select",
    options: [
      { value: "", label: "Unknown" },
      { value: "single", label: "Single phase" },
      { value: "three", label: "Three phase" },
    ],
  },
  { name: "current_units", label: "Units this month", placeholder: "e.g. 194", kind: "number", critical: true },
  { name: "peak_units", label: "Peak units (Time-of-Use only)", placeholder: "If listed", kind: "number" },
  { name: "current_bill_pkr", label: "Current bill (PKR)", placeholder: "e.g. 4160", kind: "number" },
];

function boqOptions() {
  return [
    { value: "unclear", label: "Unclear" },
    { value: "included", label: "Included (with spec)" },
    { value: "missing", label: "Missing / not listed" },
  ];
}

const ALL_NAMES: ExtractFieldName[] = [
  "system_type",
  "total_price_pkr",
  "inverter_brand",
  "inverter_kw",
  "panel_brand",
  "panel_watts",
  "panel_count",
  "panel_cell_type",
  "battery_kwh",
  "battery_price_pkr",
  "claimed_payback_years",
  "claimed_monthly_units",
  "includes_earthing",
  "includes_dc_spd",
  "includes_ac_spd",
  "includes_breakers",
  "includes_structure",
  "includes_green_meter",
  "disco",
  "tariff_category",
  "protected_status",
  "sanctioned_load_kw",
  "phase",
  "current_units",
  "peak_units",
  "current_bill_pkr",
  "monthly_units_history",
];

export function createEmptyFields(): Record<ExtractFieldName, FieldMeta> {
  const out = {} as Record<ExtractFieldName, FieldMeta>;
  for (const name of ALL_NAMES) {
    out[name] = {
      value: "",
      found: false,
      confidence: "low",
      quote: "",
      needsReview: false,
    };
  }
  return out;
}

export function createEmptyMonthlyUnits(count = 12): MonthlyUnitEntry[] {
  const now = new Date();
  const entries: MonthlyUnitEntry[] = [];
  for (let i = count; i >= 1; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const label = d.toLocaleDateString("en-PK", { month: "short", year: "2-digit" });
    entries.push({ month: label, units: "" });
  }
  return entries;
}

/**
 * Merges extraction fields from one or more pages (later pages only fill fields
 * that were not yet found with high confidence).
 */
export function mergeExtractionResults(results: ExtractionResult[]): ExtractionResult {
  const byName = new Map<ExtractFieldName, ExtractionField>();
  let docType: ExtractionResult["documentType"] = "unreadable";

  for (const res of results) {
    if (res.documentType === "solar_quote" || res.documentType === "disco_bill") {
      docType = res.documentType;
    } else if (docType === "unreadable" && res.documentType === "other") {
      docType = "other";
    }

    for (const field of res.fields) {
      const existing = byName.get(field.name);
      if (!existing) {
        byName.set(field.name, field);
        continue;
      }
      if (!existing.found && field.found) {
        byName.set(field.name, field);
        continue;
      }
      if (
        existing.found &&
        existing.confidence === "low" &&
        field.found &&
        field.confidence === "high"
      ) {
        byName.set(field.name, field);
      }
    }
  }

  return {
    documentType: docType,
    fields: Array.from(byName.values()),
  };
}

export function applyExtractionToFields(
  result: ExtractionResult,
  criticalNames: ExtractFieldName[],
): Record<ExtractFieldName, FieldMeta> {
  const fields = createEmptyFields();
  const criticalSet = new Set(criticalNames);

  for (const f of result.fields) {
    const isMissing = !f.found || f.value.trim() === "";
    const isUnclearBoq =
      f.name.startsWith("includes_") && f.value.trim().toLowerCase() === "unclear";
    fields[f.name] = {
      value: f.value,
      found: f.found,
      confidence: f.confidence,
      quote: f.quote,
      needsReview:
        isUnclearBoq ||
        f.confidence === "low" ||
        (criticalSet.has(f.name) && isMissing),
    };
  }

  for (const crit of criticalNames) {
    if (!fields[crit].found || fields[crit].value.trim() === "") {
      fields[crit].needsReview = true;
    }
  }

  return fields;
}

export function parseMonthlyUnitsHistory(raw: string): MonthlyUnitEntry[] {
  if (!raw.trim()) return createEmptyMonthlyUnits(12);
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return createEmptyMonthlyUnits(12);
    const cleaned = parsed
      .map((item, idx) => {
        if (typeof item === "number" && Number.isFinite(item)) {
          return { month: `M-${parsed.length - idx}`, units: String(Math.round(item)) };
        }
        if (item && typeof item === "object") {
          const obj = item as { month?: unknown; units?: unknown };
          const month = typeof obj.month === "string" && obj.month.trim() ? obj.month.trim() : `M-${parsed.length - idx}`;
          const units =
            typeof obj.units === "number" || typeof obj.units === "string"
              ? String(obj.units).replace(/[^\d.]/g, "")
              : "";
          return { month, units };
        }
        return null;
      })
      .filter((x): x is MonthlyUnitEntry => x !== null);

    if (cleaned.length === 0) return createEmptyMonthlyUnits(12);
    return cleaned.slice(-12);
  } catch {
    return createEmptyMonthlyUnits(12);
  }
}

export const QUOTE_CRITICAL_FIELDS: ExtractFieldName[] = [
  "system_type",
  "total_price_pkr",
  "panel_watts",
  "panel_count",
  "inverter_kw",
  "sanctioned_load_kw",
  "includes_dc_spd",
  "includes_ac_spd",
  "includes_earthing",
  "includes_breakers",
  "includes_structure",
  "includes_green_meter",
];

export const BILL_CRITICAL_FIELDS: ExtractFieldName[] = [
  "protected_status",
  "sanctioned_load_kw",
  "current_units",
];
