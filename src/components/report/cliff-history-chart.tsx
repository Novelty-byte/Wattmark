"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MonthlyUnitRecord } from "@/core/types";

interface CliffHistoryChartProps {
  history: MonthlyUnitRecord[];
  thresholdUnits: number;
}

export function CliffHistoryChart({
  history,
  thresholdUnits,
}: CliffHistoryChartProps) {
  if (history.length === 0) return null;

  const maxVal = Math.max(
    thresholdUnits + 25,
    ...history.map((h) => h.units + 20),
  );

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4">
        <div>
          <h3 className="text-[15px] font-semibold text-[var(--surface-ink)]">
            Rolling unit history vs. {thresholdUnits}-unit cap
          </h3>
          <p className="mt-0.5 text-xs text-[var(--foreground-secondary)]">
            Every bar above {thresholdUnits} units resets the 6-month Protected look-back
          </p>
        </div>
        <span className="font-mono text-xs text-[var(--status-red)] tabular-nums">
          Cap: {thresholdUnits} kWh
        </span>
      </div>

      <div className="h-[260px] w-full sm:h-[290px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={history} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(8, 27, 58, 0.08)" vertical={false} />
            <XAxis
              dataKey="month"
              tick={{ fontSize: 11, fill: "#5d6a7e" }}
              axisLine={{ stroke: "rgba(8, 27, 58, 0.12)" }}
              tickLine={false}
            />
            <YAxis
              domain={[0, maxVal]}
              tick={{ fontSize: 11, fill: "#5d6a7e" }}
              axisLine={false}
              tickLine={false}
              width={36}
            />
            <Tooltip
              formatter={(value) => [`${value} kWh`, "Monthly usage"]}
              contentStyle={{
                borderRadius: 10,
                border: "1px solid rgba(8, 27, 58, 0.12)",
                fontSize: 12,
                boxShadow: "0 8px 24px rgba(8, 27, 58, 0.08)",
              }}
            />
            <ReferenceLine
              y={thresholdUnits}
              stroke="#b42318"
              strokeDasharray="5 4"
              strokeWidth={1.5}
            />
            <Bar dataKey="units" radius={[4, 4, 0, 0]}>
              {history.map((entry, index) => {
                const fill =
                  entry.units > thresholdUnits
                    ? "#b42318"
                    : entry.units >= thresholdUnits - 15
                      ? "#d97706"
                      : "#081b3a";
                return <Cell key={`${entry.month}-${index}`} fill={fill} />;
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
