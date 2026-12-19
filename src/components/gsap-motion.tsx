"use client";

import React, { useRef } from "react";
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
 * Orchestrates declarative GSAP page-level animations inside a scoped container:
 * - [data-gsap="hero"]       : crisp above-the-fold entrance timeline
 * - [data-gsap="bar"]        : horizontal meter bar scaleX fill (transform-only)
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
              defaults: { duration: 0.55, ease: "power3.out" },
            });
            tl.from(heroItems, {
              y: 16,
              autoAlpha: 0,
              stagger: 0.06,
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
                  duration: 0.72,
                  stagger: 0.08,
                  ease: "power3.out",
                  clearProps: "transform",
                },
                "-=0.35",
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
            gsap.set(revealItems, { y: 18, autoAlpha: 0 });
            ScrollTrigger.batch(revealItems, {
              start: "top 92%",
              once: true,
              interval: 0.08,
              onEnter: (batch) => {
                gsap.to(batch, {
                  y: 0,
                  autoAlpha: 1,
                  duration: 0.5,
                  ease: "power3.out",
                  stagger: 0.055,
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
                    stagger: 0.05,
                    clearProps: "transform",
                  },
                );
              },
            });
          }

          ScrollTrigger.refresh();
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
