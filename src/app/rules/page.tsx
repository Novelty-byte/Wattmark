import type { Metadata } from "next";
import { PageTitle } from "@/components/flow-bar";
import { Seen } from "@/components/seen";
import { RuleSketch } from "@/components/sketch";
import { Sheet } from "@/components/ui/sheet";

export const metadata: Metadata = {
  title: "The nine checks",
  description:
    "The nine deterministic TypeScript checks powering every Wattmark solar quote audit and 200-unit cliff calculation.",
};

const RULES = [
  {
    id: "R1",
    title: "Panels matched to the inverter",
    why: "Catches small panel sets sold as a bigger system, and panels an inverter cannot make full use of.",
    flags: "Panels more than 10% smaller than the inverter, or more than about a third bigger.",
  },
  {
    id: "R2",
    title: "Price per watt",
    why: "Spots padded prices, and suspiciously cheap quotes that often leave out hardware.",
    flags: "A price well outside public price lists for the same type and size, with the battery taken out.",
  },
  {
    id: "R3",
    title: "System size against your use",
    why: "Exposes oversized systems still sold on the old one-for-one net-metering deal.",
    flags: "An on-grid system that would send more than 45% of its power to the grid, where a unit now earns Rs 8.13.",
  },
  {
    id: "R4",
    title: "Real payback, and what a battery adds",
    why: "Works out your bill for all 12 months with and without solar, then does the same for the battery alone.",
    flags: "A realistic payback more than a year slower than the installer claims.",
  },
  {
    id: "R5",
    title: "Missing safety and hidden-cost items",
    why: "Avoids a Rs 1.0–4.4 lakh surprise after you have paid the advance.",
    flags: "Two or more of the six items missing, or any critical protection left out: DC surge protection, breakers or earthing.",
  },
  {
    id: "R6",
    title: "Load-shedding and panel type",
    why: "A standard on-grid inverter switches off when the grid does, so it gives no backup.",
    flags: "An on-grid system for a home with two or more hours of outages a day, or older P-Type panels.",
  },
  {
    id: "R7",
    title: "Quotes on the same footing",
    why: "Stops a bare-bones quote from looking cheaper than a complete one.",
    flags: "Two or three quotes ranked on all-in cost, safety items and the result after five years.",
  },
  {
    id: "R8",
    title: "The 200-unit limit",
    why: "Shows how many units you have left this month, and what going over would cost you for the next six.",
    flags: "Any of the last six months above 200 units, for homes with a load under 5 kW. Rule as of 13 Dec 2026.",
  },
  {
    id: "R9",
    title: "System size against your sanctioned load",
    why: "The 2026 regulations do not allow a system bigger than your sanctioned load, so your DISCO could reject it.",
    flags: "An inverter above your sanctioned load. If only the panels are above it, we tell you to ask your DISCO.",
  },
];

export default function RulesPage() {
  return (
    <div className="wrap space-y-5 py-7 lg:py-9">
      <PageTitle
        title="The nine checks we run"
        lead="AI only reads your documents. Every flag, payback figure and cost below comes from fixed rules in code, backed by tests, so the same quote always gets the same answer."
      />

      <Sheet>
        <ul className="divide-y divide-line">
          {RULES.map((rule) => (
            <Seen
              as="li"
              replay
              key={rule.id}
              className="grid gap-x-6 gap-y-2.5 px-4 py-4 transition-colors duration-150 hover:bg-sunken sm:px-5 lg:grid-cols-[80px_minmax(0,5fr)_minmax(0,6fr)]"
            >
              {/* Beside the text on a wide screen, wrapped by it on a phone */}
              <div className="lg:contents">
                <RuleSketch id={rule.id} className="float-right ml-4 lg:float-none lg:ml-0" />
                <div>
                  <h2 className="text-[15px] leading-snug font-semibold text-ink">
                    <span className="mr-2 text-accent">{rule.id}</span>
                    {rule.title}
                  </h2>
                  <p className="mt-1 text-[14px] leading-snug text-ink-2">{rule.why}</p>
                </div>
              </div>
              <p className="text-[14px] leading-snug text-ink-2">
                <span className="block text-[13px] text-ink-3">
                  {rule.id === "R7" ? "What you get" : "What gets flagged"}
                </span>
                <span className="text-ink">{rule.flags}</span>
              </p>
            </Seen>
          ))}
        </ul>
      </Sheet>

      <p className="max-w-[75ch] text-[14px] leading-snug text-ink-2">
        When something we need is missing, like your sanctioned load or the last 12 months of units,
        the check says it could not run and names what is missing. It never guesses.
      </p>
    </div>
  );
}
