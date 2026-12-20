import type { Metadata } from "next";
import { AlertTriangle, ExternalLink } from "lucide-react";
import { GsapPageScope } from "@/components/gsap-motion";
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
  const maxCityYield = Math.max(...cityYields.cities.map((c) => c.annualKwhPerKwp));
  const sortedCities = [...cityYields.cities].sort(
    (a, b) => b.annualKwhPerKwp - a.annualKwhPerKwp,
  );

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
    <GsapPageScope className="space-y-8">
      <div
        data-gsap="hero"
        className="flex flex-col gap-3 border-b border-[var(--border)] pb-6 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <h1 className="text-[28px] leading-[1.15] font-semibold tracking-[-0.024em] text-[var(--surface-ink)]">
            CY2026 tariffs, yields &amp; market bands
          </h1>
          <p className="mt-1.5 max-w-[65ch] text-[14px] leading-relaxed text-[var(--foreground-secondary)]">
            Every threshold used by Wattmark lives in versioned JSON datasets with source links
            and verification dates. Base rates exclude monthly FCA/QTA, duty, and GST.
          </p>
        </div>
        <span className="shrink-0 font-mono text-xs text-[var(--foreground-muted)] tabular-nums">
          Verified {tariffs.verifiedOn}
        </span>
      </div>

      <aside
        data-gsap="hero"
        className="flex items-start gap-3 rounded-xl border border-amber-200 bg-[var(--status-amber-bg)] px-4 py-3.5 text-[13px] leading-relaxed text-[#5c3603]"
      >
        <AlertTriangle
          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-amber)]"
          strokeWidth={1.7}
        />
        <p>
          <span className="font-semibold">Rule-change notice (as of {tariffs.asOf}):</span>{" "}
          {tariffs.ruleChangeRisk.summary} Export rate Rs {prosumer.nappExportRatePkrPerKwh}/kWh
          applies to CY2026; NEPRA revises it annually.
        </p>
      </aside>

      {/* Compact numeric summary strip */}
      <section
        data-gsap="hero"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="wm-card-hover rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs text-[var(--foreground-muted)]">NAEPP export credit</p>
          <p className="mt-1.5 font-mono text-[28px] leading-none font-medium text-[var(--surface-ink)] tabular-nums">
            Rs {prosumer.nappExportRatePkrPerKwh.toFixed(2)}
          </p>
          <p className="mt-2 text-xs text-[var(--foreground-muted)]">
            Effective {prosumer.effectiveDate}
          </p>
        </div>
        <div className="wm-card-hover rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs text-[var(--foreground-muted)]">ToU off-peak import</p>
          <p className="mt-1.5 font-mono text-[28px] leading-none font-medium text-[var(--surface-ink)] tabular-nums">
            Rs {tou.offPeakRatePkrPerKwh.toFixed(2)}
          </p>
          <p className="mt-2 text-xs text-[var(--foreground-muted)]">
            Load 5 kW and above
          </p>
        </div>
        <div className="wm-card-hover rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs text-[var(--foreground-muted)]">ToU peak import</p>
          <p className="mt-1.5 font-mono text-[28px] leading-none font-medium text-[var(--surface-ink)] tabular-nums">
            Rs {tou.peakRatePkrPerKwh.toFixed(2)}
          </p>
          <p className="mt-2 text-xs text-[var(--foreground-muted)]">
            Fixed Rs {tou.fixedChargePkrPerKwMonth}/kW/mo
          </p>
        </div>
        <div className="wm-card-hover rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs text-[var(--foreground-muted)]">LiFePO4 battery band</p>
          <p className="mt-1.5 font-mono text-[28px] leading-none font-medium text-[var(--surface-ink)] tabular-nums">
            Rs 49k
          </p>
          <p className="mt-2 text-xs text-[var(--foreground-muted)]">
            Midpoint / kWh (44k–54k)
          </p>
        </div>
      </section>

      {/* Main data tables + animated PVGIS yield chart */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div
            data-gsap="reveal"
            className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-5 py-4">
              <div>
                <h2 className="text-[14px] font-semibold text-[var(--surface-ink)]">
                  Domestic Protected slabs (tiered)
                </h2>
                <p className="text-xs text-[var(--foreground-muted)]">
                  Load under 5 kW · previous 6 months each ≤{" "}
                  {tariffs.domesticProtectedRule.maxMonthlyUnits} kWh
                </p>
              </div>
              <span className="rounded-md bg-[var(--status-solid-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--status-solid)]">
                Matched 2 KE bills
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[var(--background)] text-xs text-[var(--foreground-muted)]">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Monthly band</th>
                    <th className="px-5 py-2.5 text-right font-medium">Rate (Rs/kWh)</th>
                    <th className="px-5 py-2.5 text-right font-medium">Fixed (Rs/kW/mo)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] font-mono text-[13px] tabular-nums">
                  {protectedSlabs.map((slab) => (
                    <tr key={`${slab.minUnits}-${slab.maxUnits}`}>
                      <td className="px-5 py-3 text-[var(--surface-ink)]">
                        {slab.minUnits}–{slab.maxUnits} units
                      </td>
                      <td className="px-5 py-3 text-right text-[var(--surface-ink)]">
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

          <div
            data-gsap="reveal"
            className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-5 py-4">
              <div>
                <h2 className="text-[14px] font-semibold text-[var(--surface-ink)]">
                  Domestic Unprotected slabs (non-tiered)
                </h2>
                <p className="text-xs text-[var(--foreground-muted)]">
                  Every unit in the month is billed at the highest band reached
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
                    <th className="px-5 py-2.5 text-right font-medium">Rate (Rs/kWh)</th>
                    <th className="px-5 py-2.5 text-right font-medium">Fixed (Rs/kW/mo)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] font-mono text-[13px] tabular-nums">
                  {unprotectedSlabs.map((slab) => (
                    <tr key={`${slab.minUnits}-${slab.maxUnits}`}>
                      <td className="px-5 py-3 text-[var(--surface-ink)]">
                        {slab.maxUnits >= 999999
                          ? `${slab.minUnits}+ units`
                          : `${slab.minUnits}–${slab.maxUnits} units`}
                      </td>
                      <td className="px-5 py-3 text-right text-[var(--surface-ink)]">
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

        {/* Right: GSAP-animated city solar yield bar list + Rs/W bands */}
        <div className="space-y-6 lg:col-span-5">
          <div
            data-gsap="reveal"
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
          >
            <h2 className="text-[14px] font-semibold text-[var(--surface-ink)]">
              Annual solar yield by city (PVGIS v5.3)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--foreground-muted)]">
              kWh per kWp / year · optimal tilt · 14% system loss
            </p>
            <ul className="mt-5 space-y-3.5">
              {sortedCities.map((city, idx) => {
                const pct = Math.round((city.annualKwhPerKwp / maxCityYield) * 100);
                return (
                  <li key={city.id}>
                    <div className="flex items-baseline justify-between gap-3 text-[13px]">
                      <span className="font-medium text-[var(--surface-ink)]">
                        {city.name}
                      </span>
                      <span className="font-mono text-xs text-[var(--foreground-secondary)] tabular-nums">
                        {city.annualKwhPerKwp.toLocaleString("en-PK")} · {city.optimalTiltDeg}°
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                      <div
                        data-gsap="bar"
                        className={`h-full origin-left rounded-full will-change-transform ${
                          idx === 0 ? "bg-[var(--accent)]" : "bg-[var(--surface-ink)]/70"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div
            data-gsap="reveal"
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
          >
            <h2 className="text-[14px] font-semibold text-[var(--surface-ink)]">
              Installed Rs/Watt bands (ex-battery)
            </h2>
            <p className="mt-0.5 text-xs text-[var(--foreground-muted)]">
              Public price lists ({marketBands.verifiedOn}); low-to-medium confidence.
            </p>
            <dl className="mt-4 divide-y divide-[var(--border)] text-[13px]">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[var(--foreground-secondary)]">On-grid ≤ 7 kW DC</dt>
                <dd className="font-mono font-medium text-[var(--surface-ink)] tabular-nums">
                  Rs {marketBands.systemCostPkrPerWattExBattery.on_grid.bySize.up_to_7_kw_dc.low}–
                  {marketBands.systemCostPkrPerWattExBattery.on_grid.bySize.up_to_7_kw_dc.high}/W
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[var(--foreground-secondary)]">On-grid &gt; 7 kW DC</dt>
                <dd className="font-mono font-medium text-[var(--surface-ink)] tabular-nums">
                  Rs {marketBands.systemCostPkrPerWattExBattery.on_grid.bySize.above_7_kw_dc.low}–
                  {marketBands.systemCostPkrPerWattExBattery.on_grid.bySize.above_7_kw_dc.high}/W
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[var(--foreground-secondary)]">Hybrid ≤ 8 kW DC</dt>
                <dd className="font-mono font-medium text-[var(--surface-ink)] tabular-nums">
                  Rs {marketBands.systemCostPkrPerWattExBattery.hybrid.bySize.up_to_8_kw_dc.low}–
                  {marketBands.systemCostPkrPerWattExBattery.hybrid.bySize.up_to_8_kw_dc.high}/W
                </dd>
              </div>
              <div className="flex items-center justify-between pt-2.5">
                <dt className="text-[var(--foreground-secondary)]">Hybrid &gt; 8 kW DC</dt>
                <dd className="font-mono font-medium text-[var(--surface-ink)] tabular-nums">
                  Rs {marketBands.systemCostPkrPerWattExBattery.hybrid.bySize.above_8_kw_dc.low}–
                  {marketBands.systemCostPkrPerWattExBattery.hybrid.bySize.above_8_kw_dc.high}/W
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Missing BOQ Add-Ons */}
      <section
        data-gsap="reveal"
        className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-5 py-4">
          <div>
            <h2 className="text-[14px] font-semibold text-[var(--surface-ink)]">
              Missing safety &amp; BOQ estimated add-on ranges
            </h2>
            <p className="text-xs text-[var(--foreground-muted)]">
              Sum when all 6 are missing:{" "}
              {formatPkr(marketBands.typicalMissingAddOnTotalPkr.allSixMissingMin)}–
              {formatPkr(marketBands.typicalMissingAddOnTotalPkr.allSixMissingMax)}
            </p>
          </div>
          <span className="text-xs text-[var(--foreground-muted)]">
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
                  <td className="px-5 py-3 text-[var(--surface-ink)]">{item.label}</td>
                  <td className="px-5 py-3 text-right font-mono text-[var(--surface-ink)] tabular-nums">
                    {formatPkr(item.min)}–{formatPkr(item.max)}
                    {item.perKwMin && item.perKwMax ? (
                      <span className="block text-[11px] text-[var(--foreground-muted)]">
                        or Rs {item.perKwMin.toLocaleString("en-PK")}–
                        {item.perKwMax.toLocaleString("en-PK")}/kW
                      </span>
                    ) : null}
                  </td>
                  <td className="px-5 py-3 text-right text-xs text-[var(--foreground-muted)]">
                    {item.confidence}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Primary Sources */}
      <section
        data-gsap="reveal"
        className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-6 text-xs text-[var(--foreground-muted)]"
      >
        <p>Verified by: {tariffs.verifiedBy}</p>
        <div className="flex flex-wrap gap-3">
          <a
            href={tariffs.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-[var(--foreground-secondary)] hover:text-[var(--accent)]"
          >
            NEPRA TRF-100
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href={cityYields.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-[var(--foreground-secondary)] hover:text-[var(--accent)]"
          >
            EU PVGIS v5.3
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href={cityYields.spotCheck.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-[var(--foreground-secondary)] hover:text-[var(--accent)]"
          >
            Global Solar Atlas
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </section>
    </GsapPageScope>
  );
}
