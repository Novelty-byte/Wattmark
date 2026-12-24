import { describe, expect, it } from "vitest";
import {
  BILL_CRITICAL_FIELDS,
  QUOTE_CRITICAL_FIELDS,
  applyExtractionToFields,
  mergeExtractionResults,
  parseMonthlyUnitsHistory,
} from "@/lib/audit-draft";
import { buildRealTouBill } from "@/lib/sample-presets";
import { billDraftToHistory, evaluateCliff } from "@/core";

describe("audit-draft", () => {
  it("merges multi-page extraction preferring high-confidence found values", () => {
    const merged = mergeExtractionResults([
      {
        documentType: "solar_quote",
        fields: [
          {
            name: "panel_watts",
            value: "585",
            found: true,
            confidence: "low",
            quote: "585?",
          },
          {
            name: "inverter_kw",
            value: "",
            found: false,
            confidence: "low",
            quote: "",
          },
        ],
      },
      {
        documentType: "solar_quote",
        fields: [
          {
            name: "panel_watts",
            value: "590",
            found: true,
            confidence: "high",
            quote: "590W Mono PERC",
          },
          {
            name: "inverter_kw",
            value: "10",
            found: true,
            confidence: "high",
            quote: "10 kW On-Grid Inverter",
          },
        ],
      },
    ]);

    expect(merged.documentType).toBe("solar_quote");
    const panelWatts = merged.fields.find((f) => f.name === "panel_watts");
    const inverterKw = merged.fields.find((f) => f.name === "inverter_kw");
    expect(panelWatts?.value).toBe("590");
    expect(inverterKw?.value).toBe("10");
  });

  it("flags missing critical fields and unclear BOQ items for amber review", () => {
    const fields = applyExtractionToFields(
      {
        documentType: "solar_quote",
        fields: [
          {
            name: "system_type",
            value: "on_grid",
            found: true,
            confidence: "high",
            quote: "On-Grid",
          },
          {
            name: "includes_structure",
            value: "unclear",
            found: true,
            confidence: "high",
            quote: "Mounting structure (standard)",
          },
        ],
      },
      QUOTE_CRITICAL_FIELDS,
    );

    expect(fields.system_type.needsReview).toBe(false);
    expect(fields.includes_structure.needsReview).toBe(true);
    expect(fields.total_price_pkr.needsReview).toBe(true);
    expect(fields.sanctioned_load_kw.needsReview).toBe(true);
  });

  it("parses monthly units history JSON and falls back cleanly on bad text", () => {
    const parsed = parseMonthlyUnitsHistory(
      JSON.stringify([
        { month: "Jan 26", units: 120 },
        { month: "Feb 26", units: 194 },
      ]),
    );
    expect(parsed).toEqual([
      { month: "Jan 26", units: "120" },
      { month: "Feb 26", units: "194" },
    ]);

    const fallback = parseMonthlyUnitsHistory("not-json");
    expect(fallback).toHaveLength(12);

    const billFields = applyExtractionToFields(
      { documentType: "unreadable", fields: [] },
      BILL_CRITICAL_FIELDS,
    );
    expect(billFields.current_units.needsReview).toBe(true);
    expect(billFields.protected_status.needsReview).toBe(true);
  });

  it("carries the real Time-of-Use bill into the engine with its peak units and 12 months", () => {
    const history = billDraftToHistory(buildRealTouBill());
    expect(history.currentUnits).toBe(271);
    expect(history.peakUnits).toBe(42);
    expect(history.monthlyUnitsHistory).toHaveLength(12);
    expect(history.monthlyUnitsHistory.reduce((sum, m) => sum + m.units, 0)).toBe(6032);
    expect(evaluateCliff(history).status).toBe("not_eligible");
  });
});
