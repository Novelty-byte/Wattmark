"use client";

import { ArrowRight } from "lucide-react";
import { useScribbleRouter } from "@/components/scribble-transition";
import { useAuditStore } from "@/lib/audit-store";

export function SampleReports() {
  const { push, transition } = useScribbleRouter();
  const { loadInstantQuotesComparison, loadInstantCaseCBill, loadInstantTouBill } = useAuditStore();

  const samples = [
    {
      title: "Two solar quotes, side by side",
      detail: "10 kW on-grid at Rs 10.6 lakh, 6 kW hybrid at Rs 11.5 lakh. Made-up samples.",
      load: loadInstantQuotesComparison,
    },
    {
      title: "A bill 6 units under the limit",
      detail: "Protected home, 194 units, 3 kW. Made-up sample.",
      load: loadInstantCaseCBill,
    },
    {
      title: "A Time-of-Use bill, 271 units",
      detail: "Real K-Electric bill from Dec 2026, figures only.",
      load: loadInstantTouBill,
    },
  ];

  const open = (load: () => void) => {
    if (window.location.pathname === "/report") {
      transition(load);
      return;
    }
    load();
    push("/report");
  };

  return (
    <ul className="divide-y divide-line">
      {samples.map((sample) => (
        <li key={sample.title}>
          <button
            type="button"
            onClick={() => open(sample.load)}
            className="group flex w-full items-center justify-between gap-4 px-4 py-2.5 text-left transition-colors duration-150 hover:bg-accent-soft sm:px-5"
          >
            <span>
              <span className="block text-[14px] font-semibold text-ink">
                <span className="pen-line">{sample.title}</span>
              </span>
              <span className="block text-[13px] leading-snug text-ink-3">{sample.detail}</span>
            </span>
            <ArrowRight
              className="h-4 w-4 shrink-0 text-accent transition-transform duration-150 group-hover:translate-x-1"
              strokeWidth={2}
            />
          </button>
        </li>
      ))}
    </ul>
  );
}
