import React from "react";
import { cn } from "@/lib/utils";

const at = (ms: number, vars?: Record<string, string>) =>
  ({ "--d": `${ms}ms`, ...vars }) as React.CSSProperties;

/** One pen line. */
function Ink({ d, delay = 0, ...props }: { d: string; delay?: number } & React.SVGProps<SVGPathElement>) {
  return <path className="ink" pathLength={1} d={d} style={at(delay)} {...props} />;
}

const BAD = "var(--bad)";
const SOFT = "var(--accent-soft)";
const YELLOW = "var(--marker)";
const DASH = "3 3.5";

/** What each check catches, drawn. Red is always the part that gets flagged. */
const RULE_SKETCHES: Record<string, React.ReactNode> = {
  // Four panels where six were sold
  R1: (
    <>
      {[4, 18, 32].map((x, col) =>
        [9, 23].map((y, row) => {
          const missing = col === 2;
          return (
            <rect
              key={`${x}-${y}`}
              className="pop"
              style={at(col * 110 + row * 60)}
              x={x}
              y={y}
              width="12"
              height="12"
              rx="1"
              fill={missing ? "none" : SOFT}
              stroke={missing ? BAD : undefined}
              strokeDasharray={missing ? "2.5 2.5" : undefined}
            />
          );
        }),
      )}
      <Ink d="M46 22 H57" delay={380} />
      <rect x="58" y="9" width="18" height="26" rx="2" />
      <path className="pop" style={at(520)} d="M68.5 14 L63 23 H67 L65.5 30 L71 21 H67 Z" fill={YELLOW} stroke="none" />
    </>
  ),
  // A price that slides out of the normal band
  R2: (
    <>
      <rect x="22" y="31" width="30" height="10" rx="1" fill={SOFT} stroke="none" />
      <Ink d="M4 41 H76" />
      <Ink d="M22 31 V41 M52 31 V41" delay={150} />
      <g className="shift" style={at(420, { "--from": "-28px, 0px" })}>
        <path d="M56 6 H74 V19 L65 27 L56 19 Z" fill={BAD} stroke={BAD} />
        <text x="65" y="17.5" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff" stroke="none">
          Rs
        </text>
      </g>
    </>
  ),
  // A little power stays home, most of it leaves for the grid
  R3: (
    <>
      <rect className="rise" style={at(250)} x="10" y="34" width="20" height="9" fill={YELLOW} stroke="none" />
      <Ink d="M5 26 L20 12 L35 26 M10 22 V43 H30 V22" />
      <Ink d="M36 34 H54 M48 28 L54 34 L48 40" delay={420} stroke={BAD} />
      <Ink d="M60 44 L67 8 L74 44 M58 17 H76 M62.6 30 H71.4" delay={200} />
    </>
  ),
  // The claimed line crosses the cost early, the real one much later
  R4: (
    <>
      <path d="M6 18 H76" strokeDasharray={DASH} strokeWidth="1.5" opacity="0.6" />
      <Ink d="M6 5 V44 H76" />
      <Ink d="M6 44 L30 6" delay={250} stroke="#9a9ea6" />
      <Ink d="M6 44 L74 12" delay={420} />
      <circle className="pop" style={at(800)} cx="61" cy="18" r="4.5" fill={YELLOW} />
    </>
  ),
  // A parts list with one line missing
  R5: (
    <>
      <path d="M20 4 H60 V47 L55 44 L50 47 L45 44 L40 47 L35 44 L30 47 L25 44 L20 47 Z" fill="#fff" />
      <Ink d="M27 13 L29.5 15.5 L34 10.5" delay={200} stroke="var(--good)" />
      <path d="M39 13 H53" />
      <Ink d="M27.5 21.5 L33 27 M33 21.5 L27.5 27" delay={600} stroke={BAD} />
      <path d="M39 24.5 H53" stroke={BAD} strokeDasharray="2.5 3" />
      <Ink d="M27 35.5 L29.5 38 L34 33" delay={400} stroke="var(--good)" />
      <path d="M39 36 H53" />
    </>
  ),
  // The grid switch opens and the light goes with it
  R6: (
    <>
      <path
        d="M58 5 A13 13 0 0 1 65.5 28.6 C64 30 63.5 31.5 63.5 34 H52.5 C52.5 31.5 52 30 50.5 28.6 A13 13 0 0 1 58 5 Z"
        fill="#fff"
      />
      <path
        className="go-out"
        style={at(500)}
        d="M58 5 A13 13 0 0 1 65.5 28.6 C64 30 63.5 31.5 63.5 34 H52.5 C52.5 31.5 52 30 50.5 28.6 A13 13 0 0 1 58 5 Z"
        fill={YELLOW}
      />
      <path d="M53.5 38.5 H62.5 M58 38.5 V44 H34 M4 44 H18" />
      <path className="swing" style={at(420)} d="M18 44 L31 34" stroke={BAD} />
      <circle cx="18" cy="44" r="1.6" fill="currentColor" />
      <circle cx="34" cy="44" r="1.6" fill="currentColor" />
    </>
  ),
  // The cheaper quote, once the left-out parts are added back
  R7: (
    <>
      <Ink d="M6 45 H74" />
      <rect className="rise" style={at(150)} x="16" y="17" width="16" height="28" fill={SOFT} />
      <rect className="rise" style={at(260)} x="48" y="25" width="16" height="20" fill={SOFT} />
      <g className="shift" style={at(520, { "--from": "0px, -14px" })}>
        <rect x="48" y="8" width="16" height="17" fill="var(--bad-soft)" stroke={BAD} strokeDasharray="3 2.5" />
      </g>
    </>
  ),
  // One unit past the limit
  R8: (
    <>
      <path d="M40 6 V46" strokeDasharray={DASH} strokeWidth="1.5" opacity="0.6" />
      <Ink d="M4 44 L40 37" />
      <Ink d="M40 37 V18 L76 8" delay={420} stroke={BAD} />
      <circle className="shift" style={at(100, { "--from": "-34px, 6.6px" })} cx="40" cy="37" r="4.5" fill={YELLOW} />
    </>
  ),
  // A system that does not fit inside the sanctioned load
  R9: (
    <>
      <rect className="rise" style={at(300)} x="12" y="6" width="56" height="39" fill="var(--bad-soft)" stroke={BAD} />
      <rect x="12" y="19" width="38" height="26" fill="#fff" strokeDasharray={DASH} />
      <path className="pop" style={at(150)} d="M32.5 23 L25 33.5 H30.5 L28.5 42 L36.5 31 H31 Z" fill={YELLOW} stroke="none" />
    </>
  ),
};

const STEP_SKETCHES = [
  // Reads: the marker passes over one line of the paper
  <>
    <path d="M9 2 H37 V31 H9 Z" fill="#fff" />
    <path className="sweep" style={at(200)} d="M13 16.5 H33" stroke={YELLOW} strokeWidth="6" strokeLinecap="butt" />
    <path d="M14 9 H28 M14 16.5 H32 M14 24 H25" />
  </>,
  // Confirms: the same line gets ticked
  <>
    <path d="M9 2 H37 V31 H9 Z" fill="#fff" />
    <path d="M14 9 H28 M14 24 H25" />
    <path d="M14 16.5 H22" />
    <Ink d="M26 17 L31 22.5 L43 8" delay={350} stroke="var(--good)" strokeWidth="3" />
  </>,
  // Adds up: lines, a rule, a total
  <>
    <path d="M6 5 H24 M34 5 H44 M6 13 H20 M36 13 H44" />
    <Ink d="M6 20 H44" delay={500} />
    <path className="sweep" style={at(750)} d="M27 27.5 H45" stroke={YELLOW} strokeWidth="7" strokeLinecap="butt" />
    <path d="M6 27.5 H16 M30 27.5 H43" strokeWidth="2.5" />
  </>,
];

const PEN = {
  "aria-hidden": true,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export function RuleSketch({ id, className }: { id: string; className?: string }) {
  return (
    <svg {...PEN} viewBox="0 0 80 52" className={cn("h-[52px] w-20 overflow-visible text-accent", className)}>
      {RULE_SKETCHES[id]}
    </svg>
  );
}

export function StepSketch({ step, className }: { step: number; className?: string }) {
  return (
    <svg {...PEN} viewBox="0 0 48 33" className={className}>
      {STEP_SKETCHES[step]}
    </svg>
  );
}
