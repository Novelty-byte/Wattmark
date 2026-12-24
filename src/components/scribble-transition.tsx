"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import Link, { type LinkProps } from "next/link";
import { usePathname, useRouter } from "next/navigation";

interface ScribbleContextValue {
  push: (href: string) => void;
  transition: (action: () => void) => void;
  isTransitioning: boolean;
}

const ScribbleContext = createContext<ScribbleContextValue | null>(null);

// Thick looping diagonal scribble path that fully blankets a 1000x1000 viewBox
// when stroked with strokeWidth=380 and round caps/joins (matching the reel).
const SCRIBBLE_PATH =
  "M -220 120 " +
  "C 180 -120, 920 -110, 1180 140 " +
  "C 1320 280, 10 -40, -180 340 " +
  "C -280 540, 1060 220, 1180 520 " +
  "C 1290 780, -40 460, -180 780 " +
  "C -260 960, 820 680, 1220 960";

const IN_MS = 380;
const HOLD_MS = 70;
const OUT_MS = 420;

export function ScribbleTransitionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const scrollToTop = useRef(false);
  const pathRef = useRef<SVGPathElement | null>(null);
  const [phase, setPhase] = useState<"idle" | "in" | "hold" | "out">("idle");
  const [pathLength, setPathLength] = useState(6400);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const timerIds = useRef<number[]>([]);

  useEffect(() => {
    if (pathRef.current) {
      const len = Math.ceil(pathRef.current.getTotalLength());
      if (len > 0) setPathLength(len);
    }
    return () => {
      for (const id of timerIds.current) window.clearTimeout(id);
      timerIds.current = [];
    };
  }, []);

  // Next leaves small scroll offsets alone on navigation, which hides the title under the sticky bars.
  useEffect(() => {
    if (scrollToTop.current) window.scrollTo(0, 0);
    scrollToTop.current = false;
  }, [pathname]);

  const clearTimers = () => {
    for (const id of timerIds.current) window.clearTimeout(id);
    timerIds.current = [];
  };

  const runScribble = useCallback(
    (action: () => void) => {
      if (typeof window === "undefined") {
        action();
        return;
      }

      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      if (prefersReduced) {
        action();
        return;
      }

      clearTimers();
      setIsTransitioning(true);
      setPhase("in");

      const tSwap = window.setTimeout(() => {
        setPhase("hold");
        action();

        const tOut = window.setTimeout(() => {
          setPhase("out");

          const tDone = window.setTimeout(() => {
            setPhase("idle");
            setIsTransitioning(false);
          }, OUT_MS);
          timerIds.current.push(tDone);
        }, HOLD_MS);
        timerIds.current.push(tOut);
      }, IN_MS);
      timerIds.current.push(tSwap);
    },
    [],
  );

  const push = useCallback(
    (href: string) => {
      runScribble(() => {
        scrollToTop.current = true;
        router.push(href);
      });
    },
    [router, runScribble],
  );

  const dashOffset =
    phase === "in"
      ? 0
      : phase === "hold"
        ? 0
        : phase === "out"
          ? -pathLength
          : pathLength;

  const transitionStyle: React.CSSProperties =
    phase === "in"
      ? {
          transition: `stroke-dashoffset ${IN_MS}ms cubic-bezier(0.65, 0, 0.35, 1)`,
        }
      : phase === "out"
        ? {
            transition: `stroke-dashoffset ${OUT_MS}ms cubic-bezier(0.65, 0, 0.35, 1)`,
          }
        : {
            transition: "none",
          };

  return (
    <ScribbleContext.Provider
      value={{ push, transition: runScribble, isTransitioning }}
    >
      {children}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-50 overflow-hidden ${
          phase === "idle" ? "opacity-0" : "opacity-100"
        }`}
      >
        <svg
          viewBox="0 0 1000 1000"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          <path
            ref={pathRef}
            d={SCRIBBLE_PATH}
            fill="none"
            stroke="#0F52FF"
            strokeWidth={390}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={pathLength}
            strokeDashoffset={dashOffset}
            style={transitionStyle}
          />
        </svg>
      </div>
    </ScribbleContext.Provider>
  );
}

export function useScribbleRouter() {
  const ctx = useContext(ScribbleContext);
  const router = useRouter();
  if (!ctx) {
    return {
      push: (href: string) => router.push(href),
      transition: (action: () => void) => action(),
      isTransitioning: false,
    };
  }
  return ctx;
}

type ScribbleLinkProps = LinkProps &
  Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps> & {
    children: React.ReactNode;
    ref?: React.Ref<HTMLAnchorElement>;
  };

export function ScribbleLink({
  href,
  onClick,
  children,
  ref,
  ...rest
}: ScribbleLinkProps) {
  const { push } = useScribbleRouter();
  const hrefString = typeof href === "string" ? href : href.pathname ?? "/";

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (
      e.defaultPrevented ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      rest.target === "_blank"
    ) {
      return;
    }
    e.preventDefault();
    if (typeof window !== "undefined") {
      const current = `${window.location.pathname}${window.location.search}`;
      if (current === hrefString) {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
    }
    push(hrefString);
  };

  return (
    <Link ref={ref} href={href} onClick={handleClick} {...rest}>
      {children}
    </Link>
  );
}
