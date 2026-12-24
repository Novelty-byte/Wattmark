const LEGS = 6;
const ANGLE = (34 * Math.PI) / 180;
/** Small per-leg drift, so the line looks drawn by hand. In units of the leg spacing. */
const DRIFT = [0.06, -0.05, 0.08, -0.07, 0.05, -0.04];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * One marker line that zigzags on a slant from the top-left corner to the bottom-right.
 * At `lineWidth` the page still shows between the strokes, like a real scribble. At
 * `fullWidth` the strokes meet and the whole width × height screen is covered.
 */
export function scribblePath(width: number, height: number) {
  const cos = Math.cos(ANGLE);
  const sin = Math.sin(ANGLE);
  // `along` runs up the slant, `across` runs down the page from stroke to stroke.
  const point = (along: number, across: number) =>
    `${Math.round(along * cos + across * sin)} ${Math.round(across * cos - along * sin)}`;

  const depth = width * sin + height * cos;
  const gap = depth / LEGS;
  const lineWidth = gap * 0.72;
  const fullWidth = gap * 1.9;

  // How far the screen reaches along the slant, for everything one stroke has to cover.
  const lowEnd = (across: number) => {
    const at = clamp(height * cos, across - lineWidth / 2, across + lineWidth / 2);
    return at <= height * cos ? -at * (sin / cos) : (at * cos - height) / sin;
  };
  const highEnd = (across: number) => {
    const at = clamp(width * sin, across - lineWidth / 2, across + lineWidth / 2);
    return at <= width * sin ? at * (cos / sin) : (width - at * sin) / cos;
  };

  const legs = DRIFT.map((drift, i) => {
    const centre = (i + 0.5 + drift) * gap;
    const ends = [lowEnd(centre), highEnd(centre)];
    const [from, to] = i % 2 === 0 ? ends : ends.reverse();
    return { from, to, start: centre - gap * 0.26, end: centre + gap * 0.26, bow: gap * drift };
  });

  // Both tips sit off the screen, so the round ends of the line never show.
  legs[0].from -= fullWidth;
  legs[LEGS - 1].to += (LEGS % 2 === 0 ? -1 : 1) * fullWidth;

  let d = `M ${point(legs[0].from, legs[0].start)}`;
  legs.forEach((leg, i) => {
    const third = (leg.to - leg.from) / 3;
    d += ` C ${point(leg.from + third, leg.start + leg.bow)}, ${point(leg.to - third, leg.end + leg.bow)}, ${point(leg.to, leg.end)}`;
    const next = legs[i + 1];
    if (!next) return;
    const turn = i % 2 === 0 ? Math.max(leg.to, next.from) + gap / 2 : Math.min(leg.to, next.from) - gap / 2;
    d += ` C ${point(turn, leg.end)}, ${point(turn, next.start)}, ${point(next.from, next.start)}`;
  });

  return { d, lineWidth: Math.round(lineWidth), fullWidth: Math.round(fullWidth) };
}
