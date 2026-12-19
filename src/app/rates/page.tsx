import type { Metadata } from "next";
import { ExternalLink, AlertTriangle } from "lucide-react";
import tariffs from "@/data/tariffs.json";
import cityYields from "@/data/city_yields.json";
import marketBands from "@/data/market_bands.json";

export const metadata: Metadata = {
  title: "2026 Rates & Yields",
  description:
    "Sourced NEPRA CY2026 domestic slabs, NAEPP export rate, PVGIS city solar yields, and public market price bands.",
};

function formatPkr(val: number): string {
  return `Rs ${val.toLocaleString("en-PK")}`;
}

export default function RatesPage() {
  const prosumer = tariffs.prosumerNetBilling;
  const tou = tariffs.domesticSanctionedLoad5kwAndAbove;
  const protectedSlabs = tariffs.domesticSlabsSanctionedLoadUpTo5kw.protected;
  const unprotectedSlabs = tariffs.domesticSlabsSanctionedLoadUpTo5kw.unprotected;
  const boqEntries = Object.entries(marketBands.missingBoqEstimatedAddOnPkr) as Array<
    [
      string,
      {
        label: string;
        min: number;
        max: number;
        perKwMin?: number;
        perKwMax?: number;
        confidence: string;
      },
    ]
  >;

  return (
    <div className="wm-enter space-y-6">
      {/* Header summary */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-medium text-[var(--accent)]">
            Verified data · Read-only reference
          </p>
          <h2 className="mt-1 text-[24px] leading-tight font-semibold tracking-[-0.02em] text-[#04245c]">
            CY2026 Pakistan tariffs, yields &amp; market bands
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-[var(--foreground-secondary)]">
            Every threshold used by Wattmark lives in versioned JSON datasets with source links
            and verification dates. Base rates exclude monthly FCA/QTA, duty, and GST unless
            noted.
          </p>
        </div>
        <span className="shrink-0 font-mono text-xs text-[var(--foreground-muted)] tabular-nums">
          Checked on {tariffs.verifiedOn}
        </span>
      </div>

      {/* Rule change caveat */}
      <aside className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3.5 text-[13px] leading-relaxed text-amber-950">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#a16207]" strokeWidth={1.7} />
        <div>
          <p className="font-medium">Rule-change notice (as of {tariffs.asOf})</p>
          <p className="mt-0.5 text-amber-900/90">
            {tariffs.ruleChangeRisk.summary} Export rate Rs {prosumer.nappExportRatePkrPerKwh}/kWh
            applies to CY2026; NEPRA sets a new rate each calendar year.
          </p>
        </div>
      </aside>

      {/* Top KPI row */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs text-[var(--foreground-muted)]">NAEPP export credit</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#04245c] tabular-nums">
            Rs {prosumer.nappExportRatePkrPerKwh.toFixed(2)}
          </p>
          <p className="mt-1 text-[11px] text-[var(--foreground-muted)]">
            Effective {prosumer.effectiveDate} · CY2026
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs text-[var(--foreground-muted)]">ToU off-peak import</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#04245c] tabular-nums">
            Rs {tou.offPeakRatePkrPerKwh.toFixed(2)}
          </p>
          <p className="mt-1 text-[11px] text-[var(--foreground-muted)]">
            Sanctioned load 5 kW and above
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs text-[var(--foreground-muted)]">ToU peak import</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#04245c] tabular-nums">
            Rs {tou.peakRatePkrPerKwh.toFixed(2)}
          </p>
          <p className="mt-1 text-[11px] text-[var(--foreground-muted)]">
            Fixed Rs {tou.fixedChargePkrPerKwMonth}/kW/mo
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs text-[var(--foreground-muted)]">Battery benchmark</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#04245c] tabular-nums">
            Rs 44k–54k
          </p>
          <p className="mt-1 text-[11px] text-[var(--foreground-muted)]">
            per kWh LiFePO4 (midpoint Rs 49k)
          </p>
        </div>
      </section>

      {/* Slabs Grid */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* Protected & Unprotected Slabs */}
        <div className="space-y-6 lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-5 py-4">
              <div>
                <h3 className="text-sm font-semibold text-[var(--foreground)]">
                  Domestic Protected slabs (tiered)
                </h3>
                <p className="text-xs text-[var(--foreground-muted)]">
                  Load under 5 kW · previous 6 months each ≤ {tariffs.domesticProtectedRule.maxMonthlyUnits} kWh
                </p>
              </div>
              <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-[#157347]">
                Confirmed on 2 KE bills
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[var(--background)] text-xs text-[var(--foreground-muted)]">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Monthly band</th>
                    <th className="px-5 py-2.5 text-right font-medium">Base rate (Rs/kWh)</th>
                    <th className="px-5 py-2.5 text-right font-medium">Fixed (Rs/kW/mo)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] font-mono text-[13px] tabular-nums">
                  {protectedSlabs.map((slab) => (
                    <tr key={`${slab.minUnits}-${slab.maxUnits}`}>
                      <td className="px-5 py-3 text-[var(--foreground)]">
                        {slab.minUnits}–{slab.maxUnits} units
                      </td>
                      <td className="px-5 py-3 text-right text-[#04245c]">
                        {slab.ratePkrPerKwh.toFixed(2)}
                      </td>
                      <td className="px-5 py-3 text-right text-[var(--foreground-secondary)]">
                        {slab.fixedChargePkrPerKwMonth}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-5 py-4">
              <div>
                <h3 className="text-sm font-semibold text-[var(--foreground)]">
                  Domestic Unprotected slabs (non-tiered)
                </h3>
                <p className="text-xs text-[var(--foreground-muted)]">
                  Whole month billed at the rate of the highest band reached
                </p>
              </div>
              <span className="font-mono text-[11px] text-[var(--foreground-muted)]">
                S.R.O. 279(I)/2026
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[var(--background)] text-xs text-[var(--foreground-muted)]">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Monthly band</th>
                    <th className="px-5 py-2.5 text-right font-medium">Base rate (Rs/kWh)</th>
                    <th className="px-5 py-2.5 text-right font-medium">Fixed (Rs/kW/mo)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] font-mono text-[13px] tabular-nums">
                  {unprotectedSlabs.map((slab) => (
                    <tr key={`${slab.minUnits}-${slab.maxUnits}`}>
                      <td className="px-5 py-3 text-[var(--foreground)]">
                        {slab.maxUnits >= 999999
                          ? `${slab.minUnits}+ units`
                          : `${slab.minUnits}–${slab.maxUnits} units`}
                      </td>
                      <td className="px-5 py-3 text-right text-[#04245c]">
                        {slab.ratePkrPerKwh.toFixed(2)}
                      </td>
                      <td className="px-5 py-3 text-right text-[var(--foreground-secondary)]">
                        {slab.fixedChargePkrPerKwMonth}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right: City Yields & System Price Bands */}
        <div className="space-y-6 lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
            <div className="border-b border-[var(--border)] px-5 py-4">
              <h3 className="text-sm font-semibold text-[var(--foreground)]">
                City solar yields (PVGIS v5.3)
              </h3>
              <p className="text-xs text-[var(--foreground-muted)]">
                Annual kWh per kWp · optimal tilt · 14% system loss
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[var(--background)] text-xs text-[var(--foreground-muted)]">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">City</th>
                    <th className="px-5 py-2.5 text-right font-medium">Annual</th>
                    <th className="px-5 py-2.5 text-right font-medium">Tilt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] text-[13px] tabular-nums">
                  {cityYields.cities.map((city) => (
                    <tr key={city.id}>
                      <td className="px-5 py-2.5 font-medium text-[var(--foreground)]">
                        {city.name}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono text-[#04245c]">
                        {city.annualKwhPerKwp.toLocaleString("en-PK")}
                      </td>
                      <td className="px-5 py-2.5 text-right font-mono text-[var(--foreground-muted)]">
                        {city.optimalTiltDeg}°
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <h3 className="text-sm font-semibold text-[var(--foreground)]">
              Installed Rs/Watt bands (ex-battery)
            </h3>
            <p className="mt-0.5 text-xs text-[var(--foreground-muted)]">
              Public retail price lists ({marketBands.verifiedOn}); low-to-medium confidence.
            </p>
            <dl className="mt-4 space-y-3 text-[13px]">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
                <dt className="text-[var(--foreground-secondary)]">On-grid ≤ 7 kW DC</dt>
                <dd className="font-mono font-medium text-[#04245c] tabular-nums">
                  Rs {marketBands.systemCostPkrPerWattExBattery.on_grid.bySize.up_to_7_kw_dc.low}–
                  {marketBands.systemCostPkrPerWattExBattery.on_grid.bySize.up_to_7_kw_dc.high}/W
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
                <dt className="text-[var(--foreground-secondary)]">On-grid &gt; 7 kW DC</dt>
                <dd className="font-mono font-medium text-[#04245c] tabular-nums">
                  Rs {marketBands.systemCostPkrPerWattExBattery.on_grid.bySize.above_7_kw_dc.low}–
                  {marketBands.systemCostPkrPerWattExBattery.on_grid.bySize.above_7_kw_dc.high}/W
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
                <dt className="text-[var(--foreground-secondary)]">Hybrid ≤ 8 kW DC</dt>
                <dd className="font-mono font-medium text-[#04245c] tabular-nums">
                  Rs {marketBands.systemCostPkrPerWattExBattery.hybrid.bySize.up_to_8_kw_dc.low}–
                  {marketBands.systemCostPkrPerWattExBattery.hybrid.bySize.up_to_8_kw_dc.high}/W
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-[var(--foreground-secondary)]">Hybrid &gt; 8 kW DC</dt>
                <dd className="font-mono font-medium text-[#04245c] tabular-nums">
                  Rs {marketBands.systemCostPkrPerWattExBattery.hybrid.bySize.above_8_kw_dc.low}–
                  {marketBands.systemCostPkrPerWattExBattery.hybrid.bySize.above_8_kw_dc.high}/W
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Missing BOQ Add-On Cost Ranges */}
      <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-[var(--foreground)]">
              Missing safety &amp; BOQ estimated add-on ranges
            </h3>
            <p className="text-xs text-[var(--foreground-muted)]">
              Sum when all 6 are missing:{" "}
              {formatPkr(marketBands.typicalMissingAddOnTotalPkr.allSixMissingMin)}–
              {formatPkr(marketBands.typicalMissingAddOnTotalPkr.allSixMissingMax)}
            </p>
          </div>
          <span className="font-mono text-[11px] text-[var(--foreground-muted)]">
            Green meter is lowest confidence
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[var(--background)] text-xs text-[var(--foreground-muted)]">
              <tr>
                <th className="px-5 py-2.5 font-medium">Item</th>
                <th className="px-5 py-2.5 text-right font-medium">Range (PKR)</th>
                <th className="px-5 py-2.5 text-right font-medium">Confidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)] text-[13px]">
              {boqEntries.map(([key, item]) => (
                <tr key={key}>
                  <td className="px-5 py-3 text-[var(--foreground)]">{item.label}</td>
                  <td className="px-5 py-3 text-right font-mono text-[#04245c] tabular-nums">
                    {formatPkr(item.min)}–{formatPkr(item.max)}
                    {item.perKwMin && item.perKwMax ? (
                      <span className="block text-[11px] text-[var(--foreground-muted)]">
                        or Rs {item.perKwMin.toLocaleString("en-PK")}–
                        {item.perKwMax.toLocaleString("en-PK")}/kW
                      </span>
                    ) : null}
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-[11px] text-[var(--foreground-muted)]">
                    {item.confidence}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Primary Sources */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h3 className="text-sm font-semibold text-[var(--foreground)]">Primary sources &amp; provenance</h3>
        <div className="mt-3 flex flex-wrap gap-3 text-xs">
          <a
            href={tariffs.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border)] px-3 py-1.5 font-medium text-[var(--foreground-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            NEPRA TRF-100 (11 Feb 2026)
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href={cityYields.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border)] px-3 py-1.5 font-medium text-[var(--foreground-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            EU PVGIS v5.3 API
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href={cityYields.spotCheck.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border)] px-3 py-1.5 font-medium text-[var(--foreground-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            Global Solar Atlas spot-check
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-[var(--foreground-muted)]">
          Verified by: {tariffs.verifiedBy} · Data files live in <code className="font-mono">src/data/</code>.
        </p>
      </section>
    </div>
  );
}
