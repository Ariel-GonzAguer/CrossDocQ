# UI components

The interface is a single working surface: a document manifest on top, an audit
report below. There is no marketing hero and no client-side router state.

## Composition

| File | Kind | Role |
| --- | --- | --- |
| [`src/pages/_layout.tsx`](../../src/pages/_layout.tsx) | server layout, static | Meta description, header, main container, footer |
| [`src/pages/index.tsx`](../../src/pages/index.tsx) | server page, dynamic | Reads `subqConfig()` and renders the board with `hasKey` and `model` |
| [`src/components/audit-board.tsx`](../../src/components/audit-board.tsx) | client island (`"use client"`) | All interaction and report rendering |
| [`src/components/header.tsx`](../../src/components/header.tsx) | server component | Brand, document-set auditor label, SubQ link |
| [`src/components/footer.tsx`](../../src/components/footer.tsx) | server component | Competition entry line and contest link |

The home page is dynamic only because it needs the server's key presence and
model name at request time. The layout is static.

## AuditBoard state

React state only, no store:

- `files`: queued `File` objects with an optional line count.
- `instruction`: the optional focus text.
- `loading`, `sampleLoading`, `dragging`: transient UI states.
- `elapsed`: seconds since the request started, driven by an interval.
- `error`: a request or validation message.
- `result`: the `AuditResponse` (`report` plus `meta`).
- `seen`: indices of findings the user has opened, used for the "new" dot and
  the high-severity flash.

Effects: scroll the board into view when a result arrives (respecting
`prefers-reduced-motion`), run the elapsed timer while loading, and load the
example automatically when the URL has `?example=1`.

## Interactions

| Action | Behavior |
| --- | --- |
| Drop files | Drag and drop, click, or Enter/Space on the drop gate |
| Add files | Deduplicated by `name:size`; line count read in the browser with `file.text()` |
| Remove | Per-row ✕ button with an accessible name |
| Load sample set | `GET /sample`, wraps each file as a `File`, clears the previous result |
| View example | `GET /example`, shows the recorded run without an API call |
| Clear | Empties queue, result and seen set |
| Audit corpus | `POST /audit` with `files[]` and `instruction`; disabled without a server key |
| Download JSON | Blob download of the full `{ report, meta }` |

The line count in the manifest is read from the file as text. For PDF and DOCX
it is only indicative; the server re-extracts the text.

## Report rendering

The meta strip shows documents, lines, approximate input tokens, findings,
verified citations and completion tokens. Citations turn green only when
nothing is unverified.

Findings are sorted client-side with `severityRank` and rendered as native
`<details>` rows: sequence number, severity label (`HIGH`, `MED`, `LOW`), title,
type, citation count and verified count. Opening a row reveals the detail and a
"CITATIONS · BOARDING PASSES" panel where each citation shows `VERIFIED` or
`UNVER`, a document code, `doc:line` and the verbatim quote. Unopened high
findings flash; unopened rows carry a dot.

Formatting helpers live in [`src/lib/format.ts`](../../src/lib/format.ts):
`formatCount`, `formatBytes`, `pad`, `severityRank` and `docCode`.

## Accessibility

- The drop zone is a `role="button"` with `tabIndex=0`, Enter/Space handling, an
  `aria-label` and a visible focus outline.
- The queued documents table has a screen-reader caption.
- The loading banner is `role="status"` with `aria-live="polite"`.
- The "new" dot has an `aria-label`.
- Animations are disabled under `prefers-reduced-motion` in
  [`src/styles.css`](../../src/styles.css).

## Design system

The visual language is an airport departure board: near-black ground, warm ink,
one amber signal, red for high severity, green only for verified. Tokens and
component rules are in [`DESIGN.md`](../../DESIGN.md); Tailwind theme variables
are declared in [`src/styles.css`](../../src/styles.css). Square corners only,
hairline rules instead of cards, tabular figures for every changing number, and
mono for identity and data.

## References

- [`src/components/audit-board.tsx`](../../src/components/audit-board.tsx)
- [`src/pages/index.tsx`](../../src/pages/index.tsx)
- [`src/pages/_layout.tsx`](../../src/pages/_layout.tsx)
- [`src/styles.css`](../../src/styles.css)
- [`DESIGN.md`](../../DESIGN.md)
