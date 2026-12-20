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
import { GsapPageScope } from "@/components/gsap-motion";
import { StepProgress } from "@/components/step-progress";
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
  const [dragTarget, setDragTarget] = useState<"quote" | "bill" | null>(null);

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
      setStatusMsg(`Loading ${filename}`);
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
    <GsapPageScope className="space-y-8">
      {/* Header + Progress + Mode Switcher */}
      <div
        data-gsap="hero"
        className="flex flex-col gap-5 border-b border-[var(--border)] pb-6 lg:flex-row lg:items-end lg:justify-between"
      >
        <div className="space-y-3">
          <StepProgress current={1} />
          <div>
            <h1 className="text-[28px] leading-[1.15] font-semibold tracking-[-0.024em] text-[var(--surface-ink)]">
              {mode === "solar_audit" ? "Upload quotes and bill" : "Upload electricity bill"}
            </h1>
            <p className="mt-1.5 max-w-[58ch] text-[14px] leading-relaxed text-[var(--foreground-secondary)]">
              {mode === "solar_audit"
                ? "Add 1 to 3 WhatsApp quotes (PDF or photo) and an optional DISCO or K-Electric bill."
                : "Upload the front photo of your bill or type the 12 monthly unit counts manually."}
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Audit mode"
          className="relative inline-grid grid-cols-2 rounded-[10px] border border-[var(--border)] bg-[var(--surface-subtle)] p-1 sm:w-[296px]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-[8px] bg-[var(--surface)] shadow-[0_1px_2px_rgba(8,27,58,0.08)] transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              transform:
                mode === "cliff_shield" ? "translateX(100%)" : "translateX(0%)",
            }}
          />
          <button
            role="tab"
            type="button"
            aria-selected={mode === "solar_audit"}
            onClick={() => switchMode("solar_audit")}
            className={`relative z-10 h-9 rounded-[8px] px-3 text-[13px] font-medium transition-colors duration-150 ${
              mode === "solar_audit"
                ? "text-[var(--surface-ink)]"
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
            className={`relative z-10 h-9 rounded-[8px] px-3 text-[13px] font-medium transition-colors duration-150 ${
              mode === "cliff_shield"
                ? "text-[var(--surface-ink)]"
                : "text-[var(--foreground-secondary)] hover:text-[var(--foreground)]"
            }`}
          >
            200-unit cliff
          </button>
        </div>
      </div>

      {/* Status / Error Feedback */}
      {busy && statusMsg ? (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-[var(--accent)]/25 bg-[var(--accent-soft)] px-4 py-3 text-[14px] font-medium text-[var(--surface-ink)]"
        >
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--accent)]" />
          <span>{statusMsg}</span>
        </div>
      ) : null}

      {errorMsg ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-[var(--status-red-bg)] px-4 py-3 text-[14px] text-[var(--status-red)]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.7} />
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
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-[var(--status-amber-bg)] px-4 py-3 text-[14px] text-[var(--status-amber)]">
          <RotateCcw className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.7} />
          <p>{warningMsg}</p>
        </div>
      ) : null}

      {/* Main 2-column Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div key={mode} data-gsap="hero" className="wm-panel-enter space-y-6 lg:col-span-7">
          {mode === "solar_audit" ? (
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-semibold text-[var(--surface-ink)]">
                  Solar quotes
                </h2>
                <span className="font-mono text-xs text-[var(--foreground-muted)] tabular-nums">
                  {quotes.length} / 3 added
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
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragTarget("quote");
                }}
                onDragLeave={() => setDragTarget(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragTarget(null);
                  if (e.dataTransfer.files?.length) {
                    void handleQuoteFiles(e.dataTransfer.files);
                  }
                }}
                className={`group mt-4 flex w-full flex-col items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center transition-[border-color,background-color,transform,box-shadow] duration-200 disabled:opacity-50 ${
                  dragTarget === "quote"
                    ? "scale-[1.01] border-[var(--accent)] bg-[var(--accent-soft)] shadow-[0_0_0_4px_rgba(15,82,255,0.08)]"
                    : "border-[var(--border-strong)] bg-[var(--background)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/50"
                }`}
              >
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)] transition-transform duration-200 group-hover:-translate-y-0.5 ${
                    dragTarget === "quote" ? "wm-drag-bob" : ""
                  }`}
                >
                  <Upload className="h-5 w-5" strokeWidth={1.65} />
                </span>
                <span className="mt-3 text-[14px] font-medium text-[var(--surface-ink)]">
                  Drop or select WhatsApp PDF or photo quote
                </span>
                <span className="mt-1 text-xs text-[var(--foreground-muted)]">
                  PDF (first 4 pages), JPG, PNG, WebP · resized on-device
                </span>
              </button>

              {quotes.length > 0 ? (
                <ul className="mt-4 divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--background)]">
                  {quotes.map((q) => {
                    const foundCount = Object.values(q.fields).filter((f) => f.found).length;
                    return (
                      <li
                        key={q.id}
                        className="wm-panel-enter flex items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <CheckCircle2
                            className={`h-4 w-4 shrink-0 ${
                              q.extractionError
                                ? "text-[var(--status-amber)]"
                                : "text-[var(--status-solid)]"
                            }`}
                            strokeWidth={1.8}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-[14px] font-medium text-[var(--surface-ink)]">
                              {q.label} — {q.sourceName}
                            </p>
                            <p className="font-mono text-xs text-[var(--foreground-muted)] tabular-nums">
                              {foundCount} fields read · {q.previewUrls.length} page(s)
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${q.label}`}
                          onClick={() => removeQuote(q.id)}
                          className="rounded-lg p-1.5 text-[var(--foreground-muted)] transition-colors hover:bg-[var(--surface)] hover:text-[var(--status-red)]"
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
                  Sample Case A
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
                  <FileText
                    className="h-3.5 w-3.5 text-[var(--foreground-secondary)]"
                    strokeWidth={1.6}
                  />
                  Sample Case B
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
                <h2 className="text-[15px] font-semibold text-[var(--surface-ink)]">
                  Front photo of electricity bill
                </h2>
                <span className="font-mono text-xs text-[var(--foreground-muted)]">
                  {bill ? "Ready" : "Required"}
                </span>
              </div>
              {renderBillDropzone()}
            </section>
          )}
        </div>

        {/* Right rail */}
        <div data-gsap="hero" className="space-y-6 lg:col-span-5">
          {mode === "solar_audit" ? (
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-semibold text-[var(--surface-ink)]">
                  Electricity bill
                </h2>
                <span className="font-mono text-xs text-[var(--foreground-muted)]">
                  {bill ? "Added" : "Recommended"}
                </span>
              </div>
              {renderBillDropzone()}
            </section>
          ) : null}

          <aside className="rounded-2xl border border-amber-200 bg-[var(--status-amber-bg)] p-5 text-[13px] leading-relaxed text-[#5c3603]">
            <div className="flex items-center gap-2 font-semibold text-[#5c3603]">
              <ShieldAlert className="h-4 w-4 text-[var(--status-amber)]" strokeWidth={1.7} />
              <span>Cover personal details first</span>
            </div>
            <p className="mt-2">
              Nothing is stored on our server, but uploaded images go to Google Gemini to be read.
              On the free tier, Google may review submitted images. Crop or cover your name,
              address, and account number, or enter numbers manually.
            </p>
          </aside>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <p className="text-[14px] font-medium text-[var(--surface-ink)]">
              Review extracted fields next
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--foreground-secondary)]">
              Every number is paired with its verbatim quote snippet before any check runs.
            </p>
            <Button
              type="button"
              size="lg"
              disabled={busy || !canProceed}
              onClick={() => push("/confirm")}
              className="mt-4 w-full"
            >
              Continue to confirm
              <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
            </Button>
          </div>
        </div>
      </div>
    </GsapPageScope>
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
          onDragOver={(e) => {
            e.preventDefault();
            setDragTarget("bill");
          }}
          onDragLeave={() => setDragTarget(null)}
          onDrop={(e) => {
            e.preventDefault();
            setDragTarget(null);
            const file = e.dataTransfer.files?.[0];
            if (file) void handleBillFile(file);
          }}
          className={`group mt-4 flex w-full flex-col items-center justify-center rounded-xl border border-dashed px-5 py-8 text-center transition-[border-color,background-color,transform,box-shadow] duration-200 disabled:opacity-50 ${
            dragTarget === "bill"
              ? "scale-[1.01] border-[var(--accent)] bg-[var(--accent-soft)] shadow-[0_0_0_4px_rgba(15,82,255,0.08)]"
              : "border-[var(--border-strong)] bg-[var(--background)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/50"
          }`}
        >
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)] transition-transform duration-200 group-hover:-translate-y-0.5 ${
              dragTarget === "bill" ? "wm-drag-bob" : ""
            }`}
          >
            <ReceiptText className="h-4 w-4" strokeWidth={1.65} />
          </span>
          <span className="mt-2.5 text-[14px] font-medium text-[var(--surface-ink)]">
            {bill ? "Replace bill photo or PDF" : "Upload bill photo or PDF"}
          </span>
          <span className="mt-1 text-xs text-[var(--foreground-muted)]">
            Keep the 12-month unit history table visible
          </span>
        </button>

        {bill ? (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <CheckCircle2
                className={`h-4 w-4 shrink-0 ${
                  bill.extractionError
                    ? "text-[var(--status-amber)]"
                    : "text-[var(--status-solid)]"
                }`}
                strokeWidth={1.8}
              />
              <div className="min-w-0">
                <p className="truncate text-[14px] font-medium text-[var(--surface-ink)]">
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
              className="rounded-lg p-1.5 text-[var(--foreground-muted)] transition-colors hover:bg-[var(--surface)] hover:text-[var(--status-red)]"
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
            <ReceiptText
              className="h-3.5 w-3.5 text-[var(--foreground-secondary)]"
              strokeWidth={1.6}
            />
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
      fallback={<p className="text-sm text-[var(--foreground-muted)]">Loading upload workspace</p>}
    >
      <UploadScreenContent />
    </Suspense>
  );
}
