import { describe, expect, it } from "vitest";
import { auditQuote } from "@/core/rules";
import {
  buildCliffShareMessage,
  buildDeterministicExplanation,
  buildNegotiationMessage,
  hasUnverifiedNumbers,
} from "@/core/explain";
import { evaluateCliff } from "@/core/cliff";

const sampleAudit = auditQuote(
  {
    id: "case-a",
    label: "Quote A — 10.03 kW On-Grid",
    systemType: "on_grid",
    totalPricePkr: 1_060_000,
    panelWatts: 590,
    panelCount: 17,
    panelCellType: "p_type",
    inverterKw: 10,
    batteryKwh: 0,
    batteryPricePkr: null,
    claimedPaybackYears: 2,
    claimedMonthlyUnits: null,
    sanctionedLoadKw: 10,
    phase: "three",
    boq: {
      dc_spd: "missing",
      ac_spd: "missing",
      earthing_pits: "missing",
      dc_breakers_fuses: "missing",
      structure_spec: "unclear",
      green_meter_fee: "missing",
    },
  },
  {
    bill: {
      statusPrinted: "tou",
      sanctionedLoadKw: 10,
      phase: "three",
      currentUnits: 550,
      currentBillPkr: null,
      monthlyUnitsHistory: Array.from({ length: 12 }, (_, i) => ({
        month: `M${i + 1}`,
        units: i < 6 ? 350 : 600,
      })),
    },
    answers: {
      occupancy: "evening_only",
      dailyOutageHours: 2,
      meterType: "three_tou",
      cityId: "lahore",
    },
  },
);

describe("explain & number-guard", () => {
  it("passes deterministic template prose through the number guard", () => {
    const prose = buildDeterministicExplanation(sampleAudit);
    const check = hasUnverifiedNumbers(prose, sampleAudit);
    expect(check.valid).toBe(true);
    expect(check.unverified).toEqual([]);
  });

  it("rejects LLM prose that invents a number not in Findings", () => {
    const hallucinated =
      "You will save Rs 495,000 every year and reach payback in 2.4 years on R4.";
    const check = hasUnverifiedNumbers(hallucinated, sampleAudit);
    expect(check.valid).toBe(false);
    expect(check.unverified).toContain(495000);
  });

  it("builds a complete WhatsApp Negotiation Card naming missing BOQ items", () => {
    const msg = buildNegotiationMessage(sampleAudit);
    expect(msg).toContain("Quote A");
    expect(msg).toContain("DC Surge Protection Device");
    expect(msg).toContain("Rs 8.13/kWh");
  });

  it("builds a WhatsApp summary for Mode B Cliff Shield", () => {
    const cliff = evaluateCliff({
      sanctionedLoadKw: 3,
      phase: "single",
      currentUnits: 194,
      monthlyUnitsHistory: [{ month: "Jun", units: 199 }, { month: "Jul", units: 194 }],
    });
    const msg = buildCliffShareMessage(cliff);
    expect(msg).toContain("6 kWh");
    expect(msg).toContain("2026-12-13");
    expect(msg).toContain("4,298");
  });
});
