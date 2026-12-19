import type { ExtractionResult } from "@/lib/extract-schema";
import { prepareUploadedFile, type PreparedDocumentPage } from "@/lib/document-prep";
import {
  BILL_CRITICAL_FIELDS,
  QUOTE_CRITICAL_FIELDS,
  applyExtractionToFields,
  mergeExtractionResults,
  parseMonthlyUnitsHistory,
  type BillDraft,
  type QuoteDraft,
} from "@/lib/audit-draft";

export interface ExtractApiResponse extends ExtractionResult {
  extractionMode?: "structured" | "json_fallback";
}

export async function extractSinglePage(
  page: PreparedDocumentPage,
  documentHint: "solar_quote" | "disco_bill",
): Promise<ExtractApiResponse> {
  const response = await fetch("/api/extract", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      imageBase64: page.base64,
      mimeType: page.mimeType,
      documentHint,
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as Partial<ExtractApiResponse> & {
    error?: string;
  };

  if (!response.ok) {
    throw new Error(
      payload.error ?? "Could not read this page. Try a clearer image or enter details manually.",
    );
  }

  return {
    documentType: payload.documentType ?? "unreadable",
    fields: Array.isArray(payload.fields) ? payload.fields : [],
    extractionMode: payload.extractionMode,
  };
}

export async function processQuoteFile(
  file: File,
  label: string,
  onStatus?: (msg: string) => void,
): Promise<{ draft: QuoteDraft; truncated: boolean }> {
  onStatus?.(`Preparing ${file.name}…`);
  const { pages, truncated } = await prepareUploadedFile(file);
  const results: ExtractionResult[] = [];
  let extractionMode: QuoteDraft["extractionMode"] = "structured";
  let extractionError: string | undefined;

  for (const page of pages) {
    onStatus?.(
      pages.length > 1
        ? `Reading page ${page.pageNumber} of ${pages.length}…`
        : `Reading ${file.name}…`,
    );
    try {
      const res = await extractSinglePage(page, "solar_quote");
      results.push(res);
      if (res.extractionMode === "json_fallback") extractionMode = "json_fallback";
    } catch (err) {
      extractionError =
        err instanceof Error ? err.message : "Could not read one or more pages.";
    }
  }

  const merged =
    results.length > 0
      ? mergeExtractionResults(results)
      : { documentType: "unreadable" as const, fields: [] };

  const draft: QuoteDraft = {
    id: `quote-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    label,
    sourceName: file.name,
    previewUrls: pages.map((p) => p.dataUrl),
    extractionMode: results.length > 0 ? extractionMode : "manual",
    extractionError:
      extractionError ??
      (merged.documentType === "unreadable"
        ? "This image was too blurry or unreadable. Retry with a sharper photo or fill in specs manually."
        : undefined),
    documentType: merged.documentType,
    confirmed: false,
    fields: applyExtractionToFields(merged, QUOTE_CRITICAL_FIELDS),
  };

  return { draft, truncated };
}

export async function processBillFile(
  file: File,
  onStatus?: (msg: string) => void,
): Promise<{ draft: BillDraft; truncated: boolean }> {
  onStatus?.(`Preparing ${file.name}…`);
  const { pages, truncated } = await prepareUploadedFile(file);
  const results: ExtractionResult[] = [];
  let extractionMode: BillDraft["extractionMode"] = "structured";
  let extractionError: string | undefined;

  // Read up to first 2 pages for a bill (history table is on the front)
  const billPages = pages.slice(0, 2);
  for (const page of billPages) {
    onStatus?.(
      billPages.length > 1
        ? `Reading bill page ${page.pageNumber} of ${billPages.length}…`
        : `Reading ${file.name}…`,
    );
    try {
      const res = await extractSinglePage(page, "disco_bill");
      results.push(res);
      if (res.extractionMode === "json_fallback") extractionMode = "json_fallback";
    } catch (err) {
      extractionError =
        err instanceof Error ? err.message : "Could not read this bill photo.";
    }
  }

  const merged =
    results.length > 0
      ? mergeExtractionResults(results)
      : { documentType: "unreadable" as const, fields: [] };

  const fields = applyExtractionToFields(merged, BILL_CRITICAL_FIELDS);
  const monthlyUnits = parseMonthlyUnitsHistory(fields.monthly_units_history.value);

  const draft: BillDraft = {
    sourceName: file.name,
    previewUrls: billPages.map((p) => p.dataUrl),
    entryMethod: "upload",
    extractionMode: results.length > 0 ? extractionMode : "manual",
    extractionError:
      extractionError ??
      (merged.documentType === "unreadable"
        ? "Could not read the bill clearly. Try a sharper photo or type the 12 monthly unit counts."
        : undefined),
    documentType: merged.documentType,
    confirmed: false,
    fields,
    monthlyUnits,
  };

  return { draft, truncated };
}
