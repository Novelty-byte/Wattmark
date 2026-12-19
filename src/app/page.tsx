import { FileSearch, ShieldAlert } from "lucide-react";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col px-5 py-8">
      <header className="flex items-center justify-between border-b border-[var(--border)] pb-4">
        <span className="text-base font-semibold tracking-tight text-[var(--foreground)]">
          Wattmark
        </span>
        <span className="font-mono text-xs text-[var(--foreground-muted)] tabular-nums">
          CY2026 rules
        </span>
      </header>

      <section className="mt-10">
        <h1 className="text-[28px] leading-[1.15] font-medium tracking-[-0.02em] text-[var(--foreground)]">
          A second opinion on any solar quote
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[var(--foreground-secondary)]">
          Upload a WhatsApp solar quote and your electricity bill to check missing safety
          hardware, 2026 net-billing payback, and the 200-unit protected limit.
        </p>
        <p className="mt-4 text-sm font-medium text-[var(--foreground)]">
          No name, no phone number, no installer calls.
        </p>
      </section>

      <section className="mt-8 grid gap-3">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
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
                Compare 1 to 3 quotes against Feb 2026 net billing, battery value, and missing BOQ
                items.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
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
                Check your rolling 6-month protected status, remaining unit headroom, and daily kWh
                budget.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="mt-auto border-t border-[var(--border)] pt-5 text-xs leading-relaxed text-[var(--foreground-muted)]">
        <p>
          Nothing is stored on our server. Images sent to be read are processed by Google Gemini;
          cover or crop personal details first, or enter numbers manually.
        </p>
        <p className="mt-2 font-mono tabular-nums">Phase 0 shell · rule engine next</p>
      </footer>
    </main>
  );
}
