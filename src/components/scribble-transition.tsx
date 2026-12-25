"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import Link, { type LinkProps } from "next/link";
import { useRouter } from "next/navigation";
import { scribblePath } from "@/lib/scribble-path";

interface ScribbleContextValue {
  push: (href: string) => void;
  transition: (action: () => void) => void;
}

const ScribbleContext = createContext<ScribbleContextValue | null>(null);

const DRAW_MS = 620;
const LIFT_MS = 580;

export function ScribbleTransitionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const nextAction = useRef<(() => void) | null>(null);
  const drawing = useRef(false);
  const widths = useRef([0, 0]);
  const scrollToTop = useRef(false);
  const [covered, setCovered] = useState(false);
  const [isPending, startTransition] = useTransition();

  const transition = useCallback((action: () => void) => {
    const overlay = overlayRef.current;
    const path = pathRef.current;
    if (!overlay || !path || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      startTransition(action);
      return;
    }

    // A second click while the line is still being drawn only changes where it leads.
    nextAction.current = action;
    if (drawing.current) return;
    drawing.current = true;
    for (const running of path.getAnimations()) running.cancel();
    setCovered(false);

    const { d, lineWidth, fullWidth } = scribblePath(window.innerWidth, window.innerHeight);
    widths.current = [lineWidth, fullWidth];
    path.setAttribute("d", d);
    overlay.style.visibility = "visible";
    document.documentElement.dataset.scribble = "";
    // The marker presses down over the second half, which closes the gaps between the strokes.
    path.animate(
      { strokeWidth: [lineWidth, lineWidth * 1.1, fullWidth], offset: [0, 0.5, 1] },
      { duration: DRAW_MS, fill: "forwards" },
    );
    path.animate(
      { strokeDashoffset: [1, 0] },
      { duration: DRAW_MS, easing: "cubic-bezier(0.5, 0.1, 0.5, 0.95)", fill: "forwards" },
    ).onfinish = () => {
      setCovered(true);
      startTransition(() => nextAction.current?.());
    };
  }, []);

  // isPending stays true until the next page is on screen, so the line never lifts off the old one.
  useEffect(() => {
    if (isPending) return;
    // Next leaves small scroll offsets alone on navigation, which hides the title under the sticky bars.
    if (scrollToTop.current) window.scrollTo(0, 0);
    scrollToTop.current = false;

    const overlay = overlayRef.current;
    const path = pathRef.current;
    if (!covered || !overlay || !path) return;
    drawing.current = false;
    // Ink on the new page waits (see globals.css) until enough of the line is gone to watch it.
    window.setTimeout(() => delete document.documentElement.dataset.scribble, LIFT_MS * 0.55);
    const [lineWidth, fullWidth] = widths.current;
    path.animate(
      { strokeWidth: [fullWidth, lineWidth * 1.1, lineWidth], offset: [0, 0.5, 1] },
      { duration: LIFT_MS, fill: "forwards" },
    );
    path.animate(
      { strokeDashoffset: [0, -1] },
      { duration: LIFT_MS, easing: "cubic-bezier(0.5, 0.05, 0.4, 1)", fill: "forwards" },
    ).onfinish = () => {
      overlay.style.visibility = "hidden";
      setCovered(false);
    };
  }, [covered, isPending]);

  const push = useCallback(
    (href: string) => {
      router.prefetch(href);
      transition(() => {
        scrollToTop.current = true;
        router.push(href);
      });
    },
    [router, transition],
  );

  return (
    <ScribbleContext.Provider value={{ push, transition }}>
      {children}
      <div
        ref={overlayRef}
        aria-hidden="true"
        style={{ visibility: "hidden" }}
        className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
      >
        <svg className="h-full w-full">
          <path
            ref={pathRef}
            pathLength={1}
            fill="none"
            stroke="#0F52FF"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="1 1"
            strokeDashoffset={1}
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
