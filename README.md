# Wattmark — Solar Quote & 200-Unit Cliff Auditor for Pakistan

**Live:** [wattmark.xyz](https://wattmark.xyz/) · **Stack:** Next.js 16 · React 19 · TypeScript · Tailwind CSS v4 · GSAP · Recharts · Gemini Vision · Vitest

> *"A second opinion on any solar quote. No name, no phone number, no installer calls."*

Wattmark reads the raw WhatsApp solar quote PDF/photo an installer sends you and your real DISCO or K-Electric electricity bill, pairs every extracted figure with its verbatim document snippet for human confirmation, and runs **100% deterministic TypeScript rules (`R1–R9`)** to audit sizing, fair market pricing, CY2026 net-billing payback, battery value, missing safety BOQ add-ons, multi-quote normalization, and the 200-unit Protected cliff.

---

## Why Wattmark Exists

1. **February 2026 Net-Billing shift:** Under **NEPRA (Prosumer) Regulations, 2026** (effective 9 Feb 2026), surplus solar exports are credited at the National Average Energy Purchase Price (**Rs 8.13/kWh for CY2026**) instead of 1-to-1 retail offsetting. Quotes built on old "2-year payback / zero bill" math or missing critical protection hardware (DC/AC SPDs, earthing pits, DC breakers/fuses, structure spec, green-meter fee) can cost households lakhs after paying an advance.
2. **The 200-unit Protected cliff:** Non-ToU domestic meters below 5 kW lose **Protected** status after any single month above 200 units until they record 6 consecutive months at `≤ 200` units. Because Unprotected billing is non-tiered, **200 → 201 units** jumps **+Rs 4,298.10** in base energy charges in a single month *(rule as of 13 Dec 2026; pending policy changes announced for January 2027)*.

---

## Architecture: Code Decides; AI Only Reads & Explains

- **Client-side document prep:** `pdfjs-dist` renders up to 4 PDF pages directly in the browser (using local `/pdf.worker.min.mjs`), and `browser-image-compression` resizes images to ~1,568 px long edge so uploads stay well below serverless body limits.
- **Vision extraction (`POST /api/extract`):** Uses the official `@google/genai` SDK with strict JSON schema output (`responseMimeType: "application/json"`, `responseJsonSchema`), `429` retry with backoff, JSON-in-prompt + Zod fallback, 3.5 MB body cap, in-memory per-IP hourly limit, daily total cap, and zero request-body logging.
- **Mandatory human confirm gate (`/confirm`):** Nothing calculates until the user reviews extracted fields alongside verbatim `quote` snippets (missing, unclear, or low-confidence fields are highlighted amber).
- **Deterministic rule engine (`src/core/`):** Pure TypeScript functions backed by Vitest (49 tests) and versioned datasets in `src/data/` (`tariffs.json`, `city_yields.json`, `market_bands.json`).
- **Guarded explanation (`POST /api/explain`):** Optional rewrite of the plain-language summary. Rejects any output containing a number not present in the deterministic `Findings` object (1 retry) and automatically falls back to deterministic template sentences.
- **Export & sharing:** One-tap **Copy for WhatsApp** Negotiation Card, Mode B Cliff summary copy, and a clean `@media print` 1-page PDF/print checklist.

---

## Interface

Built to read like an electricity bill someone has gone over with a marker: ruled sheets, units × rate = amount, and one yellow stroke per screen on the figure that decides things.

- **Colours come from the logo:** navy for actions and data, bolt yellow for the marker, green and red only for a state. No gradients, glows or decorative shadows. Tokens live in `src/app/globals.css`.
- **One container:** `src/components/ui/sheet.tsx` (`Sheet`, `SheetHeader`, `Statement`, `StatementRow`, `Segmented`). Sections inside a sheet are split by hairlines, not by more boxes.
- **Live bill on the home page:** the slider is the chart's own x-axis, and every line under it comes from the rule engine (`workedBillLines`).
- **Power line:** a wire with house crows runs across the top of the home page. Current runs along it as the units change, and the crows scatter when the bill crosses 200 units. The unit count is a set of meter drums.
- **Sketches:** each rule on `/rules` has a small drawing of what it catches (`src/components/sketch.tsx`). Red is always the part that gets flagged.
- **Motion:** the blue scribble between pages (one marker line sized to the screen, which lifts only once the next page has loaded), the marker stroke, totals that count to a new value, and ink: ticks are drawn, red flags are stamped, charts are plotted. Ink waits until it is scrolled to (`src/lib/watch-seen.ts`). All of it respects `prefers-reduced-motion`, and printing never depends on it.

---

## Deterministic Rules (`R1–R9`)

| Rule | Check | What it verifies |
| --- | --- | --- |
| **R1** | DC/AC Sizing Ratio | `dcKw / inverterKw` against `1.00–1.30` solid band (`<0.90` or `>1.35` red flag) |
| **R2** | Fair `Rs/Watt` Band | Size-banded public price lists ex-battery (`44k–54k/kWh` benchmark, midpoint `49k`) |
| **R3** | System vs. Load Fit | Self-consumption vs. exported share at NAEPP Rs 8.13/kWh (flags on-grid `>45%` export) |
| **R4** | Payback Reality & Battery Value | 12-month re-bill before/after solar + optional `batteryValue()` (quoted line price or benchmark) |
| **R5** | Mandatory Safety & BOQ | Checks 6 items (`dc_spd`, `ac_spd`, `earthing_pits`, `dc_breakers_fuses`, `structure_spec`, `green_meter_fee`) |
| **R6** | Outage & Tech Compatibility | Flags on-grid inverters with `≥2 hrs/day` outage and older P-Type PERC panels |
| **R7** | Multi-Quote Showdown | Normalizes 2–3 quotes by True All-In Cost midpoint, safety score (`x/6`), and 5-year net savings |
| **R8** | 200-Unit Cliff Forensics | Eligibility (`<5 kW`), rolling 6-month look-back, exact cliff jump, 6-month lock cost, daily kWh budget |
| **R9** | Capacity vs. Sanctioned Load | Prosumer Reg 3(2): red flag if inverter > load; amber verify if only panels > load |

---

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Overview, live bill for homes under and above 5 kW, the three real-bill checks, instant sample reports |
| `/upload` | Mode A (1–3 quotes + bill) & Mode B (bill photo or 12-number manual entry) |
| `/confirm` | Document beside its figures, verbatim `quote` snippets, amber review flags & 3 questions about the home |
| `/report` | Quote report (comparison, payback chart, findings, missing items, battery, WhatsApp message) and bill report (200-unit limit, or peak use for Time-of-Use homes) |
| `/rates` | CY2026 NEPRA slabs, charges added on top, real-bill checks, PVGIS yields, market bands & source links |
| `/rules` | What each of `R1–R9` protects you from and what gets flagged, in plain words |
| `/api/extract` | Server-side Gemini Vision extraction endpoint (rate-limited, 3.5 MB cap, no logging) |
| `/api/explain` | Optional number-guarded plain-language summary endpoint with template fallback |

---

## Privacy, AI & Data Disclosures

- **No signup, no accounts, no database:** Zero name, email, or phone fields anywhere in the app. Cases live only in browser memory and are not stored on our server.
- **Google Gemini image processing caveat:** Uploaded images are sent to Google's Gemini API to be read. Google may use submitted content (including images) to improve its products, and human reviewers may read it. The upload screen instructs users to cover or crop personal details first — or use manual entry / synthetic samples.
- **Not engineering advice:** Wattmark is a buyer second-opinion tool, not a certified electrical engineering sign-off, roof inspection, or utility bill guarantee.
- **Data provenance & known limits (as of 13 Dec 2026):**
  - `src/data/tariffs.json`: Read from NEPRA TRF-100 (`S.R.O. 279(I)/2026`), Prosumer Regulations (`S.R.O. 251(I)/2026`), `S.R.O. 1330(I)/2026`, and matched to the paisa on three real K-Electric bills: 98 units (Nov 2026) and 131 units (Oct 2026), both Protected, and 271 units (Dec 2026), Time-of-Use. Together they confirm both Protected tiers, the Time-of-Use peak, off-peak and fixed charges, QTA, FFCA, PHL (Rs 0.43 Protected, Rs 3.23 otherwise), duty, 18% GST, and MUCT up to 300 units. Unprotected slab billing under 5 kW, net-billing bills, and DISCO bill layouts remain unconfirmed on real bills.
  - `src/data/city_yields.json`: Computed from EU PVGIS v5.3 API across 7 Pakistani cities (spot-checked against Global Solar Atlas).
  - `src/data/market_bands.json`: Compiled from public retail price lists (low-to-medium confidence; `green_meter_fee` spans a wide range).
  - **Rule-change risk:** The 200-unit rule is marked *"Rule as of 2026-12-13"*; the government has announced changes intended for January 2027, and NAEPP export rates are set per calendar year.

---

## Local Development

```bash
npm install
cp .env.example .env.local   # fill GEMINI_API_KEY and GEMINI_MODEL_EXTRACT
npm run dev
```

### Environment Variables

| Name | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Yes | Public URL (e.g., `http://localhost:3000` or Vercel domain) |
| `GEMINI_API_KEY` | For live reads | Google AI Studio key (server-only, never `NEXT_PUBLIC_`) |
| `GEMINI_MODEL_EXTRACT` | For live reads | Vision model ID (tested with `gemini-3.5-flash-lite`) |
| `GEMINI_MODEL_EXPLAIN` | Optional | Text model for `/api/explain` (leave empty for templates only) |
| `RATE_LIMIT_PER_IP_PER_HOUR` | Optional | Default `30` |
| `DAILY_EXTRACT_CAP` | Optional | Default `300` |

### Verification Commands

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
npm test            # vitest run (49 tests across 6 files)
npm run build       # next build
```
