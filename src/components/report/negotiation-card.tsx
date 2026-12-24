"use client";

import React, { useState } from "react";
import { Loader2 } from "lucide-react";
import {
  buildDeterministicExplanation,
  buildNegotiationMessage,
  type QuoteAuditFindings,
} from "@/core";
import { CopyButton } from "@/components/copy-button";
import { Button } from "@/components/ui/button";
import { Sheet, SheetHeader } from "@/components/ui/sheet";

/** The message to send, beside the same result in plain words and what it assumes. */
export function NegotiationCard({ findings }: { findings: QuoteAuditFindings }) {
  const [explanation, setExplanation] = useState<string>(() =>
    buildDeterministicExplanation(findings),
  );
  const [source, setSource] = useState<"deterministic" | "gemini">("deterministic");
  const [loadingExplain, setLoadingExplain] = useState(false);

  const whatsappText = buildNegotiationMessage(findings);

  const handleAiExplain = async () => {
    setLoadingExplain(true);
    try {
      const res = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ findings }),
      });
      const data = (await res.json()) as {
        explanation?: string;
        source?: "gemini" | "template_fallback";
      };
      if (data.explanation) {
        setExplanation(data.explanation);
        setSource(data.source === "gemini" ? "gemini" : "deterministic");
      }
    } catch {
      setExplanation(buildDeterministicExplanation(findings));
      setSource("deterministic");
    } finally {
      setLoadingExplain(false);
    }
  };

  return (
    <Sheet className="grid divide-y divide-line lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:divide-x lg:divide-y-0">
      <section className="min-w-0">
        <SheetHeader
          title="Send this before you pay an advance"
          note="Ready to paste into WhatsApp"
        >
          <div className="print:hidden">
            <CopyButton text={whatsappText} label="Copy message" />
          </div>
        </SheetHeader>
        <p className="px-4 py-4 text-[14px] leading-relaxed break-words whitespace-pre-wrap text-ink sm:px-5">
          {whatsappText}
        </p>
      </section>

      <div className="min-w-0 divide-y divide-line">
        <section>
          <SheetHeader
            title="In plain words"
            note={source === "gemini" ? "Reworded by AI, every number checked" : undefined}
          >
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={loadingExplain}
              onClick={() => void handleAiExplain()}
              className="-my-1 -mr-3 print:hidden"
            >
              {loadingExplain ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Reword with AI
            </Button>
          </SheetHeader>
          <p className="px-4 py-4 text-[14px] leading-relaxed text-ink-2 sm:px-5">{explanation}</p>
        </section>
        <section className="px-4 py-4 sm:px-5">
          <h2 className="text-[15px] font-semibold text-ink">What this assumes</h2>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[13px] leading-snug text-ink-2 marker:text-ink-3">
            {findings.assumptionsUsed.map((line) => (
              <li key={line}>{line}</li>
            ))}
            <li>
              This is a buyer&apos;s second opinion, not a certified engineering sign-off or a
              guarantee of what your utility will bill.
            </li>
          </ul>
        </section>
      </div>
    </Sheet>
  );
}
