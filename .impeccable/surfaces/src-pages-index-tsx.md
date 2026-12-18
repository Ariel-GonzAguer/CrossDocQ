---
version: 1
slug: "src-pages-index-tsx"
primary_target: "src/pages/index.tsx"
related_targets: ["src/components/audit-board.tsx"]
---

# Surface brief: CrossDocQ home

Scope: `src/pages/index.tsx`, `src/components/*`, `src/pages/_api/audit.ts` (single-page audit surface).
Mode: Operate.
Audience: competition judges and visitors first; analysts reconciling interconnected documents second.
Job: drop a document set, run one global audit request, read verified findings.
Proof: real audit output from `samples/policies/` (15 findings, 35/35 citations verified).

Constraints: SubQ API key from env only; no database; Waku + Tailwind; one request for the whole corpus.

## Direction contract

**THESIS:** The audit report is a live departure board and every finding is a boarding pass: severity is the destination, citations are the segments of the pass. It refuses the generic "AI chat with a file drop" default.

**OWN-WORLD:** High-contrast neutral slate panels, one alert color reserved for change and severity, a monospaced scannable block as the only texture, segmented pass rows with tabular figures, a gate board whose rows rerank in place and hold their changed state until noticed.

**STORY:** A visitor understands in one viewport that the whole document set goes in at once; after running, they read a ranked board of findings, each opening into a pass with line-exact, verified citations.

**FIRST VIEWPORT:** Left: the drop zone as a departure board header with the corpus manifest (file, lines, size) ranked as rows. Right or below: the running board with sequence numbers. The primary action sits in the board header, not in a hero. Large board type, tight rows, hairline rules, no rounded card grid.

**FORM:** Dealt structure index 4 of the surface roll (boarding pass + gate board), locked by the user. seed: none (unavailable)

**FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

Open decisions: exact alert color role split (severity vs verified), PDF extraction (roadmap).
