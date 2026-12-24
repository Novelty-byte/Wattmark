import type { BillDraft, QuoteDraft } from "@/lib/audit-draft";
import type {
  BillHistory,
  BoqStatus,
  PanelCellType,
  QuoteSpec,
  SystemType,
} from "@/core/types";

function toNum(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/,/g, "").replace(/[^\d.-]/g, "");
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function toBoqStatus(raw: string | undefined): BoqStatus {
  const v = (raw ?? "").trim().toLowerCase();
  if (v === "included") return "included";
  if (v === "missing") return "missing";
  return "unclear";
}

function toSystemType(raw: string | undefined): SystemType | null {
  const v = (raw ?? "").trim().toLowerCase();
  if (v === "on_grid" || v === "hybrid" || v === "off_grid") return v;
  return null;
}

function toCellType(raw: string | undefined): PanelCellType {
  const v = (raw ?? "").trim().toLowerCase();
  if (v === "n_type_topcon") return "n_type_topcon";
  if (v === "p_type") return "p_type";
  return "unknown";
}

function toPhase(raw: string | undefined): "single" | "three" | null {
  const v = (raw ?? "").trim().toLowerCase();
  if (v === "single") return "single";
  if (v === "three") return "three";
  return null;
}

export function quoteDraftToSpec(draft: QuoteDraft): QuoteSpec {
  const f = draft.fields;
  return {
    id: draft.id,
    label: draft.label,
    systemType: toSystemType(f.system_type.value),
    totalPricePkr: toNum(f.total_price_pkr.value),
    panelBrand: f.panel_brand.value.trim() || undefined,
    panelWatts: toNum(f.panel_watts.value),
    panelCount: toNum(f.panel_count.value),
    panelCellType: toCellType(f.panel_cell_type.value),
    inverterBrand: f.inverter_brand.value.trim() || undefined,
    inverterKw: toNum(f.inverter_kw.value),
    batteryKwh: Math.max(0, toNum(f.battery_kwh.value) ?? 0),
    batteryPricePkr: toNum(f.battery_price_pkr.value),
    claimedPaybackYears: toNum(f.claimed_payback_years.value),
    claimedMonthlyUnits: toNum(f.claimed_monthly_units.value),
    sanctionedLoadKw: toNum(f.sanctioned_load_kw.value),
    phase: toPhase(f.phase.value),
    boq: {
      dc_spd: toBoqStatus(f.includes_dc_spd.value),
      ac_spd: toBoqStatus(f.includes_ac_spd.value),
      earthing_pits: toBoqStatus(f.includes_earthing.value),
      dc_breakers_fuses: toBoqStatus(f.includes_breakers.value),
      structure_spec: toBoqStatus(f.includes_structure.value),
      green_meter_fee: toBoqStatus(f.includes_green_meter.value),
    },
  };
}

export function billDraftToHistory(draft: BillDraft): BillHistory {
  const f = draft.fields;
  const statusRaw = f.protected_status.value.trim().toLowerCase();
  const statusPrinted =
    statusRaw === "protected" ||
    statusRaw === "unprotected" ||
    statusRaw === "lifeline" ||
    statusRaw === "tou"
      ? statusRaw
      : "unknown";

  const monthlyUnitsHistory = draft.monthlyUnits
    .map((m) => ({ month: m.month, units: toNum(m.units) }))
    .filter((m): m is { month: string; units: number } => m.units !== null && m.units >= 0);

  return {
    disco: f.disco.value.trim() || undefined,
    tariffCategory: f.tariff_category.value.trim() || undefined,
    statusPrinted,
    sanctionedLoadKw: toNum(f.sanctioned_load_kw.value),
    phase: toPhase(f.phase.value),
    currentUnits: toNum(f.current_units.value),
    peakUnits: toNum(f.peak_units.value),
    currentBillPkr: toNum(f.current_bill_pkr.value),
    monthlyUnitsHistory,
  };
}
