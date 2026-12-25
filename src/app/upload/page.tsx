"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Check,
  FileText,
  ReceiptText,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { FlowBar, PageTitle } from "@/components/flow-bar";
import { useScribbleRouter } from "@/components/scribble-transition";
import {
  createManualBillDraft,
  createManualQuoteDraft,
  useAuditStore,
  type AppMode,
} from "@/lib/audit-store";
import { processBillFile, processQuoteFile } from "@/lib/extract-client";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/sheet";
import { plural } from "@/lib/format";

const ACCEPT = "application/pdf,image/jpeg,image/png,image/webp";

function DropZone({
  icon: Icon,
  title,
  note,
  disabled,
  multiple = false,
  onFiles,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  title: string;
  note: string;
  disabled: boolean;
  multiple?: boolean;
  onFiles: (files: FileList) => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [over, setOver] = useState(false);

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) onFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          if (e.dataTransfer.files?.length) onFiles(e.dataTransfer.files);
        }}
        className={`group flex min-h-[148px] w-full flex-1 flex-col items-center justify-center gap-1 rounded-lg border-[1.5px] border-dashed px-5 py-6 text-center transition-colors duration-150 disabled:opacity-50 ${
          over
            ? "border-accent bg-accent-soft"
            : "border-line-strong bg-sunken hover:border-accent hover:bg-accent-soft"
        }`}
      >
        <Icon
          className={`mb-1 h-6 w-6 text-accent transition-transform duration-200 ease-[var(--ease)] ${
            over ? "-translate-y-2 scale-125 -rotate-6" : "group-hover:-translate-y-1 group-hover:-rotate-6"
          }`}
          strokeWidth={1.7}
        />
        <span className="text-[15px] font-semibold text-ink">{over ? "Let go to add it" : title}</span>
        <span className="text-[13px] text-ink-3">{note}</span>
      </button>
    </>
  );
}

function LoadedFile({
  name,
  detail,
  problem,
  removeLabel,
  onRemove,
}: {
  name: string;
  detail: string;
  problem: boolean;
  removeLabel: string;
  onRemove: () => void;
}) {
  return (
    <div className="sweep flex items-center gap-3 rounded-lg border border-line px-3 py-2">
      {problem ? (
        <TriangleAlert className="h-5 w-5 shrink-0 text-warn" strokeWidth={1.8} />
      ) : (
        <Check className="ink-icon h-5 w-5 shrink-0 text-good" strokeWidth={2.2} />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-semibold text-ink">{name}</p>
        <p className="text-[13px] leading-snug text-ink-3">{detail}</p>
      </div>
      <Button type="button" variant="ghost" size="icon" aria-label={removeLabel} onClick={onRemove}>
        <Trash2 className="h-4 w-4" strokeWidth={1.7} />
      </Button>
    </div>
  );
}

/** Shown while a file is being read: the marker runs down the page. */
function ReadingPage() {
  return (
    <svg viewBox="0 0 16 20" aria-hidden="true" className="-my-1 h-5 w-4 shrink-0 text-accent">
      <rect x="1" y="1" width="14" height="18" rx="1.5" fill="#fff" stroke="currentColor" strokeWidth="1.6" />
      <path className="reading" d="M3 5.5 H13" stroke="var(--marker)" strokeWidth="3.5" />
      <path d="M4 5.5 H12 M4 10 H11 M4 14.5 H9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

const BILL_CHECKLIST = [
  ["Units this month", "On a Time-of-Use bill, both the peak and the off-peak line."],
  ["Units for the last 12 months", "The table or bar chart. Six of these months decide your rate."],
  ["Sanctioned load in kW", "If it is not printed, you can add it on the next screen."],
] as const;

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

  const billColumn = (
    <section className="flex flex-col gap-3 p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[15px] font-semibold text-ink">Electricity bill</h2>
        <span className="text-[13px] text-ink-3">
          {mode === "solar_audit" ? "Optional, needed for payback" : "Front page"}
        </span>
      </div>
      <DropZone
        icon={ReceiptText}
        title={bill ? "Replace the bill" : "Add the bill"}
        note="Photo or PDF, with the 12-month units table showing"
        disabled={busy}
        onFiles={(files) => void handleBillFile(files[0])}
      />
      {bill ? (
        <LoadedFile
          name={bill.sourceName}
          detail={`${plural(bill.monthlyUnits.filter((m) => m.units.trim() !== "").length, "month")} of units`}
          problem={Boolean(bill.extractionError)}
          removeLabel="Remove bill"
          onRemove={() => setBill(null)}
        />
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={busy}
          onClick={() => {
            setBill(createManualBillDraft());
            push("/confirm");
          }}
        >
          Type it in
        </Button>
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
          Use a sample bill
        </Button>
      </div>
    </section>
  );

  return (
    <>
      <FlowBar current={1}>
        <Button
          type="button"
          size="sm"
          disabled={busy || !canProceed}
          onClick={() => push("/confirm")}
        >
          Check the figures
          <ArrowRight className="h-4 w-4" strokeWidth={2} />
        </Button>
      </FlowBar>

      <div className="wrap space-y-5 py-7 lg:py-9">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <PageTitle
            title={mode === "solar_audit" ? "Add your solar quote" : "Add your electricity bill"}
            lead={
              mode === "solar_audit"
                ? "One quote, or up to three to compare. A bill lets us work out the real payback for your home."
                : "We read the units, the sanctioned load and the last 12 months, then check the 200-unit rule."
            }
          />
          <Segmented<AppMode>
            label="What to check"
            value={mode}
            onChange={switchMode}
            options={[
              { value: "solar_audit", label: "Solar quote" },
              { value: "cliff_shield", label: "Electricity bill" },
            ]}
          />
        </div>

        {errorMsg ? (
          <div
            role="alert"
            className="flex items-center gap-3 rounded-lg bg-bad-soft px-4 py-2.5 text-[14px] text-bad"
          >
            <AlertCircle className="h-5 w-5 shrink-0" strokeWidth={1.8} />
            <p className="flex-1">{errorMsg}</p>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="rounded px-1 font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        ) : null}

        {warningMsg ? (
          <p
            role="status"
            className="flex items-center gap-3 rounded-lg bg-warn-soft px-4 py-2.5 text-[14px] text-warn"
          >
            <TriangleAlert className="h-5 w-5 shrink-0" strokeWidth={1.8} />
            {warningMsg}
          </p>
        ) : null}

        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="flex items-start gap-3 border-b border-line bg-warn-soft px-4 py-3 text-[14px] leading-snug text-ink sm:px-5">
            <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-warn" strokeWidth={1.8} />
            <p>
              <strong className="font-semibold">
                Cover your name, address and account number first.
              </strong>{" "}
              Images are sent to Google Gemini to be read, and Google may review them. Nothing is
              stored on our server. You can also type the figures in.
            </p>
          </div>

          {busy ? (
            <p
              role="status"
              className="flex items-center gap-3 border-b border-line bg-accent-soft px-4 py-2.5 text-[14px] font-semibold text-ink sm:px-5"
            >
              <ReadingPage />
              {statusMsg ?? "Working on it"}
            </p>
          ) : null}

          <div className="grid divide-y divide-line lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:divide-x lg:divide-y-0">
            {mode === "solar_audit" ? (
              <section className="flex flex-col gap-3 p-4 sm:p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="text-[15px] font-semibold text-ink">Solar quotes</h2>
                  <span className="text-[13px] text-ink-3">{quotes.length} of 3</span>
                </div>
                <DropZone
                  icon={FileText}
                  title={quotes.length > 0 ? "Add another quote" : "Add the quote"}
                  note="PDF from WhatsApp (first 4 pages) or a photo"
                  disabled={busy || quotes.length >= 3}
                  multiple
                  onFiles={(files) => void handleQuoteFiles(files)}
                />
                {quotes.map((q) => (
                  <LoadedFile
                    key={q.id}
                    name={q.sourceName}
                    detail={`${q.label}, ${plural(Object.values(q.fields).filter((f) => f.found).length, "figure")} ${q.previewUrls.length > 0 ? `read from ${plural(q.previewUrls.length, "page")}` : "filled in"}`}
                    problem={Boolean(q.extractionError)}
                    removeLabel={`Remove ${q.label}`}
                    onRemove={() => removeQuote(q.id)}
                  />
                ))}
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={busy || quotes.length >= 3}
                    onClick={() => {
                      addOrReplaceQuote(createManualQuoteDraft(`Quote ${quotes.length + 1}`));
                      push("/confirm");
                    }}
                  >
                    Type it in
                  </Button>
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
                    Sample 10 kW quote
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
                    Sample 6 kW hybrid
                  </Button>
                </div>
              </section>
            ) : null}

            {billColumn}

            {mode === "cliff_shield" ? (
              <section className="p-4 sm:p-5">
                <h2 className="text-[15px] font-semibold text-ink">Keep these in the photo</h2>
                <dl className="mt-2 divide-y divide-line text-[14px]">
                  {BILL_CHECKLIST.map(([term, why]) => (
                    <div key={term} className="py-2.5">
                      <dt className="font-semibold text-ink">{term}</dt>
                      <dd className="text-ink-2">{why}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}
          </div>
        </div>
      </div>
    </>
  );
}

export default function UploadPage() {
  return (
    <Suspense
      fallback={<p className="wrap py-10 text-[14px] text-ink-3">Getting the upload screen ready</p>}
    >
      <UploadScreenContent />
    </Suspense>
  );
}
