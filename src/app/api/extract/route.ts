import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import {
  EXTRACTION_PROMPT,
  EXTRACTION_RESPONSE_JSON_SCHEMA,
  ExtractRequestSchema,
  JSON_FALLBACK_SUFFIX,
  MAX_EXTRACT_BODY_BYTES,
  isValidBase64Image,
  parseExtractionText,
  type ExtractionResult,
} from "@/lib/extract-schema";
import { extractRateLimiter, getClientIp } from "@/lib/rate-limit";

export const maxDuration = 30;

const MAX_RETRIES = 2;
const BASE_RETRY_MS = 800;

function isRateLimitError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const candidate = err as { status?: number; message?: string };
  if (candidate.status === 429) return true;
  const msg = candidate.message ?? "";
  return /429|resource_exhausted|quota|rate limit/i.test(msg);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callWithBackoff<T>(fn: () => Promise<T>): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err) {
      if (isRateLimitError(err) && attempt < MAX_RETRIES) {
        const delay = BASE_RETRY_MS * Math.pow(2, attempt) + Math.floor(Math.random() * 250);
        attempt += 1;
        await sleep(delay);
        continue;
      }
      throw err;
    }
  }
}

async function runExtraction(
  ai: GoogleGenAI,
  model: string,
  mimeType: string,
  imageBase64: string,
  documentHint?: "solar_quote" | "disco_bill" | "auto",
): Promise<{ result: ExtractionResult; mode: "structured" | "json_fallback" }> {
  const hintLine =
    documentHint && documentHint !== "auto"
      ? `\nDocument hint from user: ${documentHint}.`
      : "";

  const imagePart = {
    inlineData: {
      mimeType,
      data: imageBase64,
    },
  };

  // Attempt 1: Structured JSON output (image part before text part).
  try {
    const response = await callWithBackoff(() =>
      ai.models.generateContent({
        model,
        contents: [
          imagePart,
          {
            text: `${EXTRACTION_PROMPT}${hintLine}`,
          },
        ],
        config: {
          responseMimeType: "application/json",
          responseJsonSchema: EXTRACTION_RESPONSE_JSON_SCHEMA,
          temperature: 0,
        },
      }),
    );
    const text = response.text;
    if (!text) {
      throw new Error("Empty model response");
    }
    return {
      result: parseExtractionText(text),
      mode: "structured",
    };
  } catch (err) {
    if (isRateLimitError(err)) {
      throw err;
    }
  }

  // Fallback: JSON-in-prompt + Zod validation (1 retry via backoff if 429).
  const fallbackResponse = await callWithBackoff(() =>
    ai.models.generateContent({
      model,
      contents: [
        imagePart,
        {
          text: `${EXTRACTION_PROMPT}${hintLine}${JSON_FALLBACK_SUFFIX}`,
        },
      ],
      config: {
        temperature: 0,
      },
    }),
  );

  const fallbackText = fallbackResponse.text;
  if (!fallbackText) {
    throw new Error("Empty fallback model response");
  }

  return {
    result: parseExtractionText(fallbackText),
    mode: "json_fallback",
  };
}

export async function POST(request: Request) {
  // Never log request bodies, image bytes, or extracted quotes.
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredLength = Number.parseInt(contentLengthHeader, 10);
    if (Number.isFinite(declaredLength) && declaredLength > MAX_EXTRACT_BODY_BYTES) {
      return NextResponse.json(
        { error: "Upload exceeds the 3.5 MB limit. Try cropping or compressing the image." },
        { status: 413 },
      );
    }
  }

  const clientIp = getClientIp(request);
  const limit = extractRateLimiter.check(clientIp);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error:
          limit.reason === "daily_cap"
            ? "Daily extraction limit reached. Try the sample quotes or enter specs manually."
            : "Too many extraction requests from this connection. Please wait and retry.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSeconds ?? 60),
        },
      },
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL_EXTRACT?.trim();
  if (!apiKey || !model) {
    return NextResponse.json(
      { error: "Document reader is not configured on this server yet." },
      { status: 503 },
    );
  }

  let rawBodyText = "";
  try {
    rawBodyText = await request.text();
  } catch {
    return NextResponse.json({ error: "Could not read request body." }, { status: 400 });
  }

  if (Buffer.byteLength(rawBodyText, "utf8") > MAX_EXTRACT_BODY_BYTES) {
    return NextResponse.json(
      { error: "Upload exceeds the 3.5 MB limit. Try cropping or compressing the image." },
      { status: 413 },
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBodyText);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const validated = ExtractRequestSchema.safeParse(parsedJson);
  if (!validated.success) {
    return NextResponse.json(
      { error: "Unsupported image format or invalid payload." },
      { status: 400 },
    );
  }

  const { imageBase64, mimeType, documentHint } = validated.data;
  const normalizedBase64 = imageBase64.replace(/\s+/g, "");
  if (!isValidBase64Image(normalizedBase64, MAX_EXTRACT_BODY_BYTES)) {
    return NextResponse.json({ error: "Invalid or oversized image data." }, { status: 400 });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const { result, mode } = await runExtraction(
      ai,
      model,
      mimeType,
      normalizedBase64,
      documentHint,
    );

    return NextResponse.json(
      {
        ...result,
        extractionMode: mode,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (err) {
    if (isRateLimitError(err)) {
      return NextResponse.json(
        { error: "The document reader is busy (quota limit). Please retry in a moment or enter details manually." },
        { status: 429, headers: { "Retry-After": "30" } },
      );
    }

    return NextResponse.json(
      { error: "Could not read this document cleanly. Try a sharper photo or enter specs manually." },
      { status: 502 },
    );
  }
}
