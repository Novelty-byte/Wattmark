"use client";

import React, { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { tariffs, workedBillLines, type WorkedBillLine } from "@/core";
import touBill from "@/core/fixtures/k-electric-tou-dec-2026-271-units.json";
import { AnimatedNumber } from "@/components/animated-number";
import { Marked, Segmented, Statement, Tag, WorkedLines } from "@/components/ui/sheet";
import { formatDate, formatPkr } from "@/lib/format";

type HomeType = "small" | "tou";

const CAP = tariffs.domesticProtectedRule.maxMonthlyUnits;
const LOCK_MONTHS = tariffs.domesticProtectedRule.penaltyMonthsOnBreach;
const TOU = tariffs.domesticSanctionedLoad5kwAndAbove;
const SMALL_LOAD_KW = 3;
const TOU_LOAD_KW = touBill.inputs.sanctionedLoadKw;
/** Share of units used at peak hours on the real Time-of-Use bill. */
const PEAK_SHARE = touBill.inputs.peakUnits / touBill.inputs.unitsThisMonth;

const AXIS: Record<HomeType, { max: number; ticks: number[] }> = {
  small: { max: 400, ticks: [0, 100, 200, 300, 400] },
  tou: { max: 1000, ticks: [0, 250, 500, 750, 1000] },
};

function linesFor(home: HomeType, units: number): WorkedBillLine[] {
  return home === "tou"
    ? workedBillLines(units, TOU_LOAD_KW, "tou", Math.round(units * PEAK_SHARE))
    : workedBillLines(units, SMALL_LOAD_KW, units <= CAP ? "protected" : "unprotected");
}

function totalFor(home: HomeType, units: number): number {
  return linesFor(home, units).reduce((sum, line) => sum + line.amountPkr, 0);
}

const JUMP_PKR = totalFor("small", CAP + 1) - totalFor("small", CAP);

/** Chart geometry in percent of the plot box, worked out once from the engine. */
function curve(home: HomeType, from: number, to: number) {
  const { max } = AXIS[home];
  const top = totalFor(home, max) * 1.06;
  const x = (units: number) => (units / max) * 100;
  const y = (units: number) => 100 - (totalFor(home, units) / top) * 100;
  const step = home === "tou" ? 20 : 1;
  const points: string[] = [];
  for (let u = from; u <= to; u += step) points.push(`${x(u).toFixed(2)},${y(u).toFixed(2)}`);
  const line = `M${points.join("L")}`;
  return { line, area: `${line}L${x(to)},100L${x(from)},100Z`, x, y };
}

const PROTECTED = curve("small", 0, CAP);
const UNPROTECTED = curve("small", CAP + 1, AXIS.small.max);
const TOU_CURVE = curve("tou", 0, AXIS.tou.max);

function BillCurve({ home, units }: { home: HomeType; units: number }) {
  const { x, y } = home === "tou" ? TOU_CURVE : PROTECTED;
  const over = home === "small" && units > CAP;
  return (
    <div className="relative h-[148px] border-b-2 border-line-strong sm:h-[168px]" aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        {home === "small" ? (
          <>
            <path d={PROTECTED.area} fill="var(--accent)" opacity="0.1" />
            <path d={UNPROTECTED.area} fill="var(--bad)" opacity="0.09" />
            <path
              d={`M${x(CAP)},${y(CAP)}L${x(CAP + 1)},${y(CAP + 1)}`}
              stroke="var(--bad)"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={PROTECTED.line}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.5"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={UNPROTECTED.line}
              fill="none"
              stroke="var(--bad)"
              strokeWidth="2.5"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </>
        ) : (
          <>
            <path d={TOU_CURVE.area} fill="var(--accent)" opacity="0.1" />
            <path
              d={TOU_CURVE.line}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
            />
          </>
        )}
      </svg>

      {home === "small" ? (
        <p className="absolute top-0 left-0 text-[13px] text-ink-3">Monthly base charge</p>
      ) : null}

      {home === "small" ? (
        <p className="absolute top-[26%] right-[calc(50%+14px)] text-right text-[13px] leading-tight text-ink-2">
          <span className="block text-[17px] font-semibold text-ink">+{formatPkr(JUMP_PKR)}</span>
          for unit {CAP + 1}
        </p>
      ) : (
        <p className="absolute top-[8%] left-0 max-w-[34ch] text-[13px] leading-snug text-ink-2">
          No 200-unit step here. What counts is when you use power: a peak unit costs Rs{" "}
          {(TOU.peakRatePkrPerKwh - TOU.offPeakRatePkrPerKwh).toFixed(2)} more.
        </p>
      )}

      <span
        className="absolute top-0 bottom-0 w-px bg-line-strong"
        style={{ left: `${x(units)}%` }}
      />
      <span
        className={`absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-surface ${
          over ? "bg-bad" : "bg-accent"
        }`}
        style={{ left: `${x(units)}%`, top: `${y(units)}%` }}
      />
    </div>
  );
}

export function LiveBill() {
  const [home, setHome] = useState<HomeType>("small");
  const [unitsByHome, setUnitsByHome] = useState<Record<HomeType, number>>({
    small: CAP,
    tou: touBill.inputs.unitsThisMonth,
  });
  const units = unitsByHome[home];
  const { max, ticks } = AXIS[home];
  const lines = linesFor(home, units);
  const total = totalFor(home, units);
  const over = home === "small" && units > CAP;

  const setUnits = (next: number) =>
    setUnitsByHome((prev) => ({ ...prev, [home]: Math.min(max, Math.max(1, next)) }));

  return (
    <section
      aria-label="Work out a monthly bill"
      className="overflow-hidden rounded-xl border border-line bg-surface text-ink"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5 sm:px-5">
        <h2 className="text-[15px] font-semibold">What one unit does to a bill</h2>
        <Segmented
          label="Sanctioned load"
          value={home}
          onChange={setHome}
          options={[
            { value: "small", label: "Under 5 kW" },
            { value: "tou", label: "5 kW and up" },
          ]}
        />
      </div>

      <div className="px-4 pt-4 pb-3 sm:px-5">
        <BillCurve home={home} units={units} />
        <input
          type="range"
          aria-label="Units used in the month"
          aria-valuetext={`${units} units, ${formatPkr(total)}`}
          min={0}
          max={max}
          value={units}
          onChange={(e) => setUnits(Number(e.target.value))}
          className="axis-slider"
        />
        <div className="relative h-4 text-[12px] leading-4 text-ink-3" aria-hidden="true">
          {ticks.map((tick, i) => (
            <span
              key={tick}
              className={`absolute whitespace-nowrap ${i === 0 ? "" : i === ticks.length - 1 ? "-translate-x-full" : "-translate-x-1/2"}`}
              style={{ left: `${(tick / max) * 100}%` }}
            >
              {tick}
              {i === ticks.length - 1 ? " units" : ""}
            </span>
          ))}
        </div>
      </div>

      <div className="grid border-t border-line sm:grid-cols-[210px_1fr]">
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:flex-col sm:items-start sm:justify-center sm:border-r sm:border-b-0 sm:px-5 sm:py-4">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="One unit less"
              onClick={() => setUnits(units - 1)}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-line-strong text-ink-2 transition-colors duration-150 hover:border-ink-3 hover:bg-sunken hover:text-ink"
            >
              <Minus className="h-4 w-4" strokeWidth={2} />
            </button>
            <p className="display w-[74px] text-center text-[28px]">{units}</p>
            <button
              type="button"
              aria-label="One unit more"
              onClick={() => setUnits(units + 1)}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-line-strong text-ink-2 transition-colors duration-150 hover:border-ink-3 hover:bg-sunken hover:text-ink"
            >
              <Plus className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
          <Tag tone={home === "tou" ? "neutral" : over ? "bad" : "good"}>
            {home === "tou" ? "Time-of-Use" : over ? "Unprotected" : "Protected"}
          </Tag>
        </div>

        <div className="px-4 py-2 sm:px-5">
          <Statement>
            <WorkedLines lines={lines} />
            <div className="flex items-baseline justify-between gap-4 pt-2.5 pb-1.5">
              <dt className="text-[14px] font-semibold">Base charge</dt>
              <dd className="display text-[28px]">
                <Marked key={home === "tou" ? "tou" : String(over)}>
                  <AnimatedNumber value={total} format={formatPkr} />
                </Marked>
              </dd>
            </div>
          </Statement>
        </div>
      </div>

      <p className="border-t border-line bg-sunken px-4 py-2.5 text-[13px] leading-snug text-ink-2 sm:px-5">
        {home === "small"
          ? `${SMALL_LOAD_KW} kW home, before fuel adjustment, duty and GST. Go over ${CAP} once and you need ${LOCK_MONTHS} months at ${CAP} or less to get back. Rule as of ${formatDate(tariffs.asOf)}.`
          : `${TOU_LOAD_KW} kW home with the peak share of a real K-Electric bill, before fuel adjustment, duty and GST.`}
      </p>
    </section>
  );
}
