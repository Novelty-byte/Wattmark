import { tariffs } from "@/core/data";
import type { CliffResult, QuoteAuditFindings } from "@/core/types";

function count(n: number, noun: string): string {
  return `${n} ${noun}${n === 1 ? "" : "s"}`;
}

function formatPkr(val: number): string {
  return `Rs ${Math.round(val).toLocaleString("en-PK")}`;
}

/**
 * Extracts normalized numeric tokens from arbitrary prose (strips commas inside numbers).
 * Strips rule IDs like R1..R9 so rule references aren't mistaken for invented metrics.
 */
export function extractNumbersFromText(text: string): number[] {
  const withoutRuleIds = text.replace(/\bR[1-9]\b/g, " ");
  const matches = withoutRuleIds.match(/\d[\d,]*(?:\.\d+)?/g) ?? [];
  const nums: number[] = [];
  for (const raw of matches) {
    const cleaned = raw.replace(/,/g, "");
    const n = Number(cleaned);
    if (Number.isFinite(n)) nums.push(n);
  }
  return nums;
}

/**
 * Collects every allowed numeric token present inside a Findings object
 * (both exact values and rounded variants shown in UI labels).
 */
export function collectAllowedNumbers(findings: QuoteAuditFindings): Set<string> {
  const allowed = new Set<string>(["0", "1", "2", "3", "4", "5", "6", "10", "2026"]);

  const addNumber = (n: number | null | undefined) => {
    if (n === null || n === undefined || !Number.isFinite(n)) return;
    allowed.add(String(n));
    allowed.add(String(Math.round(n)));
    allowed.add(n.toFixed(1));
    allowed.add(n.toFixed(2));
    // Also allow lakh shorthand e.g. 10.6 for 1,060,000
    if (Math.abs(n) >= 10000) {
      allowed.add((n / 100000).toFixed(1));
      allowed.add((n / 100000).toFixed(2));
      allowed.add(String(Math.round(n / 1000)));
    }
  };

  addNumber(findings.dcKw);
  addNumber(findings.quotedPricePkr);
  addNumber(findings.counts.redFlags);
  addNumber(findings.counts.looksSolid);
  addNumber(findings.counts.cannotCheck);
  addNumber(findings.missingBoq.includedCount);
  addNumber(findings.missingBoq.missingOrUnclearCount);
  addNumber(findings.missingBoq.missingMinPkr);
  addNumber(findings.missingBoq.missingMaxPkr);
  addNumber(findings.missingBoq.missingMidpointPkr);
  addNumber(findings.missingBoq.trueAllInCostMinPkr);
  addNumber(findings.missingBoq.trueAllInCostMaxPkr);
  addNumber(findings.missingBoq.trueAllInCostMidpointPkr);
  for (const item of findings.missingBoq.items) {
    addNumber(item.addOnMinPkr);
    addNumber(item.addOnMaxPkr);
  }
  addNumber(findings.annualSavingsPkr);
  addNumber(findings.realisticPaybackYears);
  if (findings.realisticPaybackRangeYears) {
    addNumber(findings.realisticPaybackRangeYears[0]);
    addNumber(findings.realisticPaybackRangeYears[1]);
  }
  addNumber(findings.fiveYearNetSavingsPkr);

  if (findings.energyBalance) {
    addNumber(findings.energyBalance.annualGenKwh);
    addNumber(findings.energyBalance.annualConsumptionKwh);
    addNumber(findings.energyBalance.batteryShiftKwh);
    addNumber(findings.energyBalance.selfConsumedKwh);
    addNumber(findings.energyBalance.exportedKwh);
    addNumber(Math.round(findings.energyBalance.exportedShare * 100));
    addNumber(Math.round((1 - findings.energyBalance.exportedShare) * 100));
    addNumber(findings.energyBalance.exportRatePkrPerKwh);
  }

  if (findings.batteryValue) {
    addNumber(findings.batteryValue.batteryKwh);
    addNumber(findings.batteryValue.batteryCostPkr);
    addNumber(findings.batteryValue.paybackWithBatteryYears);
    addNumber(findings.batteryValue.paybackWithoutBatteryYears);
    addNumber(findings.batteryValue.annualSavingsWithBatteryPkr);
    addNumber(findings.batteryValue.annualSavingsWithoutBatteryPkr);
    addNumber(findings.batteryValue.extraAnnualSavingsPkr);
    addNumber(findings.batteryValue.batteryOwnPaybackYears);
  }

  for (const rule of findings.rules) {
    addNumber(rule.impactPkr);
    if (rule.impactRangePkr) {
      addNumber(rule.impactRangePkr[0]);
      addNumber(rule.impactRangePkr[1]);
    }
    for (const num of extractNumbersFromText(
      `${rule.quoteValue} ${rule.benchmarkValue} ${rule.summary}`,
    )) {
      addNumber(num);
    }
  }

  return allowed;
}

/**
 * Number-guard for /api/explain: returns true if ANY number in candidateText
 * is NOT present in the deterministic Findings object.
 */
export function hasUnverifiedNumbers(
  candidateText: string,
  findings: QuoteAuditFindings,
): { valid: boolean; unverified: number[] } {
  const allowed = collectAllowedNumbers(findings);
  const found = extractNumbersFromText(candidateText);
  const unverified: number[] = [];

  for (const n of found) {
    const candidates = [String(n), String(Math.round(n)), n.toFixed(1), n.toFixed(2)];
    if (!candidates.some((c) => allowed.has(c))) {
      unverified.push(n);
    }
  }

  return {
    valid: unverified.length === 0,
    unverified,
  };
}

/**
 * Always-accurate deterministic prose built straight from Findings.
 * Used as default and as automatic fallback when /api/explain is unset or fails.
 */
export function buildDeterministicExplanation(findings: QuoteAuditFindings): string {
  const parts: string[] = [];

  parts.push(
    `${findings.label} has ${count(findings.counts.redFlags, "red flag")}, ${count(findings.counts.looksSolid, "solid check")} and ${count(findings.counts.cannotCheck, "item")} to verify.`,
  );

  if (findings.missingBoq.missingOrUnclearCount > 0) {
    parts.push(
      `${findings.missingBoq.missingOrUnclearCount} of 6 mandatory safety/BOQ items are missing or unclear, which adds an estimated ${formatPkr(findings.missingBoq.missingMinPkr)} to ${formatPkr(findings.missingBoq.missingMaxPkr)} on top of the quoted headline price.`,
    );
  } else {
    parts.push("All 6 mandatory safety, structure, and green-meter BOQ items are listed.");
  }

  if (findings.realisticPaybackYears !== null && findings.annualSavingsPkr !== null) {
    parts.push(
      `Under 2026 Net Billing, estimated annual savings are ~${formatPkr(findings.annualSavingsPkr)}/yr for a realistic payback of ~${findings.realisticPaybackYears} years.`,
    );
  }

  if (findings.energyBalance && findings.energyBalance.exportedShare > 0.45) {
    parts.push(
      `About ${Math.round(findings.energyBalance.exportedShare * 100)}% of generation is exported at Rs ${findings.energyBalance.exportRatePkrPerKwh}/kWh rather than offsetting daytime grid imports.`,
    );
  }

  if (findings.batteryValue) {
    parts.push(findings.batteryValue.summary);
  }

  return parts.join(" ");
}

/**
 * Copyable plain-text WhatsApp Negotiation Card for sending directly to the installer.
 */
export function buildNegotiationMessage(findings: QuoteAuditFindings): string {
  const lines: string[] = [];
  lines.push(`Assalam-o-Alaikum, before paying an advance on *${findings.label}*`);
  if (findings.quotedPricePkr !== null) {
    lines.push(`(Quoted: ${formatPkr(findings.quotedPricePkr)}), please confirm these points in writing:`);
  } else {
    lines.push("please confirm these points in writing:");
  }
  lines.push("");

  const missingItems = findings.missingBoq.items.filter((i) => i.status !== "included");
  if (missingItems.length > 0) {
    lines.push("*1. Missing / unclear BOQ & safety items:*");
    for (const item of missingItems) {
      lines.push(
        `- ${item.label} (${item.status}), est. ${formatPkr(item.addOnMinPkr)}–${formatPkr(item.addOnMaxPkr)}`,
      );
    }
    lines.push(
      `Total estimated hidden add-on: ${formatPkr(findings.missingBoq.missingMinPkr)}–${formatPkr(findings.missingBoq.missingMaxPkr)}.`,
    );
    lines.push("");
  } else {
    lines.push("*1. BOQ & safety items:* All 6 listed. Please keep gauge, brand & model numbers on the final invoice.");
    lines.push("");
  }

  const flagged = findings.rules.filter(
    (r) => (r.state === "red_flag" || r.tone === "amber") && r.id !== "R5",
  );
  if (flagged.length > 0) {
    lines.push("*2. Technical & payback clarifications:*");
    for (const rule of flagged) {
      lines.push(`- ${rule.id} (${rule.title}): ${rule.summary}`);
    }
    lines.push("");
  }

  if (findings.realisticPaybackYears !== null) {
    lines.push(
      `*3. Revised 2026 Net-Billing estimate:* ~${findings.realisticPaybackYears} yrs payback (export credited at Rs 8.13/kWh for CY2026).`,
    );
  }

  lines.push("");
  lines.push("Generated via Wattmark (buyer second-opinion checklist, no installer affiliation).");
  return lines.join("\n");
}

/**
 * Copyable WhatsApp summary for Mode B (200-Unit Cliff Shield).
 */
export function buildCliffShareMessage(cliff: CliffResult): string {
  if (cliff.status === "not_eligible") {
    const tou = tariffs.domesticSanctionedLoad5kwAndAbove;
    return [
      `*Wattmark bill check* (rates as of ${cliff.ruleAsOf})`,
      `Time-of-Use home${cliff.currentUnits !== null ? `, ${cliff.currentUnits} units this month` : ""}. The ${cliff.thresholdUnits}-unit Protected limit does not apply.`,
      `Peak units cost Rs ${tou.peakRatePkrPerKwh.toFixed(2)}, off-peak Rs ${tou.offPeakRatePkrPerKwh.toFixed(2)} (before taxes & FCA).`,
    ].join("\n");
  }

  const lines: string[] = [];
  lines.push(`*Wattmark 200-Unit Cliff Check* (rule as of ${cliff.ruleAsOf})`);
  lines.push(`Status: *${cliff.status.replace("_", " ")}*`);
  if (cliff.currentUnits !== null) {
    lines.push(`Current month: ${cliff.currentUnits} kWh`);
  }
  if (cliff.headroomUnitsThisMonth !== null) {
    lines.push(
      `Headroom below ${cliff.thresholdUnits}: *${cliff.headroomUnitsThisMonth} kWh* (~${cliff.dailyKwhBudget?.toFixed(2) ?? "—"} kWh/day remaining)`,
    );
  }
  if (cliff.status === "unprotected" && cliff.recoveryMonthsRemaining !== null) {
    lines.push(
      `Months of ≤ ${cliff.thresholdUnits} kWh needed to recover Protected status: *${cliff.recoveryMonthsRemaining}*`,
    );
  }
  lines.push(
    `200 → 201 jump: +${formatPkr(cliff.singleUnitJumpEnergyPkr)} in energy charges (before taxes & FCA).`,
  );
  lines.push("Note: Government has announced this rule may change from January 2027.");
  return lines.join("\n");
}
