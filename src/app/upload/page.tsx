"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Loader2,
  ReceiptText,
  RotateCcw,
  Trash2,
  Upload,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { useScribbleRouter } from "@/components/scribble-transition";
import {
  createManualBillDraft,
  createManualQuoteDraft,
  useAuditStore,
  type AppMode,
} from "@/lib/audit-store";
import { processBillFile, processQuoteFile } from "@/lib/extract-client";
import { Button } from "@/components/ui/button";

function UploadScreenContent() {
  const searchParams = useSearchParams();
  const { push } = useScribbleRouter();
  const {
    mode,
    setMode,
    quotes,
    addOrReplaceQuote,
    removeQuote,
    bill,
    setBill,
  } = useAuditStore();

  const quoteInputRef = useRef<HTMLInputElement | null>(null);
  const billInputRef = useRef<HTMLInputElement | null>(null);
  const sampleLoadedRef = useRef<string | null>(null);

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);

  useEffect(() => {
    const paramMode = searchParams.get("mode");
    if (paramMode === "solar_audit" || paramMode === "cliff_shield") {
      setMode(paramMode);
    }
  }, [searchParams, setMode]);

  const handleQuoteFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files);
      if (list.length === 0) return;

      const remaining = Math.max(0, 3 - quotes.length);
      if (remaining === 0) {
        setErrorMsg("Maximum 3 quotes per audit. Remove one before adding another.");
        return;
      }

      setBusy(true);
      setErrorMsg(null);
      setWarningMsg(null);

      let nextCount = quotes.length;
      for (const file of list.slice(0, remaining)) {
        try {
          nextCount += 1;
          const { draft, truncated } = await processQuoteFile(
            file,
            `Quote ${nextCount}`,
            setStatusMsg,
          );
          addOrReplaceQuote(draft);
          if (truncated) {
            setWarningMsg(
              `${file.name} had more than 4 pages. Only the first 4 pages were read.`,
            );
          }
          if (draft.extractionError) {
            setWarningMsg(draft.extractionError);
          }
        } catch (err) {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : "Could not prepare quote file. Try a JPG, PNG, or smaller PDF.",
          );
        }
      }

      setStatusMsg(null);
      setBusy(false);
    },
    [quotes.length, addOrReplaceQuote],
  );

  const handleBillFile = useCallback(
    async (file: File) => {
      setBusy(true);
      setErrorMsg(null);
      setWarningMsg(null);

      try {
        const { draft, truncated } = await processBillFile(file, setStatusMsg);
        setBill(draft);
        if (truncated) {
          setWarningMsg("Only the front pages of the bill were read.");
        }
        if (draft.extractionError) {
          setWarningMsg(draft.extractionError);
        }
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Could not prepare bill file. Try a JPG/PNG photo or type 12 monthly unit counts.",
        );
      } finally {
        setStatusMsg(null);
        setBusy(false);
      }
    },
    [setBill],
  );

  const loadSample = useCallback(
    async (url: string, filename: string, mimeType: string, kind: "quote" | "bill") => {
      setBusy(true);
      setErrorMsg(null);
      setWarningMsg(null);
      setStatusMsg(`Loading sample ${filename}…`);
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error("Could not load sample file.");
        const blob = await res.blob();
        const file = new File([blob], filename, { type: mimeType });
        if (kind === "quote") {
          await handleQuoteFiles([file]);
        } else {
          await handleBillFile(file);
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "Could not load sample.");
        setBusy(false);
        setStatusMsg(null);
      }
    },
    [handleQuoteFiles, handleBillFile],
  );

  useEffect(() => {
    const sample = searchParams.get("sample");
    if (!sample || sampleLoadedRef.current === sample || busy) return;
    sampleLoadedRef.current = sample;

    const timer = window.setTimeout(() => {
      if (sample === "case-a-pdf" && quotes.length === 0) {
        void loadSample(
          "/samples/case-a-oversized-10kw-ongrid-quote.pdf",
          "case-a-oversized-10kw-ongrid-quote.pdf",
          "application/pdf",
          "quote",
        );
      } else if (sample === "case-c-png" && !bill) {
        void loadSample(
          "/samples/case-c-bill-194-units.png",
          "case-c-bill-194-units.png",
          "image/png",
          "bill",
        );
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, [searchParams, busy, quotes.length, bill, loadSample]);

  const switchMode = (nextMode: AppMode) => {
    setMode(nextMode);
    setErrorMsg(null);
  };

  const canProceed = mode === "solar_audit" ? quotes.length > 0 : bill !== null;

  const handleManualQuote = () => {
    addOrReplaceQuote(createManualQuoteDraft(`Quote ${quotes.length + 1}`));
    push("/confirm");
  };

  const handleManualBill = () => {
    setBill(createManualBillDraft());
    push("/confirm");
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col px-5 py-7 pb-28">
      <SiteHeader rightLabel="Step 1 of 3" />

      <div className="mt-6">
        <div
          role="tablist"
          aria-label="Audit mode"
          className="grid grid-cols-2 gap-1 rounded-[10px] border border-[var(--border)] bg-[var(--surface-subtle)] p-1"
        >
          <button
            role="tab"
            type="button"
            aria-selected={mode === "solar_audit"}
            onClick={() => switchMode("solar_audit")}
            className={`h-9 rounded-[8px] text-[13px] font-medium transition-colors ${
              mode === "solar_audit"
                ? "bg-[var(--surface)] text-[var(--foreground)] shadow-sm"
                : "text-[var(--foreground-secondary)] hover:text-[var(--foreground)]"
            }`}
          >
            Solar quote audit
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={mode === "cliff_shield"}
            onClick={() => switchMode("cliff_shield")}
            className={`h-9 rounded-[8px] text-[13px] font-medium transition-colors ${
              mode === "cliff_shield"
                ? "bg-[var(--surface)] text-[var(--foreground)] shadow-sm"
                : "text-[var(--foreground-secondary)] hover:text-[var(--foreground)]"
            }`}
          >
            200-unit cliff
          </button>
        </div>

        <h1 className="mt-6 text-[24px] leading-tight font-medium tracking-[-0.02em] text-[var(--foreground)]">
          {mode === "solar_audit"
            ? "Upload your quote and bill"
            : "Upload your electricity bill"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--foreground-secondary)]">
          {mode === "solar_audit"
            ? "PDFs are converted to images on your phone (first 4 pages, ~1,568 px). You will confirm every number before any rule runs."
            : "We read your tariff status, sanctioned load, and 12-month unit history. Or skip upload and type the 12 numbers."}
        </p>
      </div>

      {/* Honest Gemini free-tier privacy notice */}
      <aside className="mt-5 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-[13px] leading-relaxed text-amber-950">
        <p className="font-medium">Cover personal details before uploading</p>
        <p className="mt-1 text-amber-900/90">
          Nothing is stored on our server, but images are sent to Google Gemini to be read (on
          free tier, Google may use submitted content to improve its service). Crop or cover your
          name, address, and account number — or use manual entry below.
        </p>
      </aside>

      {busy && statusMsg ? (
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--foreground)]">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--accent)]" />
          <span>{statusMsg}</span>
        </div>
      ) : null}

      {errorMsg ? (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#b42318]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.6} />
          <div className="flex-1">
            <p>{errorMsg}</p>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="mt-1 text-xs font-medium underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      ) : null}

      {warningMsg ? (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <RotateCcw className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.6} />
          <p>{warningMsg}</p>
        </div>
      ) : null}

      {/* Solar Quotes Section (Mode A) */}
      {mode === "solar_audit" ? (
        <section className="mt-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-[var(--foreground)]">
              Solar quotes (1 to 3)
            </h2>
            <span className="font-mono text-xs text-[var(--foreground-muted)] tabular-nums">
              {quotes.length}/3 added
            </span>
          </div>

          <input
            ref={quoteInputRef}
            type="file"
            accept="application/pdf,image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files) void handleQuoteFiles(e.target.files);
              e.target.value = "";
            }}
          />

          <button
            type="button"
            disabled={busy || quotes.length >= 3}
            onClick={() => quoteInputRef.current?.click()}
            className="mt-2.5 flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-4 py-6 text-center transition-colors hover:border-[var(--accent)] disabled:opacity-50"
          >
            <Upload className="h-5 w-5 text-[var(--accent)]" strokeWidth={1.6} />
            <span className="mt-2 text-sm font-medium text-[var(--foreground)]">
              Add WhatsApp PDF or photo quote
            </span>
            <span className="mt-1 text-xs text-[var(--foreground-muted)]">
              PDF, JPG, PNG, WebP · up to 4 pages each
            </span>
          </button>

          {quotes.length > 0 ? (
            <ul className="mt-3 grid gap-2">
              {quotes.map((q) => {
                const foundCount = Object.values(q.fields).filter((f) => f.found).length;
                return (
                  <li
                    key={q.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <CheckCircle2
                        className={`h-4 w-4 shrink-0 ${
                          q.extractionError ? "text-[#a16207]" : "text-[#157347]"
                        }`}
                        strokeWidth={1.7}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[var(--foreground)]">
                          {q.label}: {q.sourceName}
                        </p>
                        <p className="font-mono text-xs text-[var(--foreground-muted)] tabular-nums">
                          {foundCount} fields read · {q.previewUrls.length || 0} page(s)
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${q.label}`}
                      onClick={() => removeQuote(q.id)}
                      className="rounded-lg p-1.5 text-[var(--foreground-muted)] hover:bg-[var(--surface-subtle)] hover:text-[#b42318]"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}

          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={busy || quotes.length >= 3}
              onClick={() =>
                void loadSample(
                  "/samples/case-a-oversized-10kw-ongrid-quote.pdf",
                  "case-a-oversized-10kw-ongrid-quote.pdf",
                  "application/pdf",
                  "quote",
                )
              }
            >
              <FileText className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.6} />
              Sample Case A (PDF)
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={busy || quotes.length >= 3}
              onClick={() =>
                void loadSample(
                  "/samples/case-b-clean-6kw-hybrid-quote.pdf",
                  "case-b-clean-6kw-hybrid-quote.pdf",
                  "application/pdf",
                  "quote",
                )
              }
            >
              <FileText className="h-3.5 w-3.5 text-[var(--foreground-secondary)]" strokeWidth={1.6} />
              Sample Case B (PDF)
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy || quotes.length >= 3}
              onClick={handleManualQuote}
            >
              Enter quote manually
            </Button>
          </div>
        </section>
      ) : null}

      {/* Electricity Bill Section (Both Modes) */}
      <section className="mt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-[var(--foreground)]">
            {mode === "solar_audit"
              ? "Recent electricity bill (recommended)"
              : "Front photo of electricity bill"}
          </h2>
          <span className="font-mono text-xs text-[var(--foreground-muted)]">
            {bill ? "Added" : "Optional"}
          </span>
        </div>

        <input
          ref={billInputRef}
          type="file"
          accept="application/pdf,image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleBillFile(file);
            e.target.value = "";
          }}
        />

        <button
          type="button"
          disabled={busy}
          onClick={() => billInputRef.current?.click()}
          className="mt-2.5 flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-4 py-5 text-center transition-colors hover:border-[var(--accent)] disabled:opacity-50"
        >
          <ReceiptText className="h-5 w-5 text-[var(--foreground-secondary)]" strokeWidth={1.6} />
          <span className="mt-2 text-sm font-medium text-[var(--foreground)]">
            {bill ? "Replace bill photo" : "Upload bill photo or PDF"}
          </span>
          <span className="mt-1 text-xs text-[var(--foreground-muted)]">
            Include the 12-month unit history table
          </span>
        </button>

        {bill ? (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <CheckCircle2
                className={`h-4 w-4 shrink-0 ${
                  bill.extractionError ? "text-[#a16207]" : "text-[#157347]"
                }`}
                strokeWidth={1.7}
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[var(--foreground)]">
                  {bill.sourceName}
                </p>
                <p className="font-mono text-xs text-[var(--foreground-muted)] tabular-nums">
                  {bill.monthlyUnits.filter((m) => m.units.trim() !== "").length} month(s) read
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Remove bill"
              onClick={() => setBill(null)}
              className="rounded-lg p-1.5 text-[var(--foreground-muted)] hover:bg-[var(--surface-subtle)] hover:text-[#b42318]"
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.6} />
            </button>
          </div>
        ) : null}

        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={busy}
            onClick={() =>
              void loadSample(
                "/samples/case-c-bill-194-units.png",
                "case-c-bill-194-units.png",
                "image/png",
                "bill",
              )
            }
          >
            <ReceiptText className="h-3.5 w-3.5 text-[var(--foreground-secondary)]" strokeWidth={1.6} />
            Sample Case C (194 units)
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={handleManualBill}
          >
            Type 12 unit counts instead
          </Button>
        </div>
      </section>

      {/* Sticky mobile bottom CTA */}
      <div className="fixed inset-x-0 bottom-0 border-t border-[var(--border)] bg-[var(--background)]/95 px-5 py-3 backdrop-blur">
        <div className="mx-auto max-w-md">
          <Button
            type="button"
            size="lg"
            disabled={busy || !canProceed}
            onClick={() => push("/confirm")}
            className="w-full"
          >
            Review and confirm specs
            <ArrowRight className="h-4 w-4" strokeWidth={1.7} />
          </Button>
        </div>
      </div>
    </main>
  );
}

export default function UploadPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex min-h-screen w-full max-w-md flex-col px-5 py-7">
          <SiteHeader rightLabel="Step 1 of 3" />
          <p className="mt-8 text-sm text-[var(--foreground-muted)]">Loading upload screen…</p>
        </main>
      }
    >
      <UploadScreenContent />
    </Suspense>
  );
}
