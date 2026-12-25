import * as React from "react";
import { cn } from "@/lib/utils";
import { formatAmount } from "@/lib/format";
import type { WorkedBillLine } from "@/core/types";

/** The one container in the app: a ruled sheet. Sections inside it are split by hairlines, never by more boxes. */
export function Sheet({ className, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      className={cn("overflow-hidden rounded-xl border border-line bg-surface", className)}
      {...props}
    />
  );
}

export function SheetHeader({
  title,
  note,
  children,
}: {
  title: string;
  note?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-4 py-3 sm:px-5">
      <div className="min-w-0">
        <h2 className="text-[15px] leading-snug font-semibold text-ink">{title}</h2>
        {note ? <p className="text-[13px] leading-snug text-ink-3">{note}</p> : null}
      </div>
      {children}
    </div>
  );
}

/** An itemised statement: label, working, amount. */
export function Statement({ children, className }: { children: React.ReactNode; className?: string }) {
  return <dl className={cn("divide-y divide-line text-[14px]", className)}>{children}</dl>;
}

export function StatementRow({
  label,
  working,
  value,
  strong = false,
}: {
  label: React.ReactNode;
  working?: React.ReactNode;
  value: React.ReactNode;
  strong?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className={cn("min-w-0", strong ? "font-semibold text-ink" : "text-ink-2")}>
        <span className="mr-2">{label}</span>
        {working ? <span className="inline-block text-[13px] text-ink-3">{working}</span> : null}
      </dt>
      <dd className={cn("shrink-0 text-right text-ink", strong ? "font-semibold" : "font-medium")}>
        {value}
      </dd>
    </div>
  );
}

export function WorkedLines({ lines }: { lines: WorkedBillLine[] }) {
  return lines.map((line) => (
    <StatementRow
      key={line.id}
      label={line.label}
      working={`${line.quantity.toLocaleString("en-PK")}${line.unit === "kW" ? " kW" : ""} × ${line.ratePkr.toFixed(2)}`}
      value={formatAmount(line.amountPkr)}
    />
  ));
}

const TONES = {
  bad: "bg-bad-soft text-bad",
  good: "bg-good-soft text-good",
  warn: "bg-warn-soft text-warn",
  neutral: "bg-ground text-ink-2",
} as const;

export function Tag({
  tone = "neutral",
  children,
}: {
  tone?: keyof typeof TONES;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[12px] leading-5 font-semibold whitespace-nowrap",
        TONES[tone],
      )}
    >
      {children}
    </span>
  );
}

export function Marked({ children }: { children: React.ReactNode }) {
  return <mark className="marked">{children}</mark>;
}

/** Two or three exclusive choices in one control. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex w-fit shrink-0 rounded-lg border border-line-strong bg-surface p-[3px]">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          aria-pressed={value === opt.value}
          onClick={() => onChange(opt.value)}
          className={cn(
            "h-7 rounded-md px-3 text-[13px] font-semibold whitespace-nowrap transition-[background-color,color,scale] duration-150 active:scale-95",
            value === opt.value
              ? "bg-accent text-white"
              : "text-ink-2 hover:text-ink",
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
