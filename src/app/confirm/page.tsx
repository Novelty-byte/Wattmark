"use client";

import React, { useId, useState } from "react";
import { ArrowRight, Check, ChevronLeft, ChevronRight, TriangleAlert } from "lucide-react";
import { Crow } from "@/components/crow";
import { FlowBar, PageTitle } from "@/components/flow-bar";
import { SampleReports } from "@/components/sample-reports";
import { useScribbleRouter } from "@/components/scribble-transition";
import { useAuditStore } from "@/lib/audit-store";
import {
  BILL_FIELDS,
  QUOTE_FIELD_GROUPS,
  type FieldMeta,
  type QuoteDraft,
} from "@/lib/audit-draft";
import type { ExtractFieldName } from "@/lib/extract-schema";
import type { MeterType, OccupancyProfile } from "@/core/types";
import { cityYields } from "@/core/data";
import { Button } from "@/components/ui/button";
import { Segmented, Sheet, SheetHeader, Tag } from "@/components/ui/sheet";
import { plural } from "@/lib/format";

const CONTROL =
  "h-10 w-full rounded-lg border px-3 text-[15px] text-ink transition-colors duration-150 placeholder:text-ink-3 hover:border-ink-3 focus:border-accent focus:outline-2 focus:outline-offset-0 focus:outline-accent/30";

function Preview({ urls, label, wasRead }: { urls: string[]; label: string; wasRead: boolean }) {
  const [pageIdx, setPageIdx] = useState(0);
  const page = Math.min(pageIdx, urls.length - 1);

  return (
    <Sheet className="lg:sticky lg:top-[128px] lg:self-start">
      <div className="flex h-11 items-center justify-between gap-2 border-b border-line px-4 text-[13px] sm:px-5">
        <span className="truncate font-semibold text-ink-2">{label}</span>
        {urls.length > 1 ? (
          <div className="flex shrink-0 items-center gap-1 text-ink-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Previous page"
              disabled={page === 0}
              onClick={() => setPageIdx(page - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            {page + 1} of {urls.length}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Next page"
              disabled={page >= urls.length - 1}
              onClick={() => setPageIdx(page + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        ) : null}
      </div>
      <div className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={urls[page]}
          alt={`${label}, page ${page + 1}`}
          className="max-h-[calc(100vh-190px)] w-full bg-white object-contain"
        />
        {wasRead ? <span aria-hidden="true" className="scan-pass" /> : null}
      </div>
    </Sheet>
  );
}

function FieldRow({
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
  const id = useId();
  const [wasFlagged] = useState(meta.needsReview);
  const control = `${CONTROL} ${meta.needsReview ? "border-warn-line bg-warn-soft" : "border-line-strong bg-surface"}`;

  return (
    <div className="group grid items-center gap-x-4 gap-y-1.5 px-4 py-2 sm:grid-cols-[minmax(0,5fr)_minmax(0,5fr)_minmax(0,6fr)] sm:px-5">
      <label htmlFor={id} className="text-[14px] leading-snug font-medium text-ink">
        {label}
      </label>
      {kind === "select" ? (
        <select
          id={id}
          value={meta.value}
          onChange={(e) => onChange(e.target.value)}
          className={`${control} pl-2`}
        >
          {options?.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={id}
          type="text"
          inputMode={kind === "number" ? "decimal" : "text"}
          value={meta.value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={control}
        />
      )}
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[13px] leading-snug text-ink-3">
        {meta.needsReview ? (
          <Tag tone="warn">
            <TriangleAlert className="h-3.5 w-3.5" strokeWidth={2} />
            Check this
          </Tag>
        ) : wasFlagged ? (
          <Tag tone="good">
            <Check className="ink-icon h-3.5 w-3.5" strokeWidth={2.4} />
            Checked
          </Tag>
        ) : null}
        {meta.quote ? (
          <q className="min-w-0 break-words">
            <span className="read-from">{meta.quote}</span>
          </q>
        ) : null}
      </div>
    </div>
  );
}

function ExtractionProblem({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="flex items-center gap-3 rounded-lg bg-warn-soft px-4 py-2.5 text-[14px] text-warn">
      <TriangleAlert className="h-5 w-5 shrink-0" strokeWidth={1.8} />
      {message}
    </p>
  );
}

function Choices<T extends string | number>({
  legend,
  value,
  options,
  onChange,
}: {
  legend: string;
  value: T;
  options: Array<{ value: T; title: string; desc?: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="grid gap-3 px-4 py-4 sm:px-5 md:grid-cols-[230px_1fr] md:items-center md:gap-6">
      <legend className="float-left text-[15px] font-semibold text-ink md:contents">
        <span className="md:max-w-[24ch]">{legend}</span>
      </legend>
      <div className="grid overflow-hidden rounded-lg border border-line-strong sm:grid-cols-3">
        {options.map((opt) => (
          <label
            key={opt.value}
            className="relative cursor-pointer border-line-strong px-3.5 py-2.5 transition-colors duration-150 not-last:border-b hover:bg-sunken has-checked:bg-accent-soft has-checked:text-accent has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-accent sm:not-last:border-r sm:not-last:border-b-0"
          >
            <input
              type="radio"
              name={legend}
              checked={value === opt.value}
              onChange={() => onChange(opt.value)}
              className="peer sr-only"
            />
            <Check
              aria-hidden="true"
              className="absolute top-3 right-3 hidden h-4 w-4 peer-checked:block peer-checked:[&>*]:[animation:ink-icon_300ms_ease-out_both] [&>*]:[stroke-dasharray:60_66]"
              strokeWidth={2.4}
            />
            <span className="block text-[14px] font-semibold">{opt.title}</span>
            {opt.desc ? (
              <span className="block text-[13px] leading-snug text-ink-3">{opt.desc}</span>
            ) : null}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const OCCUPANCY_OPTIONS: Array<{
  value: OccupancyProfile;
  title: string;
  desc: string;
}> = [
  {
    value: "daytime_high",
    title: "Mostly daytime",
    desc: "About 60% in sunlight",
  },
  {
    value: "mixed",
    title: "Mixed",
    desc: "About 40% in sunlight",
  },
  {
    value: "evening_only",
    title: "Mostly evenings",
    desc: "About 30% in sunlight",
  },
];

const OUTAGE_OPTIONS: Array<{ value: number; label: string }> = [
  { value: 0, label: "Rare" },
  { value: 2, label: "1–3 hours a day" },
  { value: 4, label: "4 hours or more" },
];

const METER_OPTIONS: Array<{ value: MeterType; label: string }> = [
  { value: "three_tou", label: "Time-of-Use, 5 kW and up" },
  { value: "single_non_tou", label: "Single-phase, under 5 kW" },
  { value: "protected", label: "Protected, 200 units or less" },
  { value: "unknown", label: "Not sure" },
];

export default function ConfirmPage() {
  const { push, transition } = useScribbleRouter();
  const {
    mode,
    quotes,
    updateQuote,
    bill,
    updateBill,
    realityAnswers,
    setRealityAnswers,
  } = useAuditStore();
  const [activeTab, setActiveTab] = useState<string>(() =>
    mode === "cliff_shield" || quotes.length === 0 ? "bill" : quotes[0].id,
  );
  const [showQuestions, setShowQuestions] = useState(false);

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

  const handleConfirmSpecs = () => {
    for (const q of quotes) {
      updateQuote(q.id, (prev) => ({ ...prev, confirmed: true }));
    }
    if (bill) {
      updateBill((prev) => ({ ...prev, confirmed: true }));
    }
    if (mode === "cliff_shield" || quotes.length === 0) {
      push("/report");
      return;
    }
    transition(() => {
      setShowQuestions(true);
      window.scrollTo(0, 0);
    });
  };

  if (quotes.length === 0 && !bill) {
    return (
      <>
        <FlowBar current={2} />
        <div className="wrap max-w-[760px] py-10">
          <PageTitle
            title="Nothing to confirm yet"
            lead="Add a quote or a bill and every figure we read will be listed here for you to check."
          />
          <Button type="button" onClick={() => push("/upload")} className="mt-5">
            Add a document
          </Button>
          <div className="relative mt-8">
            <Crow className="crow-ink crow-left right-8" />
            <Sheet>
              <SheetHeader title="Or open a finished sample" />
              <SampleReports />
            </Sheet>
          </div>
        </div>
      </>
    );
  }

  if (showQuestions) {
    return (
      <>
        <FlowBar current={2}>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => transition(() => setShowQuestions(false))}
          >
            Back
          </Button>
          <Button type="button" size="sm" onClick={() => push("/report")}>
            See the report
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </Button>
        </FlowBar>
        <div className="wrap max-w-[960px] space-y-5 py-7 lg:py-9">
          <PageTitle
            title="Three questions about your home"
            lead="The papers cannot tell us this, and it decides how much of your solar power you use yourself."
          />
          <Sheet className="divide-y divide-line">
            <Choices
              legend="When is most of your power used?"
              value={realityAnswers.occupancy}
              options={OCCUPANCY_OPTIONS}
              onChange={(occupancy) => setRealityAnswers({ occupancy })}
            />
            <Choices
              legend="How much load-shedding do you get?"
              value={realityAnswers.dailyOutageHours}
              options={OUTAGE_OPTIONS.map((o) => ({ value: o.value, title: o.label }))}
              onChange={(dailyOutageHours) => setRealityAnswers({ dailyOutageHours })}
            />
            <div className="grid gap-3 px-4 py-4 sm:px-5 md:grid-cols-[230px_1fr] md:items-center md:gap-6">
              <p className="text-[15px] font-semibold text-ink">Where are you, and which meter?</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  aria-label="City"
                  value={realityAnswers.cityId}
                  onChange={(e) => setRealityAnswers({ cityId: e.target.value })}
                  className={`${CONTROL} border-line-strong bg-surface pl-2`}
                >
                  {cityYields.cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.annualKwhPerKwp.toLocaleString("en-PK")} kWh a year per kW)
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Meter type"
                  value={realityAnswers.meterType}
                  onChange={(e) => setRealityAnswers({ meterType: e.target.value as MeterType })}
                  className={`${CONTROL} border-line-strong bg-surface pl-2`}
                >
                  {METER_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </Sheet>
        </div>
      </>
    );
  }

  const active = activeQuote && !showBill ? activeQuote : bill;
  const previewUrls = active?.previewUrls ?? [];
  const billNames = BILL_FIELDS.map((f) => f.name);
  const flagged =
    active === bill && bill
      ? billNames.filter((name) => bill.fields[name].needsReview).length
      : activeQuote
        ? Object.values(activeQuote.fields).filter((f) => f.needsReview).length
        : 0;
  const tabs = [
    ...quotes.map((q) => ({ value: q.id, label: q.label.replace(/\s*\(.*\)$/, "") })),
    ...(bill ? [{ value: "bill", label: "Electricity bill" }] : []),
  ];

  return (
    <>
      <FlowBar current={2}>
        <Button type="button" variant="ghost" size="sm" onClick={() => push("/upload")}>
          Back
        </Button>
        <Button type="button" size="sm" onClick={handleConfirmSpecs}>
          {mode === "cliff_shield" || quotes.length === 0 ? "Confirm, see the report" : "Confirm figures"}
          <ArrowRight className="h-4 w-4" strokeWidth={2} />
        </Button>
      </FlowBar>

      <div className="wrap space-y-5 py-7 lg:py-9">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <PageTitle
            title="Check what we read"
            lead={
              flagged > 0
                ? `${plural(flagged, "figure")} ${flagged === 1 ? "needs" : "need"} a look: missing, unclear or hard to read. Fix them before the rules run.`
                : "Compare each figure with your paper and fix anything that looks wrong before the rules run."
            }
          />
          {tabs.length > 1 ? (
            <div className="max-w-full overflow-x-auto">
              <Segmented
                label="Document"
                value={showBill ? "bill" : activeTab}
                options={tabs}
                onChange={setActiveTab}
              />
            </div>
          ) : null}
        </div>

        <div
          key={showBill ? "bill" : activeTab}
          className={
            previewUrls.length > 0
              ? "grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
              : "space-y-5"
          }
        >
          {previewUrls.length > 0 && active ? (
            <Preview
              urls={previewUrls}
              label={active.sourceName}
              wasRead={!active.extractionError}
            />
          ) : null}

          <div className="min-w-0 space-y-5">
            {activeQuote && !showBill ? (
              <>
                <ExtractionProblem message={activeQuote.extractionError} />
                <Sheet className="divide-y divide-line">
                  {QUOTE_FIELD_GROUPS.map((group) => (
                    <section key={group.title} className="divide-y divide-line">
                      <h2 className="bg-sunken px-4 py-2 text-[14px] font-semibold text-ink sm:px-5">
                        {group.title}
                      </h2>
                      {group.fields.map((field) => (
                        <FieldRow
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
                </Sheet>
              </>
            ) : null}

            {showBill && bill ? (
              <>
                <ExtractionProblem message={bill.extractionError} />
                <Sheet className="divide-y divide-line">
                  <h2 className="bg-sunken px-4 py-2 text-[14px] font-semibold text-ink sm:px-5">
                    Bill details
                  </h2>
                  {BILL_FIELDS.map((field) => (
                    <FieldRow
                      key={field.name}
                      label={field.label}
                      meta={bill.fields[field.name]}
                      kind={field.kind}
                      placeholder={field.placeholder}
                      options={field.options}
                      onChange={(value) => setBillField(field.name, value)}
                    />
                  ))}
                  <section>
                    <h2 className="bg-sunken px-4 py-2 text-[14px] font-semibold text-ink sm:px-5">
                      Units for the last 12 months
                    </h2>
                    {bill.fields.monthly_units_history.quote ? (
                      <q className="block px-4 pt-3 text-[13px] leading-snug break-words text-ink-3 sm:px-5">
                        {bill.fields.monthly_units_history.quote.slice(0, 180)}
                      </q>
                    ) : null}
                    <div className="grid grid-cols-3 gap-x-3 gap-y-2.5 px-4 py-3.5 sm:grid-cols-4 sm:px-5 md:grid-cols-6">
                      {bill.monthlyUnits.map((entry, idx) => (
                        <label key={`${entry.month}-${idx}`} className="text-[13px] text-ink-2">
                          {entry.month}
                          <input
                            type="text"
                            inputMode="numeric"
                            value={entry.units}
                            onChange={(e) => setMonthlyUnit(idx, e.target.value)}
                            className={`${CONTROL} mt-0.5 border-line-strong bg-surface text-right`}
                          />
                        </label>
                      ))}
                    </div>
                  </section>
                </Sheet>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </>
  );
}
