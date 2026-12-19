"use client";

import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, FileSearch } from "lucide-react";
import { GsapPageScope } from "@/components/gsap-motion";
import { StepProgress } from "@/components/step-progress";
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
        <p className="mt-2 text-sm font-medium text-[var(--surface-ink)]">Manual entry</p>
        <p className="mt-1 text-xs text-[var(--foreground-muted)]">
          No document image attached to this record.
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
              className="rounded p-1 transition-colors hover:bg-[var(--surface-subtle)] disabled:opacity-40"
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
              className="rounded p-1 transition-colors hover:bg-[var(--surface-subtle)] disabled:opacity-40"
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
  const inputClass = `h-10 w-full rounded-[8px] border px-3 text-[14px] tabular-nums transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] ${
    amber
      ? "border-amber-400 bg-[var(--status-amber-bg)] text-[var(--surface-ink)]"
      : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--surface-ink)]"
  }`;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-[13px] font-medium text-[var(--foreground)]">{label}</label>
        {amber ? (
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-[#784402]">
            <AlertTriangle className="h-3 w-3" strokeWidth={1.7} />
            Check
          </span>
        ) : meta.found ? (
          <span className="font-mono text-[11px] text-[var(--status-solid)]">Read</span>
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
        <p className="rounded-md bg-[var(--background)] px-2.5 py-1.5 font-mono text-[11px] leading-snug text-[var(--foreground-secondary)]">
          {meta.quote}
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
      <GsapPageScope>
        <div
          data-gsap="hero"
          className="mx-auto max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center"
        >
          <h1 className="text-[20px] font-semibold text-[var(--surface-ink)]">
            No documents loaded
          </h1>
          <p className="mt-2 text-[14px] text-[var(--foreground-secondary)]">
            Upload a solar quote PDF, a DISCO or K-Electric bill photo, or load a sample case
            to review extracted fields.
          </p>
          <Button type="button" onClick={() => push("/upload")} className="mt-6">
            Go to upload
          </Button>
        </div>
      </GsapPageScope>
    );
  }

  if (confirmedSummary) {
    const confirmedBill: BillDraft | null = bill;
    return (
      <GsapPageScope className="space-y-6">
        <div data-gsap="hero" className="space-y-3 border-b border-[var(--border)] pb-6">
          <StepProgress current={3} />
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-1 h-5 w-5 shrink-0 text-[var(--status-solid)]"
              strokeWidth={1.85}
            />
            <div>
              <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.022em] text-[var(--surface-ink)]">
                Specs confirmed in memory
              </h1>
              <p className="mt-1 text-[14px] text-[var(--foreground-secondary)]">
                These verified inputs are locked for the Phase 2 deterministic rule engine (R1–R9).
                Nothing is stored on any server.
              </p>
            </div>
          </div>
        </div>

        <div data-gsap="hero" className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <ul className="divide-y divide-[var(--border)]">
            {quotes.map((q) => (
              <li key={q.id} className="flex flex-col gap-1 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[15px] font-semibold text-[var(--surface-ink)]">
                    {q.label} — {q.fields.system_type.value || "unspecified"}
                  </p>
                  <p className="mt-0.5 text-[13px] text-[var(--foreground-secondary)] tabular-nums">
                    {q.fields.panel_count.value || "—"} × {q.fields.panel_watts.value || "—"} W ·{" "}
                    {q.fields.inverter_kw.value || "—"} kW inverter · Load{" "}
                    {q.fields.sanctioned_load_kw.value || "—"} kW
                  </p>
                </div>
                <p className="font-mono text-[15px] font-medium text-[var(--surface-ink)] tabular-nums">
                  Rs {q.fields.total_price_pkr.value || "—"}
                </p>
              </li>
            ))}

            {confirmedBill ? (
              <li className="flex flex-col gap-1 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[15px] font-semibold text-[var(--surface-ink)]">
                    {confirmedBill.fields.disco.value || "Electricity bill"}
                  </p>
                  <p className="mt-0.5 text-[13px] text-[var(--foreground-secondary)] tabular-nums">
                    {confirmedBill.fields.protected_status.value || "—"} · Load{" "}
                    {confirmedBill.fields.sanctioned_load_kw.value || "—"} kW ·{" "}
                    {confirmedBill.monthlyUnits.filter((m) => m.units.trim() !== "").length}{" "}
                    months recorded
                  </p>
                </div>
                <p className="font-mono text-[15px] font-medium text-[var(--surface-ink)] tabular-nums">
                  {confirmedBill.fields.current_units.value || "—"} kWh
                </p>
              </li>
            ) : null}
          </ul>
        </div>

        <div data-gsap="hero" className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant="secondary"
            onClick={() => transition(() => setConfirmedSummary(false))}
          >
            Edit specs
          </Button>
          <Button type="button" variant="ghost" onClick={() => push("/upload")}>
            Back to upload
          </Button>
        </div>
      </GsapPageScope>
    );
  }

  return (
    <GsapPageScope className="space-y-6">
      {/* Header row + confirm button */}
      <div
        data-gsap="hero"
        className="flex flex-col gap-4 border-b border-[var(--border)] pb-6 sm:flex-row sm:items-end sm:justify-between"
      >
        <div className="space-y-3">
          <StepProgress current={2} />
          <div>
            <h1 className="text-[28px] leading-[1.15] font-semibold tracking-[-0.024em] text-[var(--surface-ink)]">
              Confirm extracted specs
            </h1>
            <p className="mt-1.5 text-[14px] text-[var(--foreground-secondary)]">
              Amber fields are missing, unclear, or low-confidence. Fix anything before rules run.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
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
        <div data-gsap="hero" className="flex flex-wrap gap-2">
          {quotes.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => setActiveTab(q.id)}
              className={`rounded-[8px] border px-3.5 py-2 text-[13px] font-medium transition-colors duration-150 ${
                activeTab === q.id
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--foreground)]"
              }`}
            >
              {q.label}
            </button>
          ))}
          {bill ? (
            <button
              type="button"
              onClick={() => setActiveTab("bill")}
              className={`rounded-[8px] border px-3.5 py-2 text-[13px] font-medium transition-colors duration-150 ${
                showBill
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--foreground)]"
              }`}
            >
              Electricity bill
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Split-Screen Audit Desk */}
      {activeQuote && !showBill ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div data-gsap="hero" className="lg:col-span-5">
            <PreviewViewer urls={activeQuote.previewUrls} label={activeQuote.sourceName} />
          </div>
          <div data-gsap="hero" className="space-y-5 lg:col-span-7">
            {activeQuote.extractionError ? (
              <div className="rounded-xl border border-amber-200 bg-[var(--status-amber-bg)] p-4 text-[14px] text-[#5c3603]">
                {activeQuote.extractionError}
              </div>
            ) : null}
            {QUOTE_FIELD_GROUPS.map((group) => (
              <section
                key={group.title}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
              >
                <h2 className="mb-4 text-[14px] font-semibold text-[var(--surface-ink)]">
                  {group.title}
                </h2>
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
          <div data-gsap="hero" className="lg:col-span-5">
            <PreviewViewer urls={bill.previewUrls} label={bill.sourceName} />
          </div>
          <div data-gsap="hero" className="space-y-5 lg:col-span-7">
            {bill.extractionError ? (
              <div className="rounded-xl border border-amber-200 bg-[var(--status-amber-bg)] p-4 text-[14px] text-[#5c3603]">
                {bill.extractionError}
              </div>
            ) : null}
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <h2 className="mb-4 text-[14px] font-semibold text-[var(--surface-ink)]">
                Bill details
              </h2>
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
                <h2 className="text-[14px] font-semibold text-[var(--surface-ink)]">
                  12-month unit history
                </h2>
                <span className="font-mono text-xs text-[var(--foreground-muted)]">kWh</span>
              </div>
              {bill.fields.monthly_units_history.quote ? (
                <p className="mt-2 rounded-md bg-[var(--background)] px-2.5 py-1.5 font-mono text-[11px] leading-snug text-[var(--foreground-secondary)]">
                  {bill.fields.monthly_units_history.quote.slice(0, 180)}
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
                      className="h-9 rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-[14px] text-[var(--surface-ink)] tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                    />
                  </label>
                ))}
              </div>
            </section>
          </div>
        </div>
      ) : null}
    </GsapPageScope>
  );
}
