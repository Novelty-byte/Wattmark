import React from "react";

const FACES = Array.from({ length: 10 }, (_, digit) => digit);

/** The number drums of an electricity meter. Each one turns a tenth for every full turn of the next. */
export function MeterDigits({ value, places }: { value: number; places: number }) {
  return (
    <>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="meter" data-places={places}>
        {Array.from({ length: places }, (_, i) => {
          const turns = Math.floor(value / 10 ** (places - 1 - i));
          return (
            <span key={i} className="meter-window" data-blank={(turns === 0 && i < places - 1) || undefined}>
              <span className="meter-drum" style={{ "--turn": `${turns * -36}deg` } as React.CSSProperties}>
                {FACES.map((digit) => (
                  <span key={digit} style={{ "--face": `${digit * 36}deg` } as React.CSSProperties}>
                    {digit}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </>
  );
}
