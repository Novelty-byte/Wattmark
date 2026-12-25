"use client";

import { useState } from "react";
import { BillChecks } from "@/components/bill-checks";
import { LiveBill } from "@/components/live-bill";
import { PowerLine } from "@/components/power-line";
import { SampleReports } from "@/components/sample-reports";
import { ScribbleLink, useScribbleRouter } from "@/components/scribble-transition";
import { Seen } from "@/components/seen";
import { StepSketch } from "@/components/sketch";
import { useAuditStore, type AppMode } from "@/lib/audit-store";
import { Button } from "@/components/ui/button";
import { SheetHeader } from "@/components/ui/sheet";
import marketBands from "@/data/market_bands.json";

const missing = marketBands.typicalMissingAddOnTotalPkr;
const lakh = (value: number) => (value / 100000).toFixed(1);

const SAMPLE_FILES: Array<{ label: string; href: string; mode: AppMode }> = [
  { label: "10 kW quote (PDF)", href: "/upload?mode=solar_audit&sample=case-a-pdf", mode: "solar_audit" },
  { label: "6 kW hybrid quote (PDF)", href: "/upload?mode=solar_audit&sample=case-b-pdf", mode: "solar_audit" },
  { label: "194-unit bill (photo)", href: "/upload?mode=cliff_shield&sample=case-c-png", mode: "cliff_shield" },
];

const STEPS = [
  {
    title: "It reads your papers",
    body: "PDFs turn into images on your device, first 4 pages. Google Gemini reads the visible figures and quotes the exact words it found.",
  },
  {
    title: "You confirm every figure",
    body: "Nothing is calculated until you have checked each value against the document. Anything unclear is flagged for you.",
  },
  {
    title: "Fixed rules do the sums",
    body: `Nine published checks cover sizing, price, payback, battery and the six safety items that add Rs ${lakh(missing.allSixMissingMin)}–${lakh(missing.allSixMissingMax)} lakh when left out.`,
  },
];

export default function HomePage() {
  const { push } = useScribbleRouter();
  const { setMode } = useAuditStore();
  const [reading, setReading] = useState({ units: 0, over: false });

  const start = (mode: AppMode) => {
    setMode(mode);
    push(`/upload?mode=${mode}`);
  };

  return (
    <>
      <div className="on-navy relative bg-navy text-white">
        <PowerLine units={reading.units} over={reading.over} />
        <div className="wrap grid gap-8 pt-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center lg:gap-14 lg:pt-12">
          <div className="lg:pb-12">
            <h1 className="display max-w-[12ch] text-[42px] leading-[1] sm:text-[58px]">
              A second opinion on any solar quote
            </h1>
            <p className="mt-5 max-w-[44ch] text-[17px] leading-normal text-pretty text-[#d3def2]">
              Upload the installer&apos;s quote and your electricity bill. Wattmark checks the price,
              the missing safety parts and the payback against Pakistan&apos;s 2026 rules, and shows
              its working.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Button type="button" variant="marker" size="lg" onClick={() => start("solar_audit")}>
                Check a solar quote
              </Button>
              <Button type="button" variant="onNavy" size="lg" onClick={() => start("cliff_shield")}>
                Check my bill
              </Button>
            </div>
            <p className="mt-5 text-[15px] font-semibold">
              No name, no phone number, no installer calls.
            </p>
          </div>
          <div className="relative -mb-12 lg:-mb-16">
            <LiveBill onReading={setReading} />
          </div>
        </div>
      </div>

      <div className="wrap pt-20 pb-12 lg:pt-26 lg:pb-16">
        <div className="grid overflow-hidden rounded-xl border border-line bg-surface lg:grid-cols-[minmax(0,7fr)_minmax(0,6fr)]">
          <section className="flex flex-col border-b border-line lg:border-r lg:border-b-0">
            <SheetHeader
              title="It matches three real bills to the paisa"
              note="Recalculated from the units and published rates, current month charges in Rs"
            />
            <BillChecks />
            <p className="mt-auto border-t border-line bg-sunken px-4 py-2.5 text-[13px] leading-snug text-ink-2 sm:px-5">
              Not yet tested on a real bill: unprotected homes under 5 kW, net billing, and DISCOs
              other than <span className="whitespace-nowrap">K-Electric</span>.
            </p>
          </section>

          <section className="flex flex-col">
            <SheetHeader title="See a finished report" note="Opens at once, no upload needed" />
            <SampleReports />
            <p className="mt-auto border-t border-line bg-sunken px-4 py-2.5 text-[13px] leading-snug text-ink-2 sm:px-5">
              Or watch it read a sample file:{" "}
              {SAMPLE_FILES.map((file, i) => (
                <span key={file.href}>
                  {i > 0 ? ", " : ""}
                  <ScribbleLink
                    href={file.href}
                    onClick={() => setMode(file.mode)}
                    className="font-semibold whitespace-nowrap text-accent underline decoration-accent/35 hover:decoration-accent"
                  >
                    {file.label}
                  </ScribbleLink>
                </span>
              ))}
            </p>
          </section>
        </div>

        <h2 className="display mt-12 text-[24px] text-ink">How a check runs</h2>
        <ol className="mt-4 grid border-t-2 border-ink md:grid-cols-3">
          {STEPS.map((step, i) => (
            <Seen
              as="li"
              replay
              key={step.title}
              className="relative border-line pt-4 pb-5 not-last:border-b md:pr-8 md:not-first:pl-8 md:not-last:border-r md:not-last:border-b-0"
            >
              <StepSketch step={i} className="absolute top-1.5 right-0 h-[33px] w-12 text-accent md:right-6" />
              <h3 className="text-[15px] font-semibold text-ink">
                {i + 1}. {step.title}
              </h3>
              <p className="mt-1 max-w-[52ch] text-[14px] leading-normal text-ink-2">{step.body}</p>
            </Seen>
          ))}
        </ol>
      </div>
    </>
  );
}
