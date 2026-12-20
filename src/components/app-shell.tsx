"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  BarChart3,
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
import { ScrollProgressRail } from "@/components/gsap-motion";
import { useAuditStore } from "@/lib/audit-store";
import { Button } from "@/components/ui/button";

gsap.registerPlugin(useGSAP);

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
  {
    label: "Audit Report",
    shortLabel: "Report",
    href: "/report",
    icon: BarChart3,
    match: (p) => p === "/report",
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
    label: "Audit Rules",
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

function getPageTitle(pathname: string): { title: string; subtitle: string } {
  switch (pathname) {
    case "/":
      return {
        title: "Overview",
        subtitle: "CY2026 Pakistan net-billing & tariff workspace",
      };
    case "/upload":
      return {
        title: "Upload documents",
        subtitle: "Quotes converted on-device · images read by Gemini",
      };
    case "/confirm":
      return {
        title: "Confirm specs",
        subtitle: "Verify extracted figures before deterministic rules run",
      };
    case "/report":
      return {
        title: "Audit Report",
        subtitle: "Deterministic R1–R9 findings, payback curve & cliff analysis",
      };
    case "/rates":
      return {
        title: "2026 Rates & Yields",
        subtitle: "NEPRA slabs, NAEPP export credit & PVGIS city yields",
      };
    case "/rules":
      return {
        title: "Audit Rules",
        subtitle: "Deterministic checks R1 through R9",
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
  const [isScrolled, setIsScrolled] = useState(false);

  const desktopNavRef = useRef<HTMLElement | null>(null);
  const navPillRef = useRef<HTMLDivElement | null>(null);
  const navItemRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  const docsCount = quotes.length + (bill ? 1 : 0);
  const pageMeta = getPageTitle(pathname);

  const activeDesktopHref =
    [...WORKSPACE_NAV, ...REFERENCE_NAV].find((item) =>
      item.match(pathname, mode),
    )?.href ?? null;

  const activeMobileIdx = MOBILE_TABS.findIndex((item) =>
    item.match(pathname, mode),
  );

  // Scroll-reactive header elevation
  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // GSAP sliding active indicator inside the desktop sidebar
  useGSAP(
    () => {
      const navEl = desktopNavRef.current;
      const pillEl = navPillRef.current;
      if (!navEl || !pillEl) return;

      const activeEl = activeDesktopHref
        ? navItemRefs.current[activeDesktopHref]
        : null;

      if (!activeEl) {
        gsap.to(pillEl, { autoAlpha: 0, duration: 0.16 });
        return;
      }

      const navRect = navEl.getBoundingClientRect();
      const itemRect = activeEl.getBoundingClientRect();
      const targetY = itemRect.top - navRect.top + navEl.scrollTop;

      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      if (reduced) {
        gsap.set(pillEl, { y: targetY, height: itemRect.height, autoAlpha: 1 });
        return;
      }

      gsap.to(pillEl, {
        y: targetY,
        height: itemRect.height,
        autoAlpha: 1,
        duration: 0.34,
        ease: "power3.out",
        overwrite: true,
      });
    },
    { scope: desktopNavRef, dependencies: [activeDesktopHref] },
  );

  const handleNavClick = (item: NavItem) => {
    setDrawerOpen(false);
    if (item.href.includes("mode=solar_audit")) setMode("solar_audit");
    if (item.href.includes("mode=cliff_shield")) setMode("cliff_shield");
  };

  const renderNavSection = (
    title: string,
    items: NavItem[],
    useSlidingPill = false,
  ) => (
    <div className="relative z-10">
      <p className="px-3 pb-2 text-[12px] font-medium text-[var(--foreground-muted)]">
        {title}
      </p>
      <div className="space-y-0.5">
        {items.map((item) => {
          const active = item.match(pathname, mode);
          const Icon = item.icon;
          return (
            <ScribbleLink
              key={item.href}
              ref={
                useSlidingPill
                  ? (el: HTMLAnchorElement | null) => {
                      navItemRefs.current[item.href] = el;
                    }
                  : undefined
              }
              href={item.href}
              onClick={() => handleNavClick(item)}
              aria-current={active ? "page" : undefined}
              className={`group flex h-9 items-center justify-between rounded-[8px] px-3 text-[13.5px] font-medium transition-colors duration-150 ${
                active
                  ? useSlidingPill
                    ? "text-[var(--accent)]"
                    : "bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "text-[var(--foreground-secondary)] hover:bg-[var(--surface-subtle)]/75 hover:text-[var(--foreground)]"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon
                  className={`h-[16px] w-[16px] shrink-0 transition-transform duration-150 group-hover:translate-x-[1px] ${
                    active ? "text-[var(--accent)]" : "text-[var(--foreground-muted)]"
                  }`}
                  strokeWidth={active ? 1.85 : 1.55}
                />
                <span>{item.label}</span>
              </span>
              {item.badge === "docs" && docsCount > 0 ? (
                <span className="wm-pop font-mono text-[11px] font-medium text-[var(--foreground-secondary)] tabular-nums">
                  {docsCount}
                </span>
              ) : null}
            </ScribbleLink>
          );
        })}
      </div>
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
            className="flex items-center rounded transition-[opacity,transform] duration-150 hover:opacity-85 active:scale-[0.98]"
          >
            <Image
              src="/wattmark-logo.png"
              alt="Wattmark"
              width={142}
              height={32}
              priority
              className="h-[28px] w-auto object-contain"
            />
          </ScribbleLink>
        </div>

        <nav
          ref={desktopNavRef}
          aria-label="Primary navigation"
          className="relative flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-5"
        >
          {/* GSAP sliding active pill background */}
          <div
            ref={navPillRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-3 left-3 z-0 rounded-[8px] bg-[var(--accent-soft)] opacity-0 will-change-transform"
          >
            <span className="absolute top-2 bottom-2 left-0 w-[3px] rounded-r-full bg-[var(--accent)]" />
          </div>

          {renderNavSection("Workspace", WORKSPACE_NAV, true)}
          {renderNavSection("Reference", REFERENCE_NAV, true)}
        </nav>

        <div className="border-t border-[var(--border)] px-4 py-4">
          <div className="flex items-center gap-2 text-[12px] font-medium text-[var(--foreground)]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--status-solid)]" strokeWidth={1.7} />
            <span>No signup, no server storage</span>
          </div>
          <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--foreground-muted)]">
            Images sent to be read go to Google Gemini. Cover personal details first.
          </p>
          {docsCount > 0 ? (
            <button
              type="button"
              onClick={() => {
                resetSession();
                push("/");
              }}
              className="group mt-3 flex h-8 w-full items-center justify-center gap-1.5 rounded-[8px] border border-[var(--border-strong)] text-[12px] font-medium text-[var(--foreground-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--foreground)]"
            >
              <RotateCcw
                className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-rotate-90"
                strokeWidth={1.6}
              />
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
            className="wm-backdrop-in absolute inset-0 bg-[#081b3a]/35 backdrop-blur-[2px]"
          />
          <aside className="wm-drawer-in relative flex h-full w-[272px] max-w-[82vw] flex-col border-r border-[var(--border)] bg-[var(--surface)] shadow-[0_12px_40px_rgba(8,27,58,0.16)]">
            <div className="flex h-14 items-center justify-between border-b border-[var(--border)] px-4">
              <Image
                src="/wattmark-logo.png"
                alt="Wattmark"
                width={122}
                height={27}
                className="h-6 w-auto object-contain"
              />
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-[var(--foreground-secondary)] transition-transform duration-150 hover:bg-[var(--surface-subtle)] active:scale-95"
              >
                <X className="h-5 w-5" strokeWidth={1.6} />
              </button>
            </div>
            <nav className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-5">
              {renderNavSection("Workspace", WORKSPACE_NAV)}
              {renderNavSection("Reference", REFERENCE_NAV)}
            </nav>
            <div className="border-t border-[var(--border)] p-4 text-[12px] leading-relaxed text-[var(--foreground-muted)]">
              No name, no phone number, no installer calls. Nothing stored on our server.
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-[248px] print:pl-0">
        {/* Sticky Topbar with GSAP Scroll Progress Rail + Scroll Elevation */}
        <header
          className={`sticky top-0 z-20 flex h-14 lg:h-16 items-center justify-between gap-4 border-b bg-[var(--surface)]/95 px-4 lg:px-8 backdrop-blur transition-[border-color,box-shadow] duration-200 ${
            isScrolled
              ? "border-[var(--border-strong)] shadow-[0_4px_16px_-10px_rgba(8,27,58,0.18)]"
              : "border-[var(--border)]"
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setDrawerOpen(true)}
              className="rounded-lg p-1.5 text-[var(--foreground-secondary)] transition-transform duration-150 hover:bg-[var(--surface-subtle)] active:scale-95 lg:hidden"
            >
              <Menu className="h-5 w-5" strokeWidth={1.65} />
            </button>

            <ScribbleLink href="/" className="shrink-0 lg:hidden">
              <Image
                src="/wattmark-logo.png"
                alt="Wattmark"
                width={114}
                height={25}
                priority
                className="h-[22px] w-auto object-contain"
              />
            </ScribbleLink>

            <div key={pathname} className="wm-panel-enter hidden min-w-0 lg:block">
              <p className="truncate text-[14px] font-medium text-[var(--foreground)]">
                {pageMeta.title}
              </p>
              <p className="truncate text-[12px] text-[var(--foreground-muted)]">
                {pageMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {docsCount > 0 ? (
              <ScribbleLink
                href="/confirm"
                className="hidden sm:inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--foreground-secondary)] transition-colors hover:text-[var(--accent)]"
              >
                <span className="h-2 w-2 rounded-full bg-[var(--status-solid)] animate-pulse" />
                <span className="tabular-nums">
                  {quotes.length > 0 ? `${quotes.length} quote${quotes.length > 1 ? "s" : ""}` : ""}
                  {quotes.length > 0 && bill ? ", " : ""}
                  {bill ? "bill loaded" : ""}
                </span>
              </ScribbleLink>
            ) : (
              <span className="hidden sm:inline text-[12px] text-[var(--foreground-muted)]">
                Rules verified 13 Dec 2026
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
              Start audit
            </Button>
          </div>

          <ScrollProgressRail />
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 pb-24 lg:px-8 lg:py-8 lg:pb-14">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation with sliding active top rail */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid h-[60px] grid-cols-4 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur lg:hidden"
      >
        {activeMobileIdx >= 0 ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 h-[2px] w-1/4 bg-[var(--accent)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ transform: `translateX(${activeMobileIdx * 100}%)` }}
          />
        ) : null}
        {MOBILE_TABS.map((item) => {
          const active = item.match(pathname, mode);
          const Icon = item.icon;
          return (
            <ScribbleLink
              key={item.href}
              href={item.href}
              onClick={() => handleNavClick(item)}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                active ? "text-[var(--accent)]" : "text-[var(--foreground-muted)]"
              }`}
            >
              <Icon
                className={`h-[18px] w-[18px] transition-transform duration-200 ${
                  active ? "-translate-y-[1px] scale-[1.06]" : ""
                }`}
                strokeWidth={active ? 1.95 : 1.55}
              />
              <span>{item.shortLabel}</span>
            </ScribbleLink>
          );
        })}
      </nav>
    </div>
  );
}
