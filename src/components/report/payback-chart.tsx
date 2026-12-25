"use client";

import React from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { PaybackPoint } from "@/core/types";
import { AXIS_TICK, GRID, TOOLTIP_STYLE } from "@/components/report/chart-style";
import { Sheet, SheetHeader } from "@/components/ui/sheet";
import { formatLakh, formatPkr } from "@/lib/format";
import { watchSeen } from "@/lib/watch-seen";

const CLAIMED = "#7d828b";
const REAL = "#00205b";

export function PaybackChart({
  data,
  claimedPaybackYears,
  realisticPaybackYears,
  allInCostMidpointPkr,
}: {
  data: PaybackPoint[];
  claimedPaybackYears: number | null;
  realisticPaybackYears: number | null;
  allInCostMidpointPkr: number;
}) {
  const claimedPerYear = data[1]?.claimedCumulativePkr ?? null;
  const lastYear = data[data.length - 1].year;
  // The claimed line runs off the top on purpose: what matters is where each line crosses the cost.
  const step = allInCostMidpointPkr > 2000000 ? 1000000 : allInCostMidpointPkr > 700000 ? 500000 : 250000;
  const yMax = Math.ceil((allInCostMidpointPkr * 1.35) / step) * step;
  const claimCrossing = claimedPerYear ? allInCostMidpointPkr / claimedPerYear : Infinity;
  const claimOnCostLine =
    claimedPaybackYears !== null && Math.abs(claimCrossing - claimedPaybackYears) < 0.4;

  return (
    <Sheet ref={watchSeen} className="flex flex-col">
      <SheetHeader
        title="When the savings cover the cost"
        note="Total saved after each year, against the all-in cost"
      >
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-2">
          {claimedPerYear !== null ? (
            <li className="flex items-center gap-1.5">
              <span className="h-[3px] w-4 rounded" style={{ background: CLAIMED }} />
              Installer&apos;s claim
            </li>
          ) : null}
          <li className="flex items-center gap-1.5">
            <span className="h-[3px] w-4 rounded" style={{ background: REAL }} />
            2026 net billing
          </li>
          <li className="flex items-center gap-1.5">
            <span className="w-4 border-t-[1.5px] border-dashed border-ink-2" />
            All-in cost, {formatLakh(allInCostMidpointPkr)}
          </li>
        </ul>
      </SheetHeader>

      <div className="chart-drawn h-[300px] w-full py-3 pr-3 pl-1 sm:pr-5 lg:h-auto lg:min-h-[320px] lg:flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 22, right: 14, left: 4, bottom: 0 }}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis
              type="number"
              dataKey="year"
              domain={[0, lastYear]}
              ticks={data.map((d) => d.year)}
              tickFormatter={(v: number) => (v === 0 ? "Now" : v === lastYear ? `${v} yrs` : String(v))}
              tick={AXIS_TICK}
              axisLine={{ stroke: "#b7babd" }}
              tickLine={false}
            />
            <YAxis
              domain={[0, yMax]}
              allowDataOverflow
              ticks={Array.from({ length: yMax / step + 1 }, (_, i) => i * step)}
              tickFormatter={(v: number) => (v === 0 ? "0" : `${Number((v / 100000).toFixed(1))} lakh`)}
              tick={AXIS_TICK}
              axisLine={false}
              tickLine={false}
              width={62}
            />
            <Tooltip
              formatter={(value, name) => [
                formatPkr(Number(value ?? 0)),
                name === "realisticCumulativePkr" ? "2026 net billing" : "Installer's claim",
              ]}
              labelFormatter={(label) => (label === 0 ? "Today" : `After year ${label}`)}
              contentStyle={TOOLTIP_STYLE}
              cursor={{ stroke: "#b7babd" }}
            />
            {claimedPerYear !== null ? (
              <Line
                type="linear"
                dataKey="claimedCumulativePkr"
                stroke={CLAIMED}
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            ) : null}
            <Line
              type="linear"
              dataKey="realisticCumulativePkr"
              stroke={REAL}
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }}
              isAnimationActive={false}
            />
            <ReferenceLine
              y={allInCostMidpointPkr}
              stroke="#454b55"
              strokeWidth={1.5}
              strokeDasharray="6 4"
            />
            {claimedPerYear !== null && claimedPaybackYears !== null ? (
              <ReferenceDot
                x={claimedPaybackYears}
                y={claimedPerYear * claimedPaybackYears}
                r={6}
                fill={CLAIMED}
                stroke="#fff"
                strokeWidth={2}
                label={{
                  value: `Claimed: ${claimedPaybackYears} yrs`,
                  position: claimOnCostLine ? "left" : "right",
                  dy: claimOnCostLine ? -14 : 0,
                  fill: "#454b55",
                  fontSize: 13,
                  offset: 10,
                }}
              />
            ) : null}
            {realisticPaybackYears !== null && realisticPaybackYears <= lastYear ? (
              <ReferenceDot
                x={realisticPaybackYears}
                y={allInCostMidpointPkr}
                r={7}
                fill={REAL}
                stroke="#fff"
                strokeWidth={2}
                label={{
                  value: `${realisticPaybackYears} yrs`,
                  position: "top",
                  fill: "#131a29",
                  fontSize: 15,
                  fontWeight: 650,
                  offset: 10,
                }}
              />
            ) : null}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </Sheet>
  );
}
