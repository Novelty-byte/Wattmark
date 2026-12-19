"use client";

import { ArrowRight, FileSearch, FileText, ReceiptText, ShieldAlert } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { useScribbleRouter } from "@/components/scribble-transition";
import { useAuditStore } from "@/lib/audit-store";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  const { push } = useScribbleRouter();
  const { setMode } = useAuditStore();

  const openMode = (nextMode: "solar_audit" | "cliff_shield", sample?: string) => {
    setMode(nextMode);
    const params = new URLSearchParams({ mode: nextMode });
    if (sample) params.set("sample", sample);
    push(`/upload?${params.toString()}`);
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col px-5 py-7">
      <SiteHeader />

      <section className="mt-9">
        <h1 className="text-[28px] leading-[1.14] font-medium tracking-[-0.02em] text-[var(--foreground)]">
          A second opinion on any solar quote
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[var(--foreground-secondary)]">
          Read your WhatsApp solar quote and electricity bill to check missing safety hardware,
          2026 net-billing payback, and the 200-unit protected limit.
        </p>
        <p className="mt-4 text-sm font-medium text-[var(--foreground)]">
          No name, no phone number, no installer calls.
        </p>
      </section>

      <section className="mt-7 grid gap-3">
        <button
          type="button"
          onClick={() => openMode("solar_audit")}
          className="group w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 text-left transition-colors hover:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <FileSearch
                className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[var(--accent)]"
                strokeWidth={1.6}
              />
              <div>
                <h2 className="text-[15px] font-medium text-[var(--foreground)]">
                  Audit a solar quote
                </h2>
                <p className="mt-1 text-sm leading-snug text-[var(--foreground-secondary)]">
                  Upload 1 to 3 quotes and a bill photo to verify sizing, missing BOQ items, and
                  realistic payback.
                </p>
              </div>
            </div>
            <ArrowRight
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--foreground-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]"
              strokeWidth={1.6}
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => openMode("cliff_shield")}
          className="group w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 text-left transition-colors hover:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <ShieldAlert
                className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[var(--foreground-secondary)]"
                strokeWidth={1.6}
              />
              <div>
                <h2 className="text-[15px] font-medium text-[var(--foreground)]">
                  200-unit cliff shield
                </h2>
                <p className="mt-1 text-sm leading-snug text-[var(--foreground-secondary)]">
                  Read a DISCO or K-Electric bill photo to see rolling 6-month status and unit
                  headroom.
                </p>
              </div>
            </div>
            <ArrowRight
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--foreground-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]"
              strokeWidth={1.6}
            />
          </div>
        </button>
      </section>

      <section className="mt-6 border-t border-[var(--border)] pt-5">
        <p className="text-xs text-[var(--foreground-muted)]">No document handy? Try a sample:</p>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => openMode("solar_audit", "case-a-pdf")}
            className="justify-start"
          >
            <FileText className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.6} />
            Try sample quote
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => openMode("cliff_shield", "case-c-png")}
            className="justify-start"
          >
            <ReceiptText className="h-4 w-4 text-[var(--foreground-secondary)]" strokeWidth={1.6} />
            Try sample bill
          </Button>
        </div>
      </section>

      <footer className="mt-auto border-t border-[var(--border)] pt-5 text-xs leading-relaxed text-[var(--foreground-muted)]">
        <p>
          Nothing is stored on our server. Images sent to be read are processed by Google Gemini
          (free tier may review submitted images); cover or crop personal details first, or enter
          numbers manually.
        </p>
      </footer>
    </main>
  );
}
