"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import tariffs from "@/data/tariffs.json";
import { ScribbleLink } from "@/components/scribble-transition";
import { usePointerSpotlight } from "@/components/gsap-motion";

gsap.registerPlugin(useGSAP);

const PROTECTED_SLABS = tariffs.domesticSlabsSanctionedLoadUpTo5kw.protected;
const UNPROTECTED_SLABS = tariffs.domesticSlabsSanctionedLoadUpTo5kw.unprotected;
const MAX_UNITS_THRESHOLD = tariffs.domesticProtectedRule.maxMonthlyUnits;
const EXPORT_RATE = tariffs.prosumerNetBilling.nappExportRatePkrPerKwh;
const OFF_PEAK_RATE = tariffs.domesticSanctionedLoad5kwAndAbove.offPeakRatePkrPerKwh;
const PEAK_RATE = tariffs.domesticSanctionedLoad5kwAndAbove.peakRatePkrPerKwh;

function computeEnergyPkr(units: number): {
  status: "protected" | "unprotected";
  energyPkr: number;
  rateLabel: string;
} {
  if (units <= MAX_UNITS_THRESHOLD) {
    const t1 = Math.min(units, 100);
    const t2 = Math.max(0, units - 100);
    const r1 = PROTECTED_SLABS[0].ratePkrPerKwh;
    const r2 = PROTECTED_SLABS[1].ratePkrPerKwh;
    const total = t1 * r1 + t2 * r2;
    return {
      status: "protected",
      energyPkr: Math.round(total * 100) / 100,
      rateLabel: t2 > 0 ? `Tiered Rs ${r1} / ${r2}` : `Tiered Rs ${r1}`,
    };
  }

  const slab =
    UNPROTECTED_SLABS.find((s) => units >= s.minUnits && units <= s.maxUnits) ??
    UNPROTECTED_SLABS[UNPROTECTED_SLABS.length - 1];
  const total = units * slab.ratePkrPerKwh;
  return {
    status: "unprotected",
    energyPkr: Math.round(total * 100) / 100,
    rateLabel: `All ${units} units @ Rs ${slab.ratePkrPerKwh.toFixed(2)}`,
  };
}

const PRESETS = [150, 194, 200, 201, 250];
const MAX_PREVIEW_ENERGY = computeEnergyPkr(260).energyPkr;

export function CliffNetBillingInstrument() {
  const [units, setUnits] = useState(201);
  const [joltKey, setJoltKey] = useState(0);
  const [hoveredRate, setHoveredRate] = useState<"export" | "offpeak" | "peak" | null>(null);
  const rootRef = usePointerSpotlight<HTMLDivElement>();
  const counterRef = useRef<HTMLSpanElement | null>(null);
  const energyBarRef = useRef<HTMLDivElement | null>(null);
  const displayedVal = useRef({ value: computeEnergyPkr(201).energyPkr });
  const prevCliffRef = useRef(true);

  const reading = useMemo(() => computeEnergyPkr(units), [units]);
  const protected200 = useMemo(() => computeEnergyPkr(200).energyPkr, []);
  const deltaVs200 = reading.energyPkr - protected200;
  const barRatio = Math.min(1, Math.max(0.06, reading.energyPkr / MAX_PREVIEW_ENERGY));
  const capTickPct = Math.min(96, Math.round((protected200 / MAX_PREVIEW_ENERGY) * 100));
  const isCliff = reading.status === "unprotected";

  // Trigger subtle haptic-like jolt only when crossing from Protected -> Unprotected
  useEffect(() => {
    if (!prevCliffRef.current && isCliff) {
      const id = window.requestAnimationFrame(() => setJoltKey((k) => k + 1));
      prevCliffRef.current = isCliff;
      return () => window.cancelAnimationFrame(id);
    }
    prevCliffRef.current = isCliff;
  }, [isCliff]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        {
          reduceMotion: "(prefers-reduced-motion: reduce)",
          fullMotion: "(prefers-reduced-motion: no-preference)",
        },
        (context) => {
          const reduce = context.conditions?.reduceMotion;
          const counterEl = counterRef.current;
          const barEl = energyBarRef.current;

          if (counterEl) {
            if (reduce) {
              displayedVal.current.value = reading.energyPkr;
              counterEl.textContent = Math.round(reading.energyPkr).toLocaleString("en-PK");
            } else {
              gsap.to(displayedVal.current, {
                value: reading.energyPkr,
                duration: 0.36,
                ease: "power2.out",
                overwrite: true,
                onUpdate: () => {
                  if (counterRef.current) {
                    counterRef.current.textContent = Math.round(
                      displayedVal.current.value,
                    ).toLocaleString("en-PK");
                  }
                },
              });
            }
          }

          if (barEl) {
            if (reduce) {
              gsap.set(barEl, { scaleX: barRatio, transformOrigin: "left center" });
            } else {
              gsap.to(barEl, {
                scaleX: barRatio,
                duration: 0.42,
                ease: "power3.out",
                transformOrigin: "left center",
                overwrite: true,
              });
            }
          }
        },
      );

      return () => mm.revert();
    },
    { scope: rootRef, dependencies: [reading.energyPkr, barRatio] },
  );

  const exportShare = EXPORT_RATE / PEAK_RATE;
  const offPeakShare = OFF_PEAK_RATE / PEAK_RATE;
  const activePresetIdx = PRESETS.indexOf(units);

  return (
    <div
      ref={rootRef}
      data-gsap="hero"
      className="wm-ledger-grid wm-spotlight flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] transition-shadow duration-200 hover:shadow-[0_12px_32px_-16px_rgba(8,27,58,0.16)]"
    >
      {/* Top: Interactive 200-Unit Cliff Meter */}
      <div className="relative z-10 p-6">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-[14px] font-semibold text-[var(--surface-ink)]">
            Live 200-unit cliff meter
          </h3>
          <span
            key={joltKey}
            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors ${
              isCliff
                ? `${joltKey > 0 ? "wm-cliff-jolt" : ""} bg-[var(--status-red-bg)] text-[var(--status-red)]`
                : "bg-[var(--status-solid-bg)] text-[var(--status-solid)]"
            }`}
          >
            {isCliff ? (
              <AlertTriangle className="h-3 w-3" strokeWidth={1.9} />
            ) : (
              <CheckCircle2 className="h-3 w-3" strokeWidth={1.9} />
            )}
            {isCliff ? "Unprotected" : "Protected"}
          </span>
        </div>

        <div className="mt-5 flex items-baseline justify-between gap-4">
          <div>
            <p className="font-mono text-[32px] leading-none font-semibold tracking-tight text-[var(--surface-ink)] tabular-nums">
              Rs{" "}
              <span ref={counterRef}>
                {Math.round(reading.energyPkr).toLocaleString("en-PK")}
              </span>
            </p>
            <p className="mt-1.5 text-xs text-[var(--foreground-secondary)]">
              Energy charge before fixed, taxes &amp; FCA ·{" "}
              <span className="font-mono tabular-nums">{reading.rateLabel}</span>
            </p>
          </div>
          <div className="text-right">
            <p
              className={`font-mono text-[22px] leading-none font-semibold tabular-nums transition-colors duration-200 ${
                isCliff ? "text-[var(--status-red)]" : "text-[var(--surface-ink)]"
              }`}
            >
              {units}
            </p>
            <p className="mt-1 text-[11px] text-[var(--foreground-muted)]">kWh / month</p>
          </div>
        </div>

        {/* Animated energy charge bar with 200-unit protected threshold tick */}
        <div className="relative mt-4 h-3 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
          <div
            ref={energyBarRef}
            className={`h-full w-full origin-left rounded-full transition-colors duration-200 will-change-transform ${
              isCliff ? "bg-[var(--status-red)]" : "bg-[var(--status-solid)]"
            }`}
            style={{ transform: `scaleX(${barRatio})` }}
          />
          <span
            aria-hidden="true"
            title="200-unit protected energy cap"
            className="pointer-events-none absolute top-0 bottom-0 w-[2px] bg-[var(--surface-ink)]/55"
            style={{ left: `${capTickPct}%` }}
          />
        </div>

        <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--foreground-muted)]">
          <span className="font-mono tabular-nums">Protected cap: 200 units</span>
          <span
            className={`font-mono font-medium tabular-nums transition-colors duration-200 ${
              isCliff ? "text-[var(--status-red)]" : "text-[var(--foreground-secondary)]"
            }`}
          >
            {units === 201
              ? "+Rs 4,298 jump for 1 unit"
              : deltaVs200 > 0
                ? `+Rs ${Math.round(deltaVs200).toLocaleString("en-PK")} vs 200 protected`
                : `Rs ${Math.round(Math.abs(deltaVs200)).toLocaleString("en-PK")} below cap`}
          </span>
        </div>

        {/* Scrubber + quick presets with sliding active thumb */}
        <div className="mt-5">
          <label htmlFor="cliff-unit-slider" className="sr-only">
            Monthly electricity units
          </label>
          <input
            id="cliff-unit-slider"
            type="range"
            min={80}
            max={260}
            step={1}
            value={units}
            onChange={(e) => setUnits(Number(e.target.value))}
            className="wm-range"
          />
          <div className="relative mt-3 inline-grid grid-cols-5 gap-1 rounded-lg bg-[var(--surface-subtle)]/70 p-0.5">
            {activePresetIdx >= 0 ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc((100%-4px)/5)] rounded-md bg-[var(--surface-ink)] shadow-sm transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ transform: `translateX(${activePresetIdx * 100}%)` }}
              />
            ) : null}
            {PRESETS.map((preset) => {
              const active = units === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setUnits(preset)}
                  className={`relative z-10 rounded-md px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums transition-colors duration-150 ${
                    active
                      ? "text-white"
                      : "text-[var(--foreground-secondary)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {preset}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom: CY2026 Net-Billing Value Ratio Strip with hover focus */}
      <div className="relative z-10 border-t border-[var(--border)] bg-[var(--surface)] px-6 py-5">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-[13px] font-semibold text-[var(--surface-ink)]">
            CY2026 net-billing rate gap
          </h4>
          <ScribbleLink
            href="/rates"
            className="text-xs font-medium text-[var(--accent)] hover:underline"
          >
            Source tables
          </ScribbleLink>
        </div>

        <div className="mt-3.5 space-y-2.5" onMouseLeave={() => setHoveredRate(null)}>
          <div
            onMouseEnter={() => setHoveredRate("export")}
            className={`cursor-default rounded-md transition-opacity duration-150 ${
              hoveredRate && hoveredRate !== "export" ? "opacity-45" : "opacity-100"
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--foreground-secondary)]">Solar export (NAEPP)</span>
              <span className="font-mono font-medium text-[var(--status-amber)] tabular-nums">
                Rs {EXPORT_RATE.toFixed(2)}/kWh
              </span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
              <div
                data-gsap="hero-bar"
                className="h-full origin-left rounded-full bg-[var(--bolt-yellow)] transition-transform duration-200"
                style={{ width: `${Math.round(exportShare * 100)}%` }}
              />
            </div>
          </div>

          <div
            onMouseEnter={() => setHoveredRate("offpeak")}
            className={`cursor-default rounded-md transition-opacity duration-150 ${
              hoveredRate && hoveredRate !== "offpeak" ? "opacity-45" : "opacity-100"
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--foreground-secondary)]">ToU off-peak import</span>
              <span className="font-mono font-medium text-[var(--surface-ink)] tabular-nums">
                Rs {OFF_PEAK_RATE.toFixed(2)}/kWh
              </span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
              <div
                data-gsap="hero-bar"
                className="h-full origin-left rounded-full bg-[var(--accent)] transition-transform duration-200"
                style={{ width: `${Math.round(offPeakShare * 100)}%` }}
              />
            </div>
          </div>

          <div
            onMouseEnter={() => setHoveredRate("peak")}
            className={`cursor-default rounded-md transition-opacity duration-150 ${
              hoveredRate && hoveredRate !== "peak" ? "opacity-45" : "opacity-100"
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--foreground-secondary)]">ToU peak import</span>
              <span className="font-mono font-medium text-[var(--surface-ink)] tabular-nums">
                Rs {PEAK_RATE.toFixed(2)}/kWh
              </span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
              <div
                data-gsap="hero-bar"
                className="h-full w-full origin-left rounded-full bg-[var(--surface-ink)] transition-transform duration-200"
              />
            </div>
          </div>
        </div>

        <p className="mt-3 text-[11px] text-[var(--foreground-muted)]">
          Exports earn ~{(EXPORT_RATE / OFF_PEAK_RATE * 100).toFixed(0)}% of the daytime off-peak
          tariff before taxes (NEPRA rule, effective Feb 2026).
        </p>
      </div>
    </div>
  );
}
