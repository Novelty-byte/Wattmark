import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { BillChecks } from "@/components/bill-checks";
import { PageTitle } from "@/components/flow-bar";
import { Seen } from "@/components/seen";
import { Sheet, SheetHeader, Statement, StatementRow } from "@/components/ui/sheet";
import tariffs from "@/data/tariffs.json";
import cityYields from "@/data/city_yields.json";
import marketBands from "@/data/market_bands.json";
import { formatDate, formatPkr } from "@/lib/format";

export const metadata: Metadata = {
  title: "2026 rates and yields",
  description:
    "Sourced NEPRA CY2026 domestic slabs, NAEPP export rate, PVGIS city solar yields, and public market price bands.",
};

const TH = "px-4 py-2 font-medium sm:px-5";
const TD = "px-4 py-2 sm:px-5";

const units = (min: number, max: number) => (max >= 999999 ? `${min} and up` : `${min}–${max}`);

function Slabs({
  title,
  note,
  slabs,
}: {
  title: string;
  note: string;
  slabs: Array<{
    minUnits: number;
    maxUnits: number;
    ratePkrPerKwh: number;
    fixedChargePkrPerKwMonth: number;
  }>;
}) {
  return (
    <section>
      <SheetHeader title={title} note={note} />
      <table className="w-full text-left text-[14px]">
        <thead className="bg-sunken text-[13px] text-ink-3">
          <tr className="border-b border-line">
            <th className={TH}>Units a month</th>
            <th className={`${TH} text-right`}>Rs per unit</th>
            <th className={`${TH} text-right`}>Fixed, Rs per kW</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {slabs.map((slab) => (
            <tr key={slab.minUnits} className="transition-colors duration-150 hover:bg-accent-soft">
              <th scope="row" className={`${TD} font-medium`}>
                {units(slab.minUnits, slab.maxUnits)}
              </th>
              <td className={`${TD} text-right font-semibold`}>{slab.ratePkrPerKwh.toFixed(2)}</td>
              <td className={`${TD} text-right text-ink-2`}>
                {slab.fixedChargePkrPerKwMonth === 0 ? "None" : slab.fixedChargePkrPerKwMonth}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export default function RatesPage() {
  const prosumer = tariffs.prosumerNetBilling;
  const tou = tariffs.domesticSanctionedLoad5kwAndAbove;
  const slabs = tariffs.domesticSlabsSanctionedLoadUpTo5kw;
  const taxes = tariffs.taxesAndFees;
  const current = tariffs.adjustmentsInForce.filter((a) => a.billingMonths.includes("2026-12"));
  const perWatt = marketBands.systemCostPkrPerWattExBattery;
  const cities = [...cityYields.cities].sort((a, b) => b.annualKwhPerKwp - a.annualKwhPerKwp);
  const best = cities[0].annualKwhPerKwp;
  const boq = Object.entries(marketBands.missingBoqEstimatedAddOnPkr) as Array<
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
  const sources = [
    { label: "NEPRA tariff decision (TRF-100)", href: tariffs.sourceUrl },
    { label: "PVGIS v5.3 solar yields", href: cityYields.sourceUrl },
    { label: "Global Solar Atlas", href: cityYields.spotCheck.url },
    { label: "Karachi municipal charge", href: taxes.municipalChargeKMC.source },
  ];

  return (
    <div className="wrap space-y-5 py-7 lg:py-9">
      <PageTitle
        title="The rates behind every figure"
        lead={`Checked on ${formatDate(tariffs.verifiedOn)}. ${tariffs.ruleChangeRisk.summary}`}
      />

      <Sheet className="grid divide-y divide-line lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        <Slabs
          title="Unprotected homes, under 5 kW"
          note="The whole month is billed at the highest band you reach"
          slabs={slabs.unprotected}
        />
        <div className="divide-y divide-line">
          <Slabs
            title="Protected homes, under 5 kW"
            note={`Each of the last six months at ${tariffs.domesticProtectedRule.maxMonthlyUnits} units or less. Billed band by band`}
            slabs={slabs.protected}
          />
          <Slabs
            title="Lifeline homes"
            note="The lowest rates, for very small users"
            slabs={slabs.lifeline}
          />
        </div>
      </Sheet>

      <Sheet className="grid divide-y divide-line lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        <section>
          <SheetHeader title="Time-of-Use homes, 5 kW and up" note="No Protected rate at any usage" />
          <div className="px-4 py-1.5 sm:px-5">
            <Statement>
              <StatementRow label="Off-peak unit" value={`Rs ${tou.offPeakRatePkrPerKwh.toFixed(2)}`} />
              <StatementRow label="Peak unit" value={`Rs ${tou.peakRatePkrPerKwh.toFixed(2)}`} />
              <StatementRow
                label="Fixed charge"
                working="half your load, or your highest demand"
                value={`Rs ${tou.fixedChargePkrPerKwMonth} per kW`}
              />
              <StatementRow
                strong
                label="Solar unit you send to the grid"
                working={`since ${formatDate(prosumer.effectiveDate)}`}
                value={`Rs ${prosumer.nappExportRatePkrPerKwh.toFixed(2)}`}
              />
            </Statement>
          </div>
        </section>
        <section>
          <SheetHeader title="Added on top" note="K-Electric bills, December 2026" />
          <div className="px-4 py-1.5 sm:px-5">
            <Statement>
              {current.map((a) => (
                <StatementRow
                  key={a.kind}
                  label={a.kind === "QTA" ? "Quarterly adjustment" : "Fuel adjustment"}
                  value={`Rs ${a.ratePkrPerKwh} a unit`}
                />
              ))}
              <StatementRow
                label="Debt surcharge (PHL)"
                working={`Rs ${taxes.additionalSurchargePHL.protectedValue} if Protected`}
                value={`Rs ${taxes.additionalSurchargePHL.unprotectedValue} a unit`}
              />
              <StatementRow label="Electricity duty" value={`${taxes.electricityDutyPercent.value}%`} />
              <StatementRow label="GST" value={`${taxes.gstPercent.value}%`} />
              <StatementRow
                label="Municipal charge, Karachi"
                working="free to 100 units, 20 to 200, 40 to 300"
                value="Rs 0–300"
              />
            </Statement>
          </div>
        </section>
      </Sheet>

      <Sheet>
        <SheetHeader
          title="Tested on real bills"
          note="Three K-Electric bills, recalculated from these rates. None is a slab-rate Unprotected bill yet"
        />
        <BillChecks />
      </Sheet>

      <Sheet className="grid divide-y divide-line lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        <section>
          <SheetHeader title="Units a year from each kW of panels" note="PVGIS, best tilt, 14% losses" />
          <Seen as="ul" replay className="px-4 py-3 text-[14px] sm:px-5">
            {cities.map((city, i) => (
              <li key={city.id} className="grid grid-cols-[96px_1fr_auto] items-center gap-3 py-1.5">
                <span className="font-medium text-ink">{city.name}</span>
                <span
                  className="sweep h-3 rounded-r bg-accent"
                  style={
                    {
                      width: `${(city.annualKwhPerKwp / best) * 100}%`,
                      "--d": `${i * 60}ms`,
                    } as React.CSSProperties
                  }
                />
                <span className="text-right text-ink-2">
                  {city.annualKwhPerKwp.toLocaleString("en-PK")}
                  <span className="ml-2 text-ink-3">{city.optimalTiltDeg}°</span>
                </span>
              </li>
            ))}
          </Seen>
        </section>
        <section>
          <SheetHeader
            title="Installed price per watt, without battery"
            note={`Public price lists, ${formatDate(marketBands.verifiedOn)}. Rough bands, not quotes`}
          />
          <div className="px-4 py-1.5 sm:px-5">
            <Statement>
              {(
                [
                  ["On-grid, up to 7 kW", perWatt.on_grid.bySize.up_to_7_kw_dc],
                  ["On-grid, above 7 kW", perWatt.on_grid.bySize.above_7_kw_dc],
                  ["Hybrid, up to 8 kW", perWatt.hybrid.bySize.up_to_8_kw_dc],
                  ["Hybrid, above 8 kW", perWatt.hybrid.bySize.above_8_kw_dc],
                ] as const
              ).map(([label, band]) => (
                <StatementRow key={label} label={label} value={`Rs ${band.low}–${band.high}`} />
              ))}
              <StatementRow label="Lithium battery, per kWh" value="Rs 44,000–54,000" />
            </Statement>
          </div>
        </section>
      </Sheet>

      <Sheet>
        <SheetHeader
          title="What missing items usually add"
          note={`All six missing: ${formatPkr(marketBands.typicalMissingAddOnTotalPkr.allSixMissingMin)} to ${formatPkr(marketBands.typicalMissingAddOnTotalPkr.allSixMissingMax)}`}
        />
        <table className="w-full text-left text-[14px]">
          <thead className="bg-sunken text-[13px] text-ink-3">
            <tr className="border-b border-line">
              <th className={TH}>Item</th>
              <th className={`${TH} text-right`}>Range</th>
              <th className={`${TH} hidden text-right sm:table-cell`}>Confidence</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {boq.map(([key, item]) => (
              <tr key={key} className="transition-colors duration-150 hover:bg-accent-soft">
                <th scope="row" className={`${TD} font-medium`}>
                  {item.label}
                </th>
                <td className={`${TD} text-right font-semibold`}>
                  <span className="whitespace-nowrap">
                    {formatPkr(item.min)}–{item.max.toLocaleString("en-PK")}
                  </span>
                  {item.perKwMin && item.perKwMax ? (
                    <span className="block text-[13px] font-normal text-ink-3">
                      or Rs {item.perKwMin.toLocaleString("en-PK")}–
                      {item.perKwMax.toLocaleString("en-PK")} per kW
                    </span>
                  ) : null}
                </td>
                <td className={`${TD} hidden text-right text-ink-2 capitalize sm:table-cell`}>
                  {item.confidence.toLowerCase()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Sheet>

      <div className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-ink-2">
        <p className="w-full">Verified by: {tariffs.verifiedBy}</p>
        {sources.map((s) => (
          <a
            key={s.label}
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-accent underline underline-offset-2 hover:text-accent-hover"
          >
            {s.label}
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.8} />
          </a>
        ))}
      </div>
    </div>
  );
}
