import { describe, expect, it } from "vitest";
import {
  EXTRACTION_RESPONSE_JSON_SCHEMA,
  ExtractRequestSchema,
  ExtractionResultSchema,
  MAX_EXTRACT_BODY_BYTES,
  isValidBase64Image,
  parseExtractionText,
} from "@/lib/extract-schema";

describe("extract-schema", () => {
  it("accepts a valid structured extraction payload", () => {
    const sample = {
      documentType: "solar_quote",
      fields: [
        {
          name: "system_type",
          value: "on_grid",
          found: true,
          confidence: "high",
          quote: "10 kW On-Grid Solar System",
        },
      ],
    };

    const parsed = ExtractionResultSchema.parse(sample);
    expect(parsed.documentType).toBe("solar_quote");
    expect(parsed.fields).toHaveLength(1);
  });

  it("rejects unknown PII-style field names", () => {
    const invalid = {
      documentType: "disco_bill",
      fields: [
        {
          name: "consumer_name",
          value: "Ali",
          found: true,
          confidence: "high",
          quote: "Name: Ali",
        },
      ],
    };

    expect(() => ExtractionResultSchema.parse(invalid)).toThrow();
  });

  it("parses JSON wrapped in markdown fences cleanly", () => {
    const raw = `\`\`\`json
    {"documentType":"unreadable","fields":[]}
    \`\`\``;
    const result = parseExtractionText(raw);
    expect(result.documentType).toBe("unreadable");
    expect(result.fields).toEqual([]);
  });

  it("keeps the Gemini JSON schema flat with additionalProperties false", () => {
    expect(EXTRACTION_RESPONSE_JSON_SCHEMA.additionalProperties).toBe(false);
    expect(EXTRACTION_RESPONSE_JSON_SCHEMA.properties.fields.items.additionalProperties).toBe(
      false,
    );
  });

  it("rejects unsupported image MIME types in API requests", () => {
    const res = ExtractRequestSchema.safeParse({
      imageBase64: "A".repeat(120),
      mimeType: "application/pdf",
    });
    expect(res.success).toBe(false);
  });

  it("validates base64 image size against the 3.5 MB cap", () => {
    expect(isValidBase64Image("ABCD", MAX_EXTRACT_BODY_BYTES)).toBe(true);
    expect(isValidBase64Image("not-base64!!!", MAX_EXTRACT_BODY_BYTES)).toBe(false);
    expect(isValidBase64Image("", MAX_EXTRACT_BODY_BYTES)).toBe(false);
  });
});
