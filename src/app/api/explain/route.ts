import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  buildDeterministicExplanation,
  hasUnverifiedNumbers,
  type QuoteAuditFindings,
} from "@/core";
import { extractRateLimiter, getClientIp } from "@/lib/rate-limit";

export const maxDuration = 20;

const MAX_BODY_BYTES = 128 * 1024; // 128 KB cap for structured JSON Findings

const ExplainRequestSchema = z.object({
  findings: z.record(z.string(), z.unknown()),
});

/**
 * Optional guarded plain-language explainer.
 * Rejects any Gemini sentence containing a number absent from the deterministic Findings
 * object (1 retry) and always falls back cleanly to deterministic template sentences.
 */
export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const limit = extractRateLimiter.check(clientIp);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Rate limit reached. Using deterministic summary." },
      { status: 429 },
    );
  }

  let rawText = "";
  try {
    rawText = await request.text();
  } catch {
    return NextResponse.json({ error: "Could not read body." }, { status: 400 });
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Payload too large." }, { status: 413 });
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = ExplainRequestSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request shape." }, { status: 400 });
  }

  const findings = parsed.data.findings as unknown as QuoteAuditFindings;
  if (!findings || typeof findings !== "object" || !Array.isArray(findings.rules) || !findings.missingBoq) {
    return NextResponse.json({ error: "Missing required findings structure." }, { status: 400 });
  }

  const fallbackText = buildDeterministicExplanation(findings);
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL_EXPLAIN?.trim();

  if (!apiKey || !model) {
    return NextResponse.json(
      { explanation: fallbackText, source: "template_fallback" },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  }

  const promptBase = [
    "Rewrite the following Pakistani solar quote audit findings into 3–4 calm, plain-English sentences for a homeowner.",
    "STRICT RULE: You may ONLY use numbers that appear verbatim in the JSON Findings below. Do NOT calculate, round differently, estimate, or invent any new number.",
    "Do NOT name competitors, give guarantees, or use exclamation marks.",
    `Findings JSON:\n${JSON.stringify({
      label: findings.label,
      counts: findings.counts,
      quotedPricePkr: findings.quotedPricePkr,
      missingBoq: {
        includedCount: findings.missingBoq.includedCount,
        missingOrUnclearCount: findings.missingBoq.missingOrUnclearCount,
        missingMinPkr: findings.missingBoq.missingMinPkr,
        missingMaxPkr: findings.missingBoq.missingMaxPkr,
      },
      annualSavingsPkr: findings.annualSavingsPkr,
      realisticPaybackYears: findings.realisticPaybackYears,
      energyBalance: findings.energyBalance,
      batteryValue: findings.batteryValue,
      rules: findings.rules.map((r) => ({
        id: r.id,
        title: r.title,
        state: r.state,
        quoteValue: r.quoteValue,
        summary: r.summary,
      })),
    })}`,
  ].join("\n\n");

  const ai = new GoogleGenAI({ apiKey });

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const prompt =
        attempt === 0
          ? promptBase
          : `${promptBase}\n\nYour previous draft introduced an unverified number. Copy only numbers that literally exist in the Findings JSON.`;
      const response = await ai.models.generateContent({
        model,
        contents: [{ text: prompt }],
        config: { temperature: 0.2 },
      });
      const candidate = (response.text ?? "").trim();
      if (!candidate) continue;

      const check = hasUnverifiedNumbers(candidate, findings);
      if (check.valid) {
        return NextResponse.json(
          { explanation: candidate, source: "gemini" },
          { status: 200, headers: { "Cache-Control": "no-store" } },
        );
      }
    } catch {
      break;
    }
  }

  return NextResponse.json(
    { explanation: fallbackText, source: "template_fallback" },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
