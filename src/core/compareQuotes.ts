import type {
  QuoteAuditFindings,
  QuoteComparisonResult,
  RankedQuoteComparison,
} from "@/core/types";

/**
 * R7 — Multi-Quote Normalization.
 * Normalizes 2-3 confirmed quotes by True All-In Cost (quoted + midpoint of missing BOQ),
 * Safety Score (x/6 items included), and Realistic 5-Year Net Savings.
 */
export function compareQuotes(audits: QuoteAuditFindings[]): QuoteComparisonResult {
  if (audits.length < 2) {
    return {
      rule: {
        id: "R7",
        title: "Multi-quote comparison",
        state: "cannot_check",
        tone: "muted",
        missingInput: "at least 2 confirmed quotes",
        quoteValue: `${audits.length} quote`,
        benchmarkValue: "2–3 quotes normalized",
        summary: "Add a second quote to compare True All-In Cost and 5-year net savings side by side.",
      },
      rankings: [],
      bestQuoteId: audits[0]?.quoteId ?? null,
    };
  }

  const rows: Omit<RankedQuoteComparison, "rank">[] = audits.map((audit) => ({
    quoteId: audit.quoteId,
    label: audit.label,
    quotedPricePkr: audit.quotedPricePkr,
    trueAllInCostMidpointPkr: audit.missingBoq.trueAllInCostMidpointPkr,
    trueAllInCostRangePkr:
      audit.missingBoq.trueAllInCostMinPkr !== null &&
      audit.missingBoq.trueAllInCostMaxPkr !== null
        ? [audit.missingBoq.trueAllInCostMinPkr, audit.missingBoq.trueAllInCostMaxPkr]
        : null,
    safetyScore: audit.missingBoq.includedCount,
    safetyTotal: 6,
    realisticPaybackYears: audit.realisticPaybackYears,
    fiveYearNetSavingsPkr: audit.fiveYearNetSavingsPkr,
    redFlags: audit.counts.redFlags,
  }));

  rows.sort((a, b) => {
    // Primary: highest 5-year net savings (when available on both)
    if (a.fiveYearNetSavingsPkr !== null && b.fiveYearNetSavingsPkr !== null) {
      if (b.fiveYearNetSavingsPkr !== a.fiveYearNetSavingsPkr) {
        return b.fiveYearNetSavingsPkr - a.fiveYearNetSavingsPkr;
      }
    }
    // Secondary: lowest True All-In Cost midpoint
    if (a.trueAllInCostMidpointPkr !== null && b.trueAllInCostMidpointPkr !== null) {
      if (a.trueAllInCostMidpointPkr !== b.trueAllInCostMidpointPkr) {
        return a.trueAllInCostMidpointPkr - b.trueAllInCostMidpointPkr;
      }
    }
    // Tertiary: higher safety score
    return b.safetyScore - a.safetyScore;
  });

  const rankings: RankedQuoteComparison[] = rows.map((row, idx) => ({
    ...row,
    rank: idx + 1,
  }));

  const winner = rankings[0];
  return {
    rule: {
      id: "R7",
      title: "Multi-quote comparison",
      state: "looks_solid",
      tone: "green",
      quoteValue: `${rankings.length} quotes normalized`,
      benchmarkValue: "Ranked by True All-In Cost & 5-yr net savings",
      summary: `${winner.label} ranks #1 (${winner.safetyScore}/6 safety items${winner.trueAllInCostMidpointPkr !== null ? `, ~Rs ${winner.trueAllInCostMidpointPkr.toLocaleString("en-PK")} all-in` : ""}).`,
    },
    rankings,
    bestQuoteId: winner.quoteId,
  };
}
