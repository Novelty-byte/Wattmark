"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MonthlyUnitRecord } from "@/core/types";
import { AXIS_TICK, GRID, TOOLTIP_STYLE } from "@/components/report/chart-style";
import { Sheet, SheetHeader } from "@/components/ui/sheet";
import { watchSeen } from "@/lib/watch-seen";

/** Monthly units. Pass a cap for homes the 200-unit rule applies to; Time-of-Use homes have none. */
export function UnitsChart({
  history,
  capUnits,
}: {
  history: MonthlyUnitRecord[];
  capUnits: number | null;
}) {
  const highest = Math.max(...history.map((h) => h.units));
  const last = history.length - 1;
  const top = Math.max(capUnits ?? 0, highest);
  const step = top > 600 ? 250 : top > 250 ? 100 : 50;
  const yMax = Math.ceil((top * 1.02) / step) * step;
  const overCap = capUnits !== null && highest > capUnits;
  const labelled = history.findIndex((h) => h.units === highest);

  return (
    <Sheet ref={watchSeen} className="flex flex-col">
      <SheetHeader
        title={`Units used, last ${history.length} months`}
        note={
          capUnits === null
            ? "Time-of-Use homes have no monthly unit limit"
            : `Each of the last six months has to stay at ${capUnits} or less`
        }
      >
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-2">
          <li className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-[3px] bg-accent" />
            Latest
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-[3px] bg-[#b9bcc2]" />
            Earlier
          </li>
          {capUnits !== null ? (
            <li className="flex items-center gap-1.5">
              <span className="w-4 border-t-[1.5px] border-dashed border-ink-2" />
              {capUnits}-unit limit
            </li>
          ) : null}
          {overCap ? (
            <li className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-[3px] bg-bad" />
              Over {capUnits}
            </li>
          ) : null}
        </ul>
      </SheetHeader>

      <div className="chart-drawn h-[280px] w-full py-3 pr-3 pl-1 sm:pr-5 lg:h-auto lg:min-h-[300px] lg:flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={history} margin={{ top: 18, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis
              dataKey="month"
              tick={{ ...AXIS_TICK, fontSize: 11 }}
              tickFormatter={(m: string) => m.split(" ")[0]}
              axisLine={{ stroke: "#b7babd" }}
              tickLine={false}
              interval={0}
            />
            <YAxis
              domain={[0, yMax]}
              ticks={Array.from({ length: yMax / step + 1 }, (_, i) => i * step)}
              tick={AXIS_TICK}
              axisLine={false}
              tickLine={false}
              width={36}
            />
            <Tooltip
              formatter={(value) => [`${value} units`, "Used"]}
              contentStyle={TOOLTIP_STYLE}
              cursor={{ fill: "rgba(0, 32, 91, 0.06)" }}
            />
            <Bar dataKey="units" radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false}>
              {history.map((entry, index) => (
                <Cell
                  key={`${entry.month}-${index}`}
                  fill={
                    capUnits !== null && entry.units > capUnits
                      ? "#b3261e"
                      : index === last
                        ? "#00205b"
                        : "#b9bcc2"
                  }
                />
              ))}
              <LabelList
                position="top"
                stroke="#ffffff"
                strokeWidth={4}
                style={{ paintOrder: "stroke" }}
                fill="#131a29"
                fontSize={13}
                fontWeight={600}
                valueAccessor={(_, index) =>
                  index === labelled || index === last ? history[index].units : ""
                }
              />
            </Bar>
            {capUnits !== null ? (
              <ReferenceLine
                y={capUnits}
                stroke="#454b55"
                strokeWidth={1.5}
                strokeDasharray="6 4"
              />
            ) : null}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Sheet>
  );
}
