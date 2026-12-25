"use client";

import React from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { BarChart3, FileSearch, Home, ReceiptText, Table2 } from "lucide-react";
import { ScribbleLink, useScribbleRouter } from "@/components/scribble-transition";
import { SiteFooter } from "@/components/site-footer";
import { useAuditStore, type AppMode } from "@/lib/audit-store";
import { formatDate, plural } from "@/lib/format";
import tariffs from "@/data/tariffs.json";

interface NavItem {
  label: string;
  shortLabel: string;
  href: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  mode?: AppMode;
  match: (pathname: string, mode: AppMode) => boolean;
}

const inFlow = (pathname: string) => pathname === "/upload" || pathname === "/confirm";

const NAV: NavItem[] = [
  {
    label: "Check a quote",
    shortLabel: "Quote",
    href: "/upload?mode=solar_audit",
    icon: FileSearch,
    mode: "solar_audit",
    match: (p, m) => inFlow(p) && m === "solar_audit",
  },
  {
    label: "Check a bill",
    shortLabel: "Bill",
    href: "/upload?mode=cliff_shield",
    icon: ReceiptText,
    mode: "cliff_shield",
    match: (p, m) => inFlow(p) && m === "cliff_shield",
  },
  {
    label: "Report",
    shortLabel: "Report",
    href: "/report",
    icon: BarChart3,
    match: (p) => p === "/report",
  },
  {
    label: "Rates",
    shortLabel: "Rates",
    href: "/rates",
    icon: Table2,
    match: (p) => p === "/rates",
  },
  {
    label: "Rules",
    shortLabel: "Rules",
    href: "/rules",
    icon: Table2,
    match: (p) => p === "/rules",
  },
];

const MOBILE_TABS: NavItem[] = [
  { label: "Home", shortLabel: "Home", href: "/", icon: Home, match: (p) => p === "/" },
  ...NAV.slice(0, 4),
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { push } = useScribbleRouter();
  const { mode, setMode, quotes, bill, resetSession } = useAuditStore();
  const loaded = [
    quotes.length > 0 ? plural(quotes.length, "quote") : null,
    bill ? "1 bill" : null,
  ].filter(Boolean);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="wrap flex h-[52px] items-center gap-8 lg:h-[60px]">
          <ScribbleLink href="/" aria-label="Wattmark home" className="shrink-0 rounded">
            <Image
              src="/wattmark-logo.png"
              alt="Wattmark"
              width={133}
              height={30}
              priority
              className="h-[24px] w-auto lg:h-[28px]"
            />
          </ScribbleLink>

          <nav aria-label="Main" className="hidden h-full flex-1 items-stretch gap-1 lg:flex">
            {NAV.map((item) => {
              const active = item.match(pathname, mode);
              return (
                <ScribbleLink
                  key={item.href}
                  href={item.href}
                  onClick={() => item.mode && setMode(item.mode)}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex items-center rounded px-3 text-[14px] font-semibold transition-colors duration-150 after:absolute after:inset-x-3 after:-bottom-px after:h-[3px] after:origin-left after:transition-[scale] after:duration-200 after:ease-[var(--ease)] ${
                    active
                      ? "text-ink after:bg-accent"
                      : "text-ink-2 after:scale-x-0 after:bg-line-strong hover:text-ink hover:after:scale-x-100"
                  }`}
                >
                  {item.label}
                </ScribbleLink>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1 text-[13px] text-ink-3">
            {loaded.length > 0 ? (
              <>
                <ScribbleLink
                  href="/confirm"
                  className="inline-flex h-9 items-center rounded-lg px-2.5 font-semibold text-accent hover:bg-accent-soft"
                >
                  {loaded.join(", ")} loaded
                </ScribbleLink>
                <button
                  type="button"
                  onClick={() => {
                    resetSession();
                    push("/");
                  }}
                  className="-mr-2.5 h-9 rounded-lg px-2.5 font-semibold text-ink-2 transition-colors duration-150 hover:bg-ground hover:text-ink"
                >
                  Clear
                </button>
              </>
            ) : (
              <span className="hidden sm:inline">Rates checked {formatDate(tariffs.verifiedOn)}</span>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <SiteFooter />

      <nav
        aria-label="Mobile"
        className="fixed inset-x-0 bottom-0 z-30 grid h-[60px] grid-cols-5 border-t border-line bg-surface lg:hidden"
      >
        {MOBILE_TABS.map((item) => {
          const active = item.match(pathname, mode);
          const Icon = item.icon;
          return (
            <ScribbleLink
              key={item.href}
              href={item.href}
              onClick={() => item.mode && setMode(item.mode)}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 text-[12px] font-semibold ${
                active ? "text-accent" : "text-ink-3"
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? "ink-icon" : ""}`} strokeWidth={active ? 2 : 1.6} />
              {item.shortLabel}
            </ScribbleLink>
          );
        })}
      </nav>
    </div>
  );
}
