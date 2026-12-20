"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Top hairline reading-progress bar driven by GSAP ScrollTrigger scrub.
 * Pure compositor transform (scaleX), zero layout thrashing, respects reduced motion.
 */
export function ScrollProgressRail() {
  const barRef = useRef<HTMLDivElement | null>(null);

  useGSAP(() => {
    const el = barRef.current;
    if (!el) return;

    const mm = gsap.matchMedia();
    mm.add(
      {
        reduceMotion: "(prefers-reduced-motion: reduce)",
        fullMotion: "(prefers-reduced-motion: no-preference)",
      },
      (context) => {
        if (context.conditions?.reduceMotion) {
          gsap.set(el, { scaleX: 0, autoAlpha: 0 });
          return;
        }
        gsap.fromTo(
          el,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            transformOrigin: "left center",
            scrollTrigger: {
              trigger: document.documentElement,
              start: "top top",
              end: "bottom bottom",
              scrub: 0.15,
            },
          },
        );
      },
    );

    return () => mm.revert();
  });

  return (
    <div
      ref={barRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-[var(--accent)] will-change-transform"
    />
  );
}

/**
 * Smooth GSAP numeric counter for KPI metrics. Tweens from 0 (or previous value)
 * whenever `value` changes, keeping exact formatting and respecting reduced motion.
 */
export function AnimatedNumber({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  formatLocale = false,
  className,
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  formatLocale?: boolean;
  className?: string;
}) {
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const proxyRef = useRef({ val: 0 });

  const format = (num: number) => {
    const fixed = decimals > 0 ? num.toFixed(decimals) : Math.round(num).toString();
    const body = formatLocale
      ? Number(fixed).toLocaleString("en-PK", {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
      : fixed;
    return `${prefix}${body}${suffix}`;
  };

  useGSAP(
    () => {
      const el = spanRef.current;
      if (!el) return;

      const mm = gsap.matchMedia();
      mm.add(
        {
          reduceMotion: "(prefers-reduced-motion: reduce)",
          fullMotion: "(prefers-reduced-motion: no-preference)",
        },
        (context) => {
          if (context.conditions?.reduceMotion) {
            proxyRef.current.val = value;
            el.textContent = format(value);
            return;
          }

          gsap.to(proxyRef.current, {
            val: value,
            duration: 0.6,
            ease: "power3.out",
            overwrite: true,
            onUpdate: () => {
              if (spanRef.current) {
                spanRef.current.textContent = format(proxyRef.current.val);
              }
            },
          });
        },
      );

      return () => mm.revert();
    },
    { dependencies: [value, decimals, prefix, suffix, formatLocale] },
  );

  return (
    <span ref={spanRef} className={className}>
      {format(value)}
    </span>
  );
}

/**
 * Lightweight pointer-tracking spotlight hook for subtle tactile sheen on cards/instruments.
 * Uses rAF throttling and skips entirely when prefers-reduced-motion is active.
 */
export function usePointerSpotlight<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let rafId: number | null = null;
    let nextX = 0;
    let nextY = 0;

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = el.getBoundingClientRect();
      nextX = e.clientX - rect.left;
      nextY = e.clientY - rect.top;
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        el.style.setProperty("--spot-x", `${nextX}px`);
        el.style.setProperty("--spot-y", `${nextY}px`);
        rafId = null;
      });
    };

    el.addEventListener("pointermove", handleMove, { passive: true });
    return () => {
      el.removeEventListener("pointermove", handleMove);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return ref;
}

/**
 * Orchestrates declarative GSAP page-level animations inside a scoped container:
 * - [data-gsap="hero"]       : crisp above-the-fold entrance timeline
 * - [data-gsap="hero-bar"]   : hero horizontal bar scaleX fill inside hero timeline
 * - [data-gsap="bar"]        : scroll-triggered horizontal meter bar scaleX fill
 * - [data-gsap="reveal"]     : ScrollTrigger.batch staggered rise for lower blocks
 * - [data-gsap="draw-line"]  : ScrollTrigger horizontal rail line draw (scaleX)
 * Always starts gracefully and respects prefers-reduced-motion.
 */
export function GsapPageScope({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const scopeRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          reduceMotion: "(prefers-reduced-motion: reduce)",
          fullMotion: "(prefers-reduced-motion: no-preference)",
        },
        (context) => {
          if (context.conditions?.reduceMotion) return;

          const root = scopeRef.current;
          if (!root) return;

          // 1. Hero entrance timeline (elements start readable, gentle rise + settle)
          const heroItems = root.querySelectorAll<HTMLElement>('[data-gsap="hero"]');
          if (heroItems.length > 0) {
            const tl = gsap.timeline({
              defaults: { duration: 0.52, ease: "power3.out" },
            });
            tl.from(heroItems, {
              y: 14,
              autoAlpha: 0,
              stagger: 0.055,
              clearProps: "transform,opacity,visibility",
            });

            // Horizontal bar scale fills run inside the same hero timeline
            const heroBars = root.querySelectorAll<HTMLElement>('[data-gsap="hero-bar"]');
            if (heroBars.length > 0) {
              tl.from(
                heroBars,
                {
                  scaleX: 0,
                  transformOrigin: "left center",
                  duration: 0.68,
                  stagger: 0.07,
                  ease: "power3.out",
                  clearProps: "transform",
                },
                "-=0.32",
              );
            }
          }

          // 2. Scroll-drawn horizontal connector rails
          const rails = root.querySelectorAll<HTMLElement>('[data-gsap="draw-line"]');
          rails.forEach((rail) => {
            gsap.from(rail, {
              scaleX: 0,
              transformOrigin: "left center",
              duration: 0.8,
              ease: "power3.out",
              clearProps: "transform",
              scrollTrigger: {
                trigger: rail,
                start: "top 88%",
                once: true,
              },
            });
          });

          // 3. Scroll-batched staggered reveals for below-the-fold sections & items
          const revealItems = root.querySelectorAll<HTMLElement>('[data-gsap="reveal"]');
          if (revealItems.length > 0) {
            gsap.set(revealItems, { y: 16, autoAlpha: 0 });
            ScrollTrigger.batch(revealItems, {
              start: "top 92%",
              once: true,
              interval: 0.07,
              onEnter: (batch) => {
                gsap.to(batch, {
                  y: 0,
                  autoAlpha: 1,
                  duration: 0.48,
                  ease: "power3.out",
                  stagger: 0.05,
                  overwrite: true,
                  clearProps: "transform,opacity,visibility",
                });
              },
            });
          }

          // 4. Scroll-triggered horizontal meter bars inside tables/cards
          const scrollBars = root.querySelectorAll<HTMLElement>('[data-gsap="bar"]');
          if (scrollBars.length > 0) {
            ScrollTrigger.batch(scrollBars, {
              start: "top 92%",
              once: true,
              onEnter: (batch) => {
                gsap.fromTo(
                  batch,
                  { scaleX: 0, transformOrigin: "left center" },
                  {
                    scaleX: 1,
                    duration: 0.65,
                    ease: "power3.out",
                    stagger: 0.045,
                    clearProps: "transform",
                  },
                );
              },
            });
          }

          // 5. Scroll-triggered step node pops inside workflow rail
          const stepNodes = root.querySelectorAll<HTMLElement>('[data-gsap="step-node"]');
          if (stepNodes.length > 0) {
            gsap.from(stepNodes, {
              scale: 0.72,
              autoAlpha: 0,
              duration: 0.45,
              stagger: 0.14,
              ease: "back.out(1.7)",
              clearProps: "transform,opacity,visibility",
              scrollTrigger: {
                trigger: stepNodes[0],
                start: "top 88%",
                once: true,
              },
            });
          }

          window.requestAnimationFrame(() => ScrollTrigger.refresh());
        },
      );

      return () => mm.revert();
    },
    { scope: scopeRef },
  );

  return (
    <div ref={scopeRef} className={className}>
      {children}
    </div>
  );
}
