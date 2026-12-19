"use client";

import React, { useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  ClipboardCheck,
  Database,
  FileSearch,
  Home,
  Menu,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { ScribbleLink, useScribbleRouter } from "@/components/scribble-transition";
import { useAuditStore } from "@/lib/audit-store";
import { Button } from "@/components/ui/button";

interface NavItem {
  label: string;
  shortLabel: string;
  href: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  match: (pathname: string, mode: "solar_audit" | "cliff_shield") => boolean;
  badge?: "docs";
}

const WORKSPACE_NAV: NavItem[] = [
  {
    label: "Overview",
    shortLabel: "Home",
    href: "/",
    icon: Home,
    match: (p) => p === "/",
  },
  {
    label: "Solar Quote Audit",
    shortLabel: "Audit",
    href: "/upload?mode=solar_audit",
    icon: FileSearch,
    match: (p, m) => p === "/upload" && m === "solar_audit",
  },
  {
    label: "200-Unit Cliff",
    shortLabel: "Cliff",
    href: "/upload?mode=cliff_shield",
    icon: ShieldAlert,
    match: (p, m) => p === "/upload" && m === "cliff_shield",
  },
  {
    label: "Confirm Specs",
    shortLabel: "Confirm",
    href: "/confirm",
    icon: ClipboardCheck,
    match: (p) => p === "/confirm",
    badge: "docs",
  },
];

const REFERENCE_NAV: NavItem[] = [
  {
    label: "2026 Rates & Yields",
    shortLabel: "Rates",
    href: "/rates",
    icon: Database,
    match: (p) => p === "/rates",
  },
  {
    label: "Audit Rules (R1–R9)",
    shortLabel: "Rules",
    href: "/rules",
    icon: BookOpen,
    match: (p) => p === "/rules",
  },
];

const MOBILE_TABS: NavItem[] = [
  WORKSPACE_NAV[0],
  WORKSPACE_NAV[1],
  WORKSPACE_NAV[2],
  REFERENCE_NAV[0],
];

function getPageMeta(pathname: string): { title: string; subtitle: string } {
  switch (pathname) {
    case "/":
      return {
        title: "Overview",
        subtitle: "CY2026 Pakistan net-billing & tariff workspace",
      };
    case "/upload":
      return {
        title: "Upload documents",
        subtitle: "Quotes converted on-device · images read via Gemini",
      };
    case "/confirm":
      return {
        title: "Confirm extracted specs",
        subtitle: "Human review gate before deterministic rules run",
      };
    case "/rates":
      return {
        title: "2026 Rates & Yields",
        subtitle: "Sourced NEPRA tariffs, PVGIS yields & public price bands",
      };
    case "/rules":
      return {
        title: "Audit Rules (R1–R9)",
        subtitle: "Exact deterministic checks powering every report",
      };
    default:
      return {
        title: "Wattmark",
        subtitle: "Solar quote & 200-unit cliff auditor",
      };
  }
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { push } = useScribbleRouter();
  const { mode, setMode, quotes, bill, resetSession } = useAuditStore();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const docsCount = quotes.length + (bill ? 1 : 0);
  const pageMeta = getPageMeta(pathname);

  const handleNavClick = (item: NavItem) => {
    setDrawerOpen(false);
    if (item.href.includes("mode=solar_audit")) setMode("solar_audit");
    if (item.href.includes("mode=cliff_shield")) setMode("cliff_shield");
  };

  const renderNavSection = (title: string, items: NavItem[]) => (
    <div className="space-y-1">
      <p className="px-3 pb-1 text-[11px] font-medium text-[var(--foreground-muted)]">
        {title}
      </p>
      {items.map((item) => {
        const active = item.match(pathname, mode);
        const Icon = item.icon;
        return (
          <ScribbleLink
            key={item.href}
            href={item.href}
            onClick={() => handleNavClick(item)}
            className={`flex h-9 items-center justify-between rounded-[8px] px-3 text-[13.5px] font-medium transition-colors ${
              active
                ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                : "text-[var(--foreground-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--foreground)]"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Icon className="h-[16px] w-[16px] shrink-0" strokeWidth={1.7} />
              <span>{item.label}</span>
            </span>
            {item.badge === "docs" && docsCount > 0 ? (
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                  active
                    ? "bg-[var(--accent)] text-white"
                    : "bg-[var(--surface-subtle)] text-[var(--foreground-secondary)]"
                }`}
              >
                {docsCount}
              </span>
            ) : null}
          </ScribbleLink>
        );
      })}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-[248px] lg:flex-col lg:border-r lg:border-[var(--border)] lg:bg-[var(--surface)]">
        <div className="flex h-16 items-center border-b border-[var(--border)] px-5">
          <ScribbleLink
            href="/"
            aria-label="Wattmark home"
            className="flex items-center rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <Image
              src="/wattmark-logo.png"
              alt="Wattmark"
              width={148}
              height={33}
              priority
              className="h-[30px] w-auto object-contain"
            />
          </ScribbleLink>
        </div>

        <nav
          aria-label="Primary navigation"
          className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-5"
        >
          {renderNavSection("Workspace", WORKSPACE_NAV)}
          {renderNavSection("Reference", REFERENCE_NAV)}
        </nav>

        <div className="border-t border-[var(--border)] p-4">
          <div className="rounded-[10px] bg-[var(--surface-subtle)] p-3">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--foreground)]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#157347]" strokeWidth={1.8} />
              No signup · No DB
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--foreground-muted)]">
              Nothing stored on our server. Images sent to read go to Google Gemini; crop PII
              first.
            </p>
          </div>
          {docsCount > 0 ? (
            <button
              type="button"
              onClick={() => {
                resetSession();
                push("/");
              }}
              className="mt-3 flex h-8 w-full items-center justify-center gap-1.5 rounded-[8px] border border-[var(--border)] text-xs font-medium text-[var(--foreground-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--foreground)]"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
              Clear session ({docsCount})
            </button>
          ) : null}
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-slate-950/35 backdrop-blur-[1px]"
          />
          <aside className="relative flex h-full w-[272px] max-w-[82vw] flex-col border-r border-[var(--border)] bg-[var(--surface)] shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-[var(--border)] px-4">
              <Image
                src="/wattmark-logo.png"
                alt="Wattmark"
                width={128}
                height={28}
                className="h-6 w-auto object-contain"
              />
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-[var(--foreground-secondary)] hover:bg-[var(--surface-subtle)]"
              >
                <X className="h-5 w-5" strokeWidth={1.6} />
              </button>
            </div>
            <nav className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-5">
              {renderNavSection("Workspace", WORKSPACE_NAV)}
              {renderNavSection("Reference", REFERENCE_NAV)}
            </nav>
            <div className="border-t border-[var(--border)] p-4 text-[11px] leading-relaxed text-[var(--foreground-muted)]">
              No name, no phone number, no installer calls. Nothing stored on our server.
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-[248px]">
        {/* Sticky Topbar */}
        <header className="sticky top-0 z-20 flex h-14 lg:h-16 items-center justify-between gap-4 border-b border-[var(--border)] bg-[var(--surface)]/95 px-4 lg:px-8 backdrop-blur">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setDrawerOpen(true)}
              className="rounded-lg p-1.5 text-[var(--foreground-secondary)] hover:bg-[var(--surface-subtle)] lg:hidden"
            >
              <Menu className="h-5 w-5" strokeWidth={1.7} />
            </button>

            <ScribbleLink href="/" className="shrink-0 lg:hidden">
              <Image
                src="/wattmark-logo.png"
                alt="Wattmark"
                width={118}
                height={26}
                priority
                className="h-[23px] w-auto object-contain"
              />
            </ScribbleLink>

            <div className="hidden min-w-0 lg:block">
              <h1 className="truncate text-[15px] font-medium text-[var(--foreground)]">
                {pageMeta.title}
              </h1>
              <p className="truncate text-xs text-[var(--foreground-muted)]">
                {pageMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {docsCount > 0 ? (
              <ScribbleLink
                href="/confirm"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border-strong)] bg-[var(--background)] px-2.5 py-1 font-mono text-xs text-[var(--foreground-secondary)] tabular-nums hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                {quotes.length > 0 ? `${quotes.length} quote${quotes.length > 1 ? "s" : ""}` : null}
                {quotes.length > 0 && bill ? " · " : null}
                {bill ? "Bill" : null}
              </ScribbleLink>
            ) : (
              <span className="hidden sm:inline font-mono text-xs text-[var(--foreground-muted)] tabular-nums">
                Data as of 13 Dec 2026
              </span>
            )}

            <Button
              type="button"
              size="sm"
              onClick={() => {
                setMode("solar_audit");
                push("/upload?mode=solar_audit");
              }}
            >
              New audit
            </Button>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 pb-24 lg:px-8 lg:py-8 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid h-[60px] grid-cols-4 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur lg:hidden"
      >
        {MOBILE_TABS.map((item) => {
          const active = item.match(pathname, mode);
          const Icon = item.icon;
          return (
            <ScribbleLink
              key={item.href}
              href={item.href}
              onClick={() => handleNavClick(item)}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                active ? "text-[var(--accent)]" : "text-[var(--foreground-muted)]"
              }`}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2 : 1.6} />
              <span>{item.shortLabel}</span>
            </ScribbleLink>
          );
        })}
      </nav>
    </div>
  );
}
