"use client";

import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, FileSearch } from "lucide-react";
import { useScribbleRouter } from "@/components/scribble-transition";
import { useAuditStore } from "@/lib/audit-store";
import {
  BILL_FIELDS,
  QUOTE_FIELD_GROUPS,
  type BillDraft,
  type FieldMeta,
  type QuoteDraft,
} from "@/lib/audit-draft";
import type { ExtractFieldName } from "@/lib/extract-schema";
import { Button } from "@/components/ui/button";

function PreviewViewer({ urls, label }: { urls: string[]; label: string }) {
  const [pageIdx, setPageIdx] = useState(0);
  if (urls.length === 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-6 text-center">
        <FileSearch className="h-6 w-6 text-[var(--foreground-muted)]" strokeWidth={1.5} />
        <p className="mt-2 text-sm font-medium text-[var(--foreground)]">Manual entry mode</p>
        <p className="mt-1 text-xs text-[var(--foreground-muted)]">
          No document image attached for this record.
        </p>
      </div>
    );
  }

  const clamped = Math.min(pageIdx, urls.length - 1);

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 lg:sticky lg:top-24">
      <div className="flex items-center justify-between gap-2 pb-3">
        <span className="truncate text-xs font-medium text-[var(--foreground-secondary)]">
          {label}
        </span>
        {urls.length > 1 ? (
          <div className="flex items-center gap-1.5 font-mono text-xs text-[var(--foreground-muted)] tabular-nums">
            <button
              type="button"
              aria-label="Previous page"
              disabled={clamped === 0}
              onClick={() => setPageIdx((i) => Math.max(0, i - 1))}
              className="rounded p-1 hover:bg-[var(--surface-subtle)] disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span>
              {clamped + 1}/{urls.length}
            </span>
            <button
              type="button"
              aria-label="Next page"
              disabled={clamped >= urls.length - 1}
              onClick={() => setPageIdx((i) => Math.min(urls.length - 1, i + 1))}
              className="rounded p-1 hover:bg-[var(--surface-subtle)] disabled:opacity-40"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={urls[clamped]}
        alt={`${label} page ${clamped + 1}`}
        className="max-h-[70vh] w-full rounded-xl border border-[var(--border)] bg-white object-contain"
      />
    </div>
  );
}

function FieldInputRow({
  label,
  meta,
  kind,
  placeholder,
  options,
  onChange,
}: {
  label: string;
  meta: FieldMeta;
  kind: "text" | "number" | "select";
  placeholder?: string;
  options?: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  const amber = meta.needsReview;
  const inputClass = `h-10 w-full rounded-[8px] border px-3 text-sm tabular-nums transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent)] ${
    amber
      ? "border-amber-400 bg-amber-50/70 text-[var(--foreground)]"
      : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)]"
  }`;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-[13px] font-medium text-[var(--foreground)]">{label}</label>
        {amber ? (
          <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-900">
            <AlertTriangle className="h-3 w-3" strokeWidth={1.7} />
            Check
          </span>
        ) : meta.found ? (
          <span className="font-mono text-[11px] text-[#157347]">Read</span>
        ) : null}
      </div>

      {kind === "select" ? (
        <select
          value={meta.value}
          onChange={(e) => onChange(e.target.value)}
          className={inputClass}
        >
          {options?.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          type="text"
          inputMode={kind === "number" ? "decimal" : "text"}
          value={meta.value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={inputClass}
        />
      )}

      {meta.quote ? (
        <p className="rounded bg-[var(--surface-subtle)] px-2 py-1 font-mono text-[11px] leading-snug text-[var(--foreground-secondary)]">
          &ldquo;{meta.quote}&rdquo;
        </p>
      ) : null}
    </div>
  );
}

export default function ConfirmPage() {
  const { push, transition } = useScribbleRouter();
  const { mode, quotes, updateQuote, bill, updateBill } = useAuditStore();
  const [activeTab, setActiveTab] = useState<string>(() =>
    mode === "cliff_shield" || quotes.length === 0 ? "bill" : quotes[0].id,
  );
  const [confirmedSummary, setConfirmedSummary] = useState(false);

  const activeQuote: QuoteDraft | undefined = quotes.find((q) => q.id === activeTab);
  const showBill = activeTab === "bill" || !activeQuote;

  const setQuoteField = (quoteId: string, name: ExtractFieldName, value: string) => {
    updateQuote(quoteId, (prev) => ({
      ...prev,
      confirmed: false,
      fields: {
        ...prev.fields,
        [name]: {
          ...prev.fields[name],
          value,
          found: value.trim() !== "",
          needsReview: false,
        },
      },
    }));
  };

  const setBillField = (name: ExtractFieldName, value: string) => {
    updateBill((prev) => ({
      ...prev,
      confirmed: false,
      fields: {
        ...prev.fields,
        [name]: {
          ...prev.fields[name],
          value,
          found: value.trim() !== "",
          needsReview: false,
        },
      },
    }));
  };

  const setMonthlyUnit = (index: number, units: string) => {
    updateBill((prev) => {
      const next = [...prev.monthlyUnits];
      next[index] = { ...next[index], units: units.replace(/[^\d.]/g, "") };
      return { ...prev, confirmed: false, monthlyUnits: next };
    });
  };

  const handleConfirmAll = () => {
    transition(() => {
      for (const q of quotes) {
        updateQuote(q.id, (prev) => ({ ...prev, confirmed: true }));
      }
      if (bill) {
        updateBill((prev) => ({ ...prev, confirmed: true }));
      }
      setConfirmedSummary(true);
    });
  };

  if (quotes.length === 0 && !bill) {
    return (
      <div className="wm-enter mx-auto max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
        <h2 className="text-lg font-semibold text-[#04245c]">No documents loaded yet</h2>
        <p className="mt-2 text-sm text-[var(--foreground-secondary)]">
          Upload a solar quote PDF, a DISCO or K-Electric bill photo, or load a synthetic sample
          case to start reviewing extracted fields.
        </p>
        <Button type="button" onClick={() => push("/upload")} className="mt-5">
          Go to Upload
        </Button>
      </div>
    );
  }

  if (confirmedSummary) {
    const confirmedBill: BillDraft | null = bill;
    return (
      <div className="wm-enter space-y-6">
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#157347]" strokeWidth={1.8} />
            <div>
              <h2 className="text-lg font-semibold text-[var(--foreground)]">
                Specs locked in memory
              </h2>
              <p className="mt-1 text-sm text-[var(--foreground-secondary)]">
                These confirmed values are ready for the Phase 2 deterministic rule engine (R1–R9).
                Nothing is stored on any server.
              </p>
            </div>
          </div>
        </section>

        <div className="grid gap-4 md:grid-cols-2">
          {quotes.map((q) => (
            <div
              key={q.id}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
            >
              <p className="text-[15px] font-semibold text-[var(--foreground)]">
                {q.label} · {q.fields.system_type.value || "unspecified"}
              </p>
              <p className="mt-2 font-mono text-xs leading-relaxed text-[var(--foreground-secondary)] tabular-nums">
                Price: Rs {q.fields.total_price_pkr.value || "—"}
                <br />
                Array: {q.fields.panel_count.value || "—"} × {q.fields.panel_watts.value || "—"} W
                <br />
                Inverter: {q.fields.inverter_kw.value || "—"} kW · Sanctioned load:{" "}
                {q.fields.sanctioned_load_kw.value || "—"} kW
              </p>
            </div>
          ))}

          {confirmedBill ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <p className="text-[15px] font-semibold text-[var(--foreground)]">
                Bill · {confirmedBill.fields.disco.value || "Electricity bill"}
              </p>
              <p className="mt-2 font-mono text-xs leading-relaxed text-[var(--foreground-secondary)] tabular-nums">
                Status: {confirmedBill.fields.protected_status.value || "—"}
                <br />
                Current units: {confirmedBill.fields.current_units.value || "—"} kWh · Load:{" "}
                {confirmedBill.fields.sanctioned_load_kw.value || "—"} kW
                <br />
                History: {confirmedBill.monthlyUnits.filter((m) => m.units.trim() !== "").length}{" "}
                months recorded
              </p>
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant="secondary"
            onClick={() => transition(() => setConfirmedSummary(false))}
          >
            Edit confirmed specs
          </Button>
          <Button type="button" variant="ghost" onClick={() => push("/upload")}>
            Back to Upload
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="wm-enter space-y-6">
      {/* Header row + confirm button */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs font-medium text-[var(--accent)]">Step 2 of 3</p>
          <h2 className="mt-1 text-[24px] leading-tight font-semibold tracking-[-0.02em] text-[#04245c]">
            Confirm extracted specs
          </h2>
          <p className="mt-1 text-sm text-[var(--foreground-secondary)]">
            Amber fields are missing, unclear, or low-confidence. Fix anything before rules run.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button type="button" variant="secondary" onClick={() => push("/upload")}>
            Back
          </Button>
          <Button type="button" onClick={handleConfirmAll}>
            Confirm specs
          </Button>
        </div>
      </div>

      {/* Document Tabs */}
      {quotes.length > 0 && (quotes.length > 1 || bill) ? (
        <div className="flex flex-wrap gap-2">
          {quotes.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => setActiveTab(q.id)}
              className={`rounded-[8px] border px-3.5 py-2 text-[13px] font-medium transition-colors ${
                activeTab === q.id
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)] hover:border-[var(--border-strong)]"
              }`}
            >
              {q.label}
            </button>
          ))}
          {bill ? (
            <button
              type="button"
              onClick={() => setActiveTab("bill")}
              className={`rounded-[8px] border px-3.5 py-2 text-[13px] font-medium transition-colors ${
                showBill
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)] hover:border-[var(--border-strong)]"
              }`}
            >
              Electricity bill
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Split-Screen Audit Desk on Desktop */}
      {activeQuote && !showBill ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <PreviewViewer urls={activeQuote.previewUrls} label={activeQuote.sourceName} />
          </div>
          <div className="space-y-5 lg:col-span-7">
            {activeQuote.extractionError ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                {activeQuote.extractionError}
              </div>
            ) : null}
            {QUOTE_FIELD_GROUPS.map((group) => (
              <section
                key={group.title}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
              >
                <h3 className="mb-4 text-sm font-semibold text-[var(--foreground)]">
                  {group.title}
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  {group.fields.map((field) => (
                    <FieldInputRow
                      key={field.name}
                      label={field.label}
                      meta={activeQuote.fields[field.name]}
                      kind={field.kind}
                      placeholder={field.placeholder}
                      options={field.options}
                      onChange={(value) => setQuoteField(activeQuote.id, field.name, value)}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      ) : null}

      {showBill && bill ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <PreviewViewer urls={bill.previewUrls} label={bill.sourceName} />
          </div>
          <div className="space-y-5 lg:col-span-7">
            {bill.extractionError ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                {bill.extractionError}
              </div>
            ) : null}
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <h3 className="mb-4 text-sm font-semibold text-[var(--foreground)]">Bill details</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                {BILL_FIELDS.map((field) => (
                  <FieldInputRow
                    key={field.name}
                    label={field.label}
                    meta={bill.fields[field.name]}
                    kind={field.kind}
                    placeholder={field.placeholder}
                    options={field.options}
                    onChange={(value) => setBillField(field.name, value)}
                  />
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[var(--foreground)]">
                  12-month unit history
                </h3>
                <span className="font-mono text-xs text-[var(--foreground-muted)]">kWh</span>
              </div>
              {bill.fields.monthly_units_history.quote ? (
                <p className="mt-2 rounded bg-[var(--surface-subtle)] px-2.5 py-1.5 font-mono text-[11px] leading-snug text-[var(--foreground-secondary)]">
                  &ldquo;{bill.fields.monthly_units_history.quote.slice(0, 180)}&rdquo;
                </p>
              ) : null}
              <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                {bill.monthlyUnits.map((entry, idx) => (
                  <label
                    key={`${entry.month}-${idx}`}
                    className="flex flex-col gap-1 text-[11px] text-[var(--foreground-muted)]"
                  >
                    <span className="truncate font-mono">{entry.month}</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={entry.units}
                      placeholder="—"
                      onChange={(e) => setMonthlyUnit(idx, e.target.value)}
                      className="h-9 rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-sm text-[var(--foreground)] tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                    />
                  </label>
                ))}
              </div>
            </section>
          </div>
        </div>
      ) : null}
    </div>
  );
}
