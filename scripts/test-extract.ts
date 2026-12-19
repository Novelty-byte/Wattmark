import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";
import {
  EXTRACTION_PROMPT,
  EXTRACTION_RESPONSE_JSON_SCHEMA,
  JSON_FALLBACK_SUFFIX,
  parseExtractionText,
} from "../src/lib/extract-schema";

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRateLimit(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { status?: number; message?: string };
  return e.status === 429 || /429|resource_exhausted|quota|rate limit/i.test(e.message ?? "");
}

async function main() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL_EXTRACT?.trim();
  if (!apiKey || !model) {
    console.error("Missing GEMINI_API_KEY or GEMINI_MODEL_EXTRACT in environment.");
    process.exit(1);
  }

  const argPath = process.argv[2];
  const samplePath = argPath
    ? path.resolve(process.cwd(), argPath)
    : path.resolve(
        __dirname,
        "../../seed-data/samples/case-a-oversized-10kw-ongrid-quote.png",
      );
  if (!fs.existsSync(samplePath)) {
    console.error("Sample file not found:", samplePath);
    process.exit(1);
  }

  const imageBytes = fs.readFileSync(samplePath);
  const imageBase64 = imageBytes.toString("base64");
  const ai = new GoogleGenAI({ apiKey });

  console.log(`Testing model: ${model}`);
  console.log(`Sample image: ${path.basename(samplePath)} (${Math.round(imageBytes.length / 1024)} KB)`);

  const imagePart = {
    inlineData: {
      mimeType: "image/png",
      data: imageBase64,
    },
  };

  let mode: "structured" | "json_fallback" = "structured";
  let rawText = "";

  // Attempt 1: Structured JSON output with backoff on 429
  for (let attempt = 0; attempt <= 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: [imagePart, { text: EXTRACTION_PROMPT }],
        config: {
          responseMimeType: "application/json",
          responseJsonSchema: EXTRACTION_RESPONSE_JSON_SCHEMA,
          temperature: 0,
        },
      });
      rawText = response.text ?? "";
      break;
    } catch (err) {
      if (isRateLimit(err) && attempt < 2) {
        const wait = 1500 * Math.pow(2, attempt);
        console.warn(`429 rate limit; retrying structured call in ${wait}ms...`);
        await sleep(wait);
        continue;
      }
      console.warn(
        "Structured output failed, trying JSON-in-prompt fallback:",
        err instanceof Error ? err.message : String(err),
      );
      mode = "json_fallback";
      break;
    }
  }

  if (mode === "json_fallback") {
    const fallbackResponse = await ai.models.generateContent({
      model,
      contents: [imagePart, { text: `${EXTRACTION_PROMPT}${JSON_FALLBACK_SUFFIX}` }],
      config: { temperature: 0 },
    });
    rawText = fallbackResponse.text ?? "";
  }

  const parsed = parseExtractionText(rawText);
  const foundFields = parsed.fields.filter((f) => f.found);

  console.log(`Mode succeeded: ${mode}`);
  console.log(`Document type: ${parsed.documentType}`);
  console.log(`Total fields returned: ${parsed.fields.length} (${foundFields.length} found)`);
  for (const field of foundFields) {
    console.log(
      `  - ${field.name}: ${JSON.stringify(field.value)} [${field.confidence}] | quote=${JSON.stringify(field.quote.slice(0, 80))}`,
    );
  }
}

main().catch((err) => {
  console.error("Extraction test failed:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
