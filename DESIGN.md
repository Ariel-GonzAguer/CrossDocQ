---
name: CrossDocQ
description: Global consistency audit for document sets, powered by SubQ Savant.
colors:
  board: "#070b10"
  panel: "#0c131b"
  panel-2: "#101923"
  ink: "#e8e5dc"
  muted: "#9aa3ad"
  faint: "#7f8a96"
  rule: "#1c2631"
  signal: "#ffb000"
  alert: "#ff5d4d"
  caution: "#f2b544"
  clear: "#86d9a8"
  cold: "#8fb6d9"
typography:
  brand:
    fontFamily: "ui-monospace, SFMono-Regular, DejaVu Sans Mono, Menlo, Consolas, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    letterSpacing: "0.22em"
  headline:
    fontFamily: "ui-sans-serif, system-ui, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 400
    lineHeight: 1.35
  label:
    fontFamily: "ui-monospace, SFMono-Regular, DejaVu Sans Mono, Menlo, Consolas, monospace"
    fontSize: "0.625rem"
    fontWeight: 400
    letterSpacing: "0.18em"
  body:
    fontFamily: "ui-sans-serif, system-ui, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.6
  data:
    fontFamily: "ui-monospace, SFMono-Regular, DejaVu Sans Mono, Menlo, Consolas, monospace"
    fontSize: "0.6875rem"
    fontWeight: 400
    fontFeature: "tnum"
rounded:
  none: "0px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
components:
  drop-gate:
    backgroundColor: "{colors.board}"
    textColor: "{colors.ink}"
    padding: "24px 4px"
  button-primary:
    backgroundColor: "{colors.signal}"
    textColor: "{colors.board}"
    padding: "10px 20px"
  button-primary-hover:
    backgroundColor: "{colors.ink}"
  button-secondary:
    backgroundColor: "{colors.board}"
    textColor: "{colors.muted}"
    padding: "10px 16px"
  board-row:
    backgroundColor: "{colors.board}"
    textColor: "{colors.ink}"
    padding: "10px 4px"
  citation-pass:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.muted}"
    padding: "8px 12px"
---

## Overview

CrossDocQ is a departure board for documents: a corpus checks in on the left as a
manifest, and its findings arrive on a board where every row is a flight and
every citation is a segment of a boarding pass.

North Star (working assumption, inferred from the brief): **The Departure
Board** — an airport-style information display in a dark hall. The board is the
product; there is no marketing hero. Density, tabular figures, hairline rules
and one amber signal carry the identity. The surface is Operate: clarity and
scanability first, expression through precision, never through ornament.

## Colors

A near-black blue ground (`board`, `#070b10`) with two lifted panel values for
passes and hover surfaces. Ink is a warm off-white (`#e8e5dc`), not pure white,
so the mono lettering reads printed rather than glowing.

Color does real jobs and is never decoration:

- `signal` (amber): the brand mark, the primary action, the live/loading state,
  document codes and citation anchors. It is the "departure" color.
- `alert` (red): high severity, request failures, destructive affordances.
- `caution` (amber-yellow): medium severity and unverified citations.
- `clear` (green): verified citations and a clean citation count.
- `cold` (blue): low severity.

`faint` is the smallest text color (`#7f8a96`, 5.6:1 on the ground); anything
dimmer is not allowed for text.

## Typography

Two workhorse faces, no webfonts:

- **Mono** (`ui-monospace` stack) carries all identity and data: the wordmark,
  labels, table figures, document codes, line numbers, citations and buttons.
  Labels are uppercase with 0.14em–0.24em tracking.
- **Sans** (system stack) carries only prose: the one-sentence mechanism
  statement and the report summary.

Every numeral that can change (counts, sizes, tokens, line numbers, elapsed
time) is tabular (`font-variant-numeric: tabular-nums`). Scale is small and
deliberate: 9–11px for labels and data, 14px body, 20–30px for the one display
line. There is no display face; hierarchy comes from case, weight and rule.

## Layout

A single column, `max-w-7xl`, with a header strip, the working surface, and a
footer strip, all separated by 1px rules rather than cards.

The working surface is a vertical sequence of ruled bands:

1. **Departures** band: section label left, corpus totals right.
2. **Drop gate**: full-width dashed-free row, large mono "DROP DOCUMENTS +",
   format legend right.
3. **Manifest table**: SEQ / DOC / FILE / SIZE / remove, one row per file.
4. **Remarks** input on a single underline.
5. **Controls**: primary action, sample loader, clear, model status.
6. **Arrivals** band: report stats as a six-cell strip, summary prose, then the
   gate board of findings.

Spacing is tight inside a band and generous between bands; more space above a
heading than below it. The board owns the width; nothing is centered in a card.

## Shapes

`rounded: none`. Every box, button, input and pass is square. Separation is
done with hairlines (`rule`), dashed perforations between citation segments,
and tonal panels. No shadows, no gradients, no glass.

## Components

- **Departure row (finding)**: a native `<details>`/`<summary>` grid: sequence
  number, severity label, title with a mono meta line (type, citations,
  verified count), a "new" dot and a chevron. Opening it reveals the pass.
- **Boarding pass (citation block)**: a bordered panel headed "CITATIONS ·
  BOARDING PASSES" with a verified count; each citation is a segment separated
  by a dashed rule, carrying status word (VERIFIED / UNVER), document code,
  `doc:line` and the verbatim quote in mono.
- **Drop gate**: a keyboard-reachable row (`role="button"`, Enter/Space), amber
  focus outline, amber tint while dragging.
- **Primary action**: square amber block with mono label and an arrow; disabled
  at 35% when no key is configured or while running.
- **Stat cell**: ruled cell with a 9px label and a mono value; the citation
  cell turns `clear` only when nothing is unverified.

## Do's and Don'ts

Do:

- Let the board be the page: rows, rules, figures, no hero.
- Reserve amber for signal (action, live state, anchors), red for high
  severity and failure, green only for verified.
- Verify every citation against the source and mark the ones that fail; never
  present an unverified citation as true.
- Keep the whole corpus in one request; the long-context mechanism is the
  product.
- Use words for status (HIGH, MED, LOW, VERIFIED, UNVER) instead of glyph
  icons.

Don't:

- No rounded cards, nested cards, shadows, gradients, glass or glow.
- No unicode pictograms or emoji as icons; text marks only.
- No decorative kicker or eyebrow above a heading.
- No color without a job, and no dim text below 4.5:1.
- No fake airport costume: no runway graphics, no fake barcodes, no split-flap
  animation theater; the vernacular is type, density and the change state.
