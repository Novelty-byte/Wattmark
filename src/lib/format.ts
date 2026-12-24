/** Rs 1,060,000 */
export function formatPkr(value: number): string {
  return `Rs ${Math.round(value).toLocaleString("en-PK")}`;
}

/** 7,907.37, the way amounts are printed on a bill */
export function formatAmount(value: number): string {
  return value.toLocaleString("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** 13.5 lakh */
export function formatLakh(value: number): string {
  return `${(value / 100000).toFixed(1)} lakh`;
}

/** 2026-12-13 becomes 13 Dec 2026 */
export function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}
