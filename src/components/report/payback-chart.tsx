"use client";

import React from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { PaybackPoint } from "@/core/types";

function formatLakh(val: number): string {
  return `${(val / 100000).toFixed(1)}L`;
}

function formatPkr(val: number): string {
  return `Rs ${Math.round(val).toLocaleString("en-PK")}`;
}

interface PaybackChartProps {
  data: PaybackPoint[];
  claimedPaybackYears: number | null;
  realisticPaybackYears: number | null;
  allInCostMidpointPkr: number;
}

export function PaybackChart({
  data,
  claimedPaybackYears,
  realisticPaybackYears,
  allInCostMidpointPkr,
}: PaybackChartProps) {
  if (data.length === 0) return null;
  const hasClaimed = data.some((d) => d.claimedCumulativePkr !== null);

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4">
        <div>
          <h3 className="text-[15px] font-semibold text-[var(--surface-ink)]">
            Claimed vs. 2026 Net-Billing payback
          </h3>
          <p className="mt-0.5 text-xs text-[var(--foreground-secondary)]">
            Cumulative savings vs. True All-In Cost midpoint ({formatPkr(allInCostMidpointPkr)})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 font-mono text-xs tabular-nums">
          {claimedPaybackYears !== null ? (
            <span className="text-[var(--foreground-muted)]">
              Claimed: {claimedPaybackYears} yrs
            </span>
          ) : null}
          {realisticPaybackYears !== null ? (
            <span className="font-semibold text-[var(--accent)]">
              Realistic: {realisticPaybackYears} yrs
            </span>
          ) : null}
        </div>
      </div>

      <div className="h-[290px] w-full sm:h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(8, 27, 58, 0.08)" />
            <XAxis
              dataKey="year"
              tickFormatter={(v) => `Yr ${v}`}
              tick={{ fontSize: 11, fill: "#5d6a7e" }}
              axisLine={{ stroke: "rgba(8, 27, 58, 0.12)" }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={formatLakh}
              tick={{ fontSize: 11, fill: "#5d6a7e" }}
              axisLine={false}
              tickLine={false}
              width={44}
            />
            <Tooltip
              formatter={(value, name) => [
                formatPkr(Number(value ?? 0)),
                name === "realisticCumulativePkr"
                  ? "Realistic 2026 savings"
                  : "Installer claimed savings",
              ]}
              labelFormatter={(label) => `Year ${label}`}
              contentStyle={{
                borderRadius: 10,
                border: "1px solid rgba(8, 27, 58, 0.12)",
                fontSize: 12,
                boxShadow: "0 8px 24px rgba(8, 27, 58, 0.08)",
              }}
            />
            <Legend
              formatter={(val) =>
                val === "realisticCumulativePkr"
                  ? "Realistic 2026 Net-Billing"
                  : "Installer claimed"
              }
              wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
            />
            <ReferenceLine
              y={allInCostMidpointPkr}
              stroke="#b42318"
              strokeDasharray="5 4"
              label={{
                value: `Cost ${formatLakh(allInCostMidpointPkr)}`,
                position: "insideTopRight",
                fill: "#b42318",
                fontSize: 11,
              }}
            />
            {hasClaimed ? (
              <Line
                type="monotone"
                dataKey="claimedCumulativePkr"
                stroke="#64748b"
                strokeWidth={2}
                strokeDasharray="5 4"
                dot={false}
              />
            ) : null}
            <Line
              type="monotone"
              dataKey="realisticCumulativePkr"
              stroke="#0f52ff"
              strokeWidth={2.5}
              dot={{ r: 3, fill: "#0f52ff" }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
