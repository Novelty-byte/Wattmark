"use client";

import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { Crow } from "@/components/crow";
import { ScribbleLink } from "@/components/scribble-transition";
import { useAuditStore } from "@/lib/audit-store";
import { formatDate } from "@/lib/format";
import tariffs from "@/data/tariffs.json";

const LINK =
  "inline-flex min-h-11 items-center gap-1.5 text-[15px] font-medium text-white underline-offset-4 hover:underline lg:min-h-8";

export function SiteFooter() {
  const { setMode } = useAuditStore();

  return (
    <footer className="on-navy bg-navy pb-[60px] text-white lg:pb-0">
      <div className="wrap grid grid-cols-2 gap-x-6 gap-y-8 pt-10 pb-8 lg:grid-cols-[minmax(0,1fr)_200px_240px] lg:gap-x-12 lg:pt-12 lg:pb-10">
        <div className="col-span-2 lg:col-span-1">
          <Image
            src="/wattmark-logo-reversed.png"
            alt="Wattmark"
            width={144}
            height={32}
            className="h-8 w-auto"
          />
          <p className="mt-4 max-w-[38ch] text-[17px] leading-snug text-pretty">
            A second opinion on solar quotes and electricity bills in Pakistan
          </p>
          <p className="mt-2 text-[14px] text-[#b9c7e2]">
            No name, no phone number, no installer calls.
          </p>
        </div>

        <nav aria-labelledby="footer-check">
          <h2 id="footer-check" className="mb-1 text-[14px] text-[#b9c7e2] lg:mb-2">
            Check
          </h2>
          <ul>
            <li>
              <ScribbleLink
                href="/upload?mode=solar_audit"
                onClick={() => setMode("solar_audit")}
                className={LINK}
              >
                A solar quote
              </ScribbleLink>
            </li>
            <li>
              <ScribbleLink
                href="/upload?mode=cliff_shield"
                onClick={() => setMode("cliff_shield")}
                className={LINK}
              >
                An electricity bill
              </ScribbleLink>
            </li>
            <li>
              <ScribbleLink href="/report" className={LINK}>
                Your report
              </ScribbleLink>
            </li>
          </ul>
        </nav>

        <nav aria-labelledby="footer-basis">
          <h2 id="footer-basis" className="mb-1 text-[14px] text-[#b9c7e2] lg:mb-2">
            What we check against
          </h2>
          <ul>
            <li>
              <ScribbleLink href="/rules" className={LINK}>
                The nine checks
              </ScribbleLink>
            </li>
            <li>
              <ScribbleLink href="/rates" className={LINK}>
                Rates and sources
              </ScribbleLink>
            </li>
            <li>
              <a href={tariffs.sourceUrl} target="_blank" rel="noreferrer" className={LINK}>
                NEPRA&apos;s decision
                <ArrowUpRight className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                <span className="sr-only">(PDF, opens in a new tab)</span>
              </a>
            </li>
          </ul>
        </nav>
      </div>

      {/* Torn off along a dashed line, like the payment slip at the foot of a bill */}
      <div className="relative border-t border-dashed border-[#5b76ab]">
        <Crow className="crow-left right-[12%] lg:right-[8%]" />
        <div className="wrap flex flex-col gap-2 py-5 text-[13px] text-[#b9c7e2] lg:flex-row lg:justify-between lg:gap-12">
          <p className="max-w-[78ch] text-pretty">
            Nothing is stored on our server. Images you upload are read by Google Gemini, so cover
            personal details first. A buyer&apos;s second opinion, not an engineering sign-off.
          </p>
          <p className="shrink-0">Rates checked {formatDate(tariffs.verifiedOn)}</p>
        </div>
      </div>
    </footer>
  );
}
