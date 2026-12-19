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
  ShieldAlert,
  Trash2,
  Upload,
} from "lucide-react";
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
      } else if (sample === "case-b-pdf" && quotes.length === 0) {
        void loadSample(
          "/samples/case-b-clean-6kw-hybrid-quote.pdf",
          "case-b-clean-6kw-hybrid-quote.pdf",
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

  return (
    <div className="wm-enter space-y-6">
      {/* Header + Mode Switcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-medium text-[var(--accent)]">Step 1 of 3</p>
          <h2 className="mt-1 text-[24px] leading-tight font-semibold tracking-[-0.02em] text-[#04245c]">
            {mode === "solar_audit"
              ? "Upload quotes and bill"
              : "Upload electricity bill"}
          </h2>
          <p className="mt-1 text-sm text-[var(--foreground-secondary)]">
            {mode === "solar_audit"
              ? "Add 1 to 3 WhatsApp quotes (PDF or photo) and an optional DISCO or K-Electric bill."
              : "Read the front photo of your bill or enter the 12 monthly unit counts manually."}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Audit mode"
          className="inline-grid grid-cols-2 gap-1 rounded-[10px] border border-[var(--border)] bg-[var(--surface-subtle)] p-1 sm:w-[290px]"
        >
          <button
            role="tab"
            type="button"
            aria-selected={mode === "solar_audit"}
            onClick={() => switchMode("solar_audit")}
            className={`h-9 rounded-[8px] px-3 text-[13px] font-medium transition-colors ${
              mode === "solar_audit"
                ? "bg-[var(--surface)] text-[var(--foreground)] shadow-sm"
                : "text-[var(--foreground-secondary)] hover:text-[var(--foreground)]"
            }`}
          >
            Solar quote
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={mode === "cliff_shield"}
            onClick={() => switchMode("cliff_shield")}
            className={`h-9 rounded-[8px] px-3 text-[13px] font-medium transition-colors ${
              mode === "cliff_shield"
                ? "bg-[var(--surface)] text-[var(--foreground)] shadow-sm"
                : "text-[var(--foreground-secondary)] hover:text-[var(--foreground)]"
            }`}
          >
            200-unit cliff
          </button>
        </div>
      </div>

      {/* Status / Errors */}
      {busy && statusMsg ? (
        <div className="flex items-center gap-3 rounded-xl border border-[var(--accent)]/25 bg-[var(--accent-soft)] px-4 py-3 text-sm font-medium text-[#04245c]">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--accent)]" />
          <span>{statusMsg}</span>
        </div>
      ) : null}

      {errorMsg ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#b42318]">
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
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <RotateCcw className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.6} />
          <p>{warningMsg}</p>
        </div>
      ) : null}

      {/* Main 2-column Desktop Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Quotes (Mode A) or Bill (Mode B) */}
        <div className="space-y-6 lg:col-span-7">
          {mode === "solar_audit" ? (
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold text-[var(--foreground)]">
                  Solar quotes (1 to 3)
                </h3>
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
                className="mt-4 flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--background)] px-6 py-10 text-center transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/50 disabled:opacity-50"
              >
                <Upload className="h-6 w-6 text-[var(--accent)]" strokeWidth={1.6} />
                <span className="mt-3 text-sm font-medium text-[var(--foreground)]">
                  Drop or select WhatsApp PDF / photo quote
                </span>
                <span className="mt-1 text-xs text-[var(--foreground-muted)]">
                  PDF (first 4 pages), JPG, PNG, WebP · resized to ~1,568 px in browser
                </span>
              </button>

              {quotes.length > 0 ? (
                <ul className="mt-4 grid gap-2.5">
                  {quotes.map((q) => {
                    const foundCount = Object.values(q.fields).filter((f) => f.found).length;
                    return (
                      <li
                        key={q.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <CheckCircle2
                            className={`h-4 w-4 shrink-0 ${
                              q.extractionError ? "text-[#a16207]" : "text-[#157347]"
                            }`}
                            strokeWidth={1.8}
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
                          className="rounded-lg p-1.5 text-[var(--foreground-muted)] hover:bg-[var(--surface)] hover:text-[#b42318]"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : null}

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-4">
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
                  onClick={() => {
                    addOrReplaceQuote(createManualQuoteDraft(`Quote ${quotes.length + 1}`));
                    push("/confirm");
                  }}
                >
                  Enter manually
                </Button>
              </div>
            </section>
          ) : (
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold text-[var(--foreground)]">
                  Front photo of electricity bill
                </h3>
                <span className="font-mono text-xs text-[var(--foreground-muted)]">
                  {bill ? "Ready" : "Required"}
                </span>
              </div>
              {renderBillDropzone()}
            </section>
          )}
        </div>

        {/* Right: Bill (in Mode A) + Privacy & Next Action Card */}
        <div className="space-y-6 lg:col-span-5">
          {mode === "solar_audit" ? (
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold text-[var(--foreground)]">
                  Electricity bill (recommended)
                </h3>
                <span className="font-mono text-xs text-[var(--foreground-muted)]">
                  {bill ? "Added" : "Optional"}
                </span>
              </div>
              {renderBillDropzone()}
            </section>
          ) : null}

          {/* Honest Privacy Notice */}
          <aside className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 text-[13px] leading-relaxed text-amber-950">
            <div className="flex items-center gap-2 font-semibold">
              <ShieldAlert className="h-4 w-4 text-[#a16207]" strokeWidth={1.7} />
              Cover personal details first
            </div>
            <p className="mt-2 text-amber-900/90">
              Nothing is stored on our server, but uploaded images are sent to Google Gemini to be
              read. On the free tier, Google may use submitted content to improve its service. Crop
              or cover names, addresses, and account numbers — or use manual entry instead.
            </p>
          </aside>

          {/* Proceed Panel */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <p className="text-xs text-[var(--foreground-muted)]">Next step</p>
            <p className="mt-1 text-sm font-medium text-[var(--foreground)]">
              Review extracted fields beside verbatim document quotes before any math runs.
            </p>
            <Button
              type="button"
              size="lg"
              disabled={busy || !canProceed}
              onClick={() => push("/confirm")}
              className="mt-4 w-full"
            >
              Review and confirm specs
              <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );

  function renderBillDropzone() {
    return (
      <>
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
          className="mt-4 flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--background)] px-5 py-7 text-center transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/50 disabled:opacity-50"
        >
          <ReceiptText className="h-5 w-5 text-[var(--foreground-secondary)]" strokeWidth={1.6} />
          <span className="mt-2.5 text-sm font-medium text-[var(--foreground)]">
            {bill ? "Replace bill photo or PDF" : "Upload bill photo or PDF"}
          </span>
          <span className="mt-1 text-xs text-[var(--foreground-muted)]">
            Include the 12-month unit history table
          </span>
        </button>

        {bill ? (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <CheckCircle2
                className={`h-4 w-4 shrink-0 ${
                  bill.extractionError ? "text-[#a16207]" : "text-[#157347]"
                }`}
                strokeWidth={1.8}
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
              className="rounded-lg p-1.5 text-[var(--foreground-muted)] hover:bg-[var(--surface)] hover:text-[#b42318]"
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.6} />
            </button>
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--border)] pt-4">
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
            onClick={() => {
              setBill(createManualBillDraft());
              push("/confirm");
            }}
          >
            Type 12 unit counts
          </Button>
        </div>
      </>
    );
  }
}

export default function UploadPage() {
  return (
    <Suspense
      fallback={<p className="text-sm text-[var(--foreground-muted)]">Loading upload workspace…</p>}
    >
      <UploadScreenContent />
    </Suspense>
  );
}
