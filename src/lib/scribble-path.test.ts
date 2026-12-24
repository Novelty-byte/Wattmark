import { describe, expect, it } from "vitest";
import { scribblePath } from "./scribble-path";

/** Points along the centre of the line, from the cubic curves in the path. */
function trace(d: string) {
  const n = d.match(/-?\d+/g)!.map(Number);
  const points: [number, number][] = [];
  for (let i = 0; i + 7 < n.length; i += 6) {
    const [x0, y0, x1, y1, x2, y2, x3, y3] = n.slice(i, i + 8);
    for (let step = 0; step <= 60; step++) {
      const t = step / 60;
      const s = 1 - t;
      const mix = (a: number, b: number, c: number, e: number) =>
        s * s * s * a + 3 * s * s * t * b + 3 * s * t * t * c + t * t * t * e;
      points.push([mix(x0, x1, x2, x3), mix(y0, y1, y2, y3)]);
    }
  }
  return points;
}

describe("page scribble", () => {
  // The page swaps behind the line, so any gap would show the swap.
  it.each([
    [320, 568],
    [390, 844],
    [768, 1024],
    [844, 390],
    [1024, 768],
    [1440, 900],
    [2560, 1080],
  ])("covers a %i × %i screen completely", (width, height) => {
    const { d, fullWidth } = scribblePath(width, height);
    const line = trace(d);
    const gaps: string[] = [];
    for (let ix = 0; ix <= 24; ix++) {
      for (let iy = 0; iy <= 24; iy++) {
        const x = (width * ix) / 24;
        const y = (height * iy) / 24;
        const nearest = Math.min(...line.map(([px, py]) => Math.hypot(px - x, py - y)));
        if (nearest > fullWidth / 2 - 2) gaps.push(`${Math.round(x)},${Math.round(y)}`);
      }
    }
    expect(gaps).toEqual([]);
  });

  it("starts and ends off the screen, so the tips never show", () => {
    const { d, fullWidth } = scribblePath(1440, 900);
    const line = trace(d);
    const outside = ([x, y]: [number, number]) =>
      Math.hypot(Math.max(-x, 0, x - 1440), Math.max(-y, 0, y - 900));
    expect(outside(line[0])).toBeGreaterThan(fullWidth / 2);
    expect(outside(line[line.length - 1])).toBeGreaterThan(fullWidth / 2);
  });
});
