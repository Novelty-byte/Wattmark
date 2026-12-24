import tariffsRaw from "@/data/tariffs.json";
import cityYieldsRaw from "@/data/city_yields.json";
import marketBandsRaw from "@/data/market_bands.json";
import type { BoqItemKey, OccupancyProfile } from "@/core/types";

export const tariffs = tariffsRaw;
export const cityYields = cityYieldsRaw;
export const marketBands = marketBandsRaw;

/**
 * Explicit engineering/modeling assumptions kept in one inspectable place.
 * None of these are regulatory rates; regulatory numbers live in src/data/*.json.
 */
export const MODEL_ASSUMPTIONS = {
  /** Daytime share of household consumption (NOT generation). */
  daytimeFactorByOccupancy: {
    daytime_high: 0.6,
    mixed: 0.4,
    evening_only: 0.3,
  } satisfies Record<OccupancyProfile, number>,
  /** LiFePO4 usable round-trip efficiency assumption (WATTMARK_BUILD_NOTES R3). */
  batteryRoundTripEfficiency: 0.9,
  /** Usable charge/discharge cycles per year assumption (WATTMARK_BUILD_NOTES R3). */
  batteryUsableDaysPerYear: 300,
  /** Conservative annual inverter/cleaning/maintenance reserve in PKR. */
  annualMaintenancePkrPerKw: 1500,
  /** Share of ToU household load assumed to fall in off-peak hours (daytime solar offsets off-peak). */
  touOffPeakDefaultLoadShare: 0.78,
  /** Default days in a billing month for daily kWh budget. */
  billingCycleDays: 30,
  /** Default fallback peak/maintenance assumptions summary. */
  labels: [
    "Battery shift assumes 90% round-trip efficiency and 300 usable days/year (assumption, not a guarantee).",
    "Daytime self-consumption share comes from your occupancy answer (mostly daytime 60%, mixed 40%, mostly evenings 30%).",
    "Annual maintenance reserve assumes Rs 1,500 per kW DC/year (cleaning & minor servicing).",
    "Savings are calculated on base NEPRA tariff slabs before taxes, FCA, and QTA.",
  ],
} as const;

export const MANDATORY_BOQ_ITEMS: ReadonlyArray<{
  key: BoqItemKey;
  critical: boolean;
}> = [
  { key: "dc_spd", critical: true },
  { key: "ac_spd", critical: false },
  { key: "earthing_pits", critical: true },
  { key: "dc_breakers_fuses", critical: true },
  { key: "structure_spec", critical: false },
  { key: "green_meter_fee", critical: false },
] as const;

export function getBatteryBenchmarkMidpoint(): number {
  return Math.round(
    (marketBands.lithiumBatteryPkrPerKwh.low + marketBands.lithiumBatteryPkrPerKwh.high) / 2,
  );
}

export function getCityYield(cityId: string) {
  return (
    cityYields.cities.find((c) => c.id === cityId.toLowerCase()) ??
    cityYields.cities.find((c) => c.id === "lahore")!
  );
}

export function getMarketSizeBand(systemType: "on_grid" | "hybrid", dcKw: number) {
  if (systemType === "on_grid") {
    return dcKw <= 7
      ? {
          label: "on-grid up to 7 kW DC",
          ...marketBands.systemCostPkrPerWattExBattery.on_grid.bySize.up_to_7_kw_dc,
        }
      : {
          label: "on-grid above 7 kW DC",
          ...marketBands.systemCostPkrPerWattExBattery.on_grid.bySize.above_7_kw_dc,
        };
  }

  return dcKw <= 8
    ? {
        label: "hybrid up to 8 kW DC",
        ...marketBands.systemCostPkrPerWattExBattery.hybrid.bySize.up_to_8_kw_dc,
      }
    : {
        label: "hybrid above 8 kW DC",
        ...marketBands.systemCostPkrPerWattExBattery.hybrid.bySize.above_8_kw_dc,
      };
}
