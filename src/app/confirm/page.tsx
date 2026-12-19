"use client";

import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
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

function PreviewStrip({ urls, label }: { urls: string[]; label: string }) {
  const [pageIdx, setPageIdx] = useState(0);
  if (urls.length === 0) return null;
  const clamped = Math.min(pageIdx, urls.length - 1);

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
      <div className="flex items-center justify-between pb-2">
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
        className="max-h-72 w-full rounded-lg border border-[var(--border)] bg-white object-contain"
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
          <span className="font-mono text-[11px] text-[#157347]">Verified read</span>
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
          type={kind === "number" ? "text" : "text"}
          inputMode={kind === "number" ? "decimal" : "text"}
          value={meta.value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={inputClass}
        />
      )}

      {meta.quote ? (
        <p className="rounded bg-[var(--surface-subtle)] px-2 py-1 font-mono text-[11px] leading-snug text-[var(--foreground-secondary)]">
          From doc: &ldquo;{meta.quote}&rdquo;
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
      <main className="mx-auto flex min-h-screen w-full max-w-md flex-col px-5 py-7">
        <SiteHeader rightLabel="Step 2 of 3" />
        <section className="mt-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h1 className="text-lg font-medium text-[var(--foreground)]">Nothing to confirm yet</h1>
          <p className="mt-2 text-sm text-[var(--foreground-secondary)]">
            Upload a quote PDF, an electricity bill photo, or load a sample document first.
          </p>
          <Button type="button" onClick={() => push("/upload")} className="mt-5 w-full">
            Go to upload
          </Button>
        </section>
      </main>
    );
  }

  if (confirmedSummary) {
    const confirmedBill: BillDraft | null = bill;
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-md flex-col px-5 py-7">
        <SiteHeader rightLabel="Confirmed" />
        <section className="mt-8 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#157347]" strokeWidth={1.7} />
            <div>
              <h1 className="text-lg font-medium text-[var(--foreground)]">Specs confirmed</h1>
              <p className="mt-1 text-sm leading-relaxed text-[var(--foreground-secondary)]">
                Your confirmed inputs are locked in browser memory. Next, the deterministic rule
                engine (R1–R9) will run on these values — never on raw AI guesses.
              </p>
            </div>
          </div>
        </section>

        <div className="mt-5 space-y-3">
          {quotes.map((q) => (
            <div
              key={q.id}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm"
            >
              <p className="font-medium text-[var(--foreground)]">
                {q.label} · {q.fields.system_type.value || "unspecified"}
              </p>
              <p className="mt-1 font-mono text-xs text-[var(--foreground-secondary)] tabular-nums">
                Price: Rs {q.fields.total_price_pkr.value || "—"} · Panels:{" "}
                {q.fields.panel_count.value || "—"} × {q.fields.panel_watts.value || "—"} W ·
                Inverter: {q.fields.inverter_kw.value || "—"} kW · Load:{" "}
                {q.fields.sanctioned_load_kw.value || "—"} kW
              </p>
            </div>
          ))}

          {confirmedBill ? (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm">
              <p className="font-medium text-[var(--foreground)]">
                Bill · {confirmedBill.fields.disco.value || "Electricity bill"}
              </p>
              <p className="mt-1 font-mono text-xs text-[var(--foreground-secondary)] tabular-nums">
                Status: {confirmedBill.fields.protected_status.value || "—"} · Units:{" "}
                {confirmedBill.fields.current_units.value || "—"} · Load:{" "}
                {confirmedBill.fields.sanctioned_load_kw.value || "—"} kW · History:{" "}
                {confirmedBill.monthlyUnits.filter((m) => m.units.trim() !== "").length} mo
              </p>
            </div>
          ) : null}
        </div>

        <div className="mt-6 grid gap-2.5">
          <Button
            type="button"
            variant="secondary"
            onClick={() => transition(() => setConfirmedSummary(false))}
          >
            Edit confirmed specs
          </Button>
          <Button type="button" variant="ghost" onClick={() => push("/upload")}>
            Back to upload
          </Button>
        </div>

        <p className="mt-auto border-t border-[var(--border)] pt-4 font-mono text-xs text-[var(--foreground-muted)]">
          Phase 1 complete · Phase 2–3 adds R1–R9 math, payback chart &amp; 200-unit cliff report
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col px-5 py-7 pb-28">
      <SiteHeader rightLabel="Step 2 of 3" />

      <div className="mt-6">
        <h1 className="text-[24px] leading-tight font-medium tracking-[-0.02em] text-[var(--foreground)]">
          Confirm what was read
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--foreground-secondary)]">
          Amber fields are missing, unclear, or low-confidence. Fix anything that looks wrong
          before continuing.
        </p>
      </div>

      {/* Tabs when multiple documents exist */}
      {quotes.length > 0 && (quotes.length > 1 || bill) ? (
        <div className="mt-5 flex gap-1.5 overflow-x-auto pb-1">
          {quotes.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => setActiveTab(q.id)}
              className={`shrink-0 rounded-[8px] border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                activeTab === q.id
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)]"
              }`}
            >
              {q.label}
            </button>
          ))}
          {bill ? (
            <button
              type="button"
              onClick={() => setActiveTab("bill")}
              className={`shrink-0 rounded-[8px] border px-3 py-1.5 text-[13px] font-medium transition-colors ${
                showBill
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground-secondary)]"
              }`}
            >
              Electricity bill
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Quote Confirm Form */}
      {activeQuote && !showBill ? (
        <div className="mt-5 space-y-5">
          {activeQuote.extractionError ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
              {activeQuote.extractionError}
            </div>
          ) : null}

          <PreviewStrip urls={activeQuote.previewUrls} label={activeQuote.sourceName} />

          {QUOTE_FIELD_GROUPS.map((group) => (
            <section
              key={group.title}
              className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
            >
              <h2 className="text-sm font-medium text-[var(--foreground)]">{group.title}</h2>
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
            </section>
          ))}
        </div>
      ) : null}

      {/* Bill Confirm Form */}
      {showBill && bill ? (
        <div className="mt-5 space-y-5">
          {bill.extractionError ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
              {bill.extractionError}
            </div>
          ) : null}

          <PreviewStrip urls={bill.previewUrls} label={bill.sourceName} />

          <section className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <h2 className="text-sm font-medium text-[var(--foreground)]">Bill details</h2>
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
          </section>

          <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-[var(--foreground)]">
                12-month unit history
              </h2>
              <span className="font-mono text-xs text-[var(--foreground-muted)]">kWh</span>
            </div>
            {bill.fields.monthly_units_history.quote ? (
              <p className="mt-2 rounded bg-[var(--surface-subtle)] px-2 py-1 font-mono text-[11px] leading-snug text-[var(--foreground-secondary)]">
                From doc: &ldquo;{bill.fields.monthly_units_history.quote.slice(0, 140)}&rdquo;
              </p>
            ) : null}
            <div className="mt-3 grid grid-cols-3 gap-2">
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
                    className="h-9 rounded-[8px] border border-[var(--border-strong)] bg-[var(--surface)] px-2 text-sm text-[var(--foreground)] tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                </label>
              ))}
            </div>
          </section>
        </div>
      ) : null}

      <div className="fixed inset-x-0 bottom-0 border-t border-[var(--border)] bg-[var(--background)]/95 px-5 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-md gap-2">
          <Button
            type="button"
            variant="secondary"
            size="lg"
            onClick={() => push("/upload")}
            className="shrink-0"
          >
            Back
          </Button>
          <Button type="button" size="lg" onClick={handleConfirmAll} className="flex-1">
            Confirm specs
          </Button>
        </div>
      </div>
    </main>
  );
}
