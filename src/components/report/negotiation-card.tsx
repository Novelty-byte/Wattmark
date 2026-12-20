"use client";

import React, { useState } from "react";
import { Check, Copy, Loader2, MessageSquareText, Printer, RefreshCw } from "lucide-react";
import {
  buildDeterministicExplanation,
  buildNegotiationMessage,
  type QuoteAuditFindings,
} from "@/core";
import { Button } from "@/components/ui/button";

export function NegotiationCard({ findings }: { findings: QuoteAuditFindings }) {
  const [copied, setCopied] = useState(false);
  const [explanation, setExplanation] = useState<string>(() =>
    buildDeterministicExplanation(findings),
  );
  const [source, setSource] = useState<"deterministic" | "gemini">("deterministic");
  const [loadingExplain, setLoadingExplain] = useState(false);

  const whatsappText = buildNegotiationMessage(findings);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(whatsappText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = whatsappText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handlePrint = () => {
    window.print();
  };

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
    <div className="space-y-6">
      {/* Plain-language Summary (deterministic default + optional guarded Gemini rewrite) */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-[15px] font-semibold text-[var(--surface-ink)]">
              Plain-language summary
            </h3>
            <span className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[11px] text-[var(--foreground-secondary)]">
              {source === "gemini" ? "AI-rewritten (number-verified)" : "Deterministic"}
            </span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={loadingExplain}
            onClick={() => void handleAiExplain()}
            className="print:hidden"
          >
            {loadingExplain ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.6} />
            )}
            Polish wording
          </Button>
        </div>
        <p key={source + explanation.slice(0, 12)} className="wm-panel-enter mt-3 max-w-[72ch] text-[14px] leading-relaxed text-[var(--foreground-secondary)]">
          {explanation}
        </p>
      </section>

      {/* WhatsApp Negotiation Card & Printable Checklist */}
      <section className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
              <MessageSquareText className="h-4 w-4" strokeWidth={1.8} />
            </span>
            <div>
              <h3 className="text-[15px] font-semibold text-[var(--surface-ink)]">
                WhatsApp Negotiation Card
              </h3>
              <p className="text-xs text-[var(--foreground-muted)]">
                Send these exact items to your installer before paying any advance
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Button type="button" size="sm" onClick={() => void handleCopy()}>
              {copied ? (
                <>
                  <Check className="wm-pop h-3.5 w-3.5" strokeWidth={2} />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.7} />
                  Copy for WhatsApp
                </>
              )}
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={handlePrint}>
              <Printer className="h-3.5 w-3.5" strokeWidth={1.7} />
              Print / Save PDF
            </Button>
          </div>
        </div>

        <pre className="mt-4 overflow-x-auto whitespace-pre-wrap rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 font-mono text-[12px] leading-relaxed text-[var(--surface-ink)]">
          {whatsappText}
        </pre>
      </section>
    </div>
  );
}
