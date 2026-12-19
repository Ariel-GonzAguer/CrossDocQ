# AGENTS.md

CrossDocQ audits a whole document set in one request: contradictions between documents, broken cross-references, orphan obligations, stale rules and missing definitions, each finding with line-exact citations verified against the source. This file is for AI agents driving the project from the CLI.

## Prerequisites

- Node.js 22.18+ or 24, and pnpm.
- `SUBQ_API_KEY` for any audit. Never print the key, paste it into a report, or commit it.

## Set up

```powershell
$env:SUBQ_API_KEY = "sk-..."   # Windows PowerShell
pnpm install
```

```bash
export SUBQ_API_KEY=sk-...      # macOS / Linux
pnpm install
```

## Run an audit

```bash
pnpm scan -- <folder-or-files...> [--focus "..."] [--out <dir>] [--two-phase]
```

Examples:

```bash
pnpm scan -- samples/policies
pnpm scan -- contracts/ --focus "termination, liability and notice periods"
pnpm scan -- a.md b.pdf --out out/run1 --two-phase
```

- Paths: files, or folders walked recursively (`node_modules` and dot entries are skipped).
- Inputs: `.txt .md .markdown .mdx .csv .tsv .json .jsonl .xml .html .htm .log .yaml .yml .rst .tex .srt`. The web uploader also extracts `.pdf` and `.docx`; the CLI reads text files only. Legacy binary `.doc` is not supported anywhere.
- `--focus` adds an instruction to the audit (a topic, a clause family, a question).
- `--out` sets the output folder, default `out`.
- `--two-phase` forces triage plus a bounded detail pass. Without it the audit runs in `auto`: a single pass, falling back to two-phase if it fails.
- `--help` prints usage.
- The CLI talks to the API directly. The dev server does not need to be running.

## Outputs

Each run writes `<out>/report.md` (human-readable) and `<out>/report.json` (`{ report, meta }`), and prints the corpus size, every finding with its citations, and the verified count.

Read `report.json` for structured work:

- `report.findings[]`: `severity` (`high|medium|low`), `title`, `detail`, `citations[]` with `doc`, `line`, `quote`, `verified`.
- `meta.citationCheck`: `{ verified, total }` across the whole report.
- `meta.findingsCapped` / `meta.truncated`: the report hit the 12-finding cap or the output cap.

## Behavior agents should know

- A run takes minutes, not seconds: roughly 1 minute per 100k input tokens, plus model reasoning. The 4-document sample takes about 4 to 5 minutes; a 580k-token corpus took about 190s in two-phase. Use a timeout of at least 10 minutes, do not interrupt, and do not retry in a loop.
- Exit codes: `0` success, `1` setup error (missing key, no supported documents, crash), `2` the model output could not be parsed (raw text is printed, first 2000 chars).
- The corpus is capped at 9M characters (about 2.25M tokens). The report keeps at most 12 findings, most severe first; triage keeps 8 candidates.
- Environment knobs: `SUBQ_MODEL` (default `subq-savant-1.4`), `SUBQ_BASE_URL` (default `https://api.subq.ai/v1`), `SUBQ_MAX_TOKENS` (default 32000), `SUBQ_REASONING_EFFORT` (default `minimal`; `none` is rejected by the API).
- The model can return an empty answer when its reasoning burns the output budget. If that happens, use `--two-phase` instead of re-running the identical request.

## Verify before trusting

1. Open `report.json` and take each finding's citations.
2. Read the cited document at the cited line and confirm the quote.
3. Check `meta.citationCheck`: citations are verified mechanically, the interpretation of a finding is not.

## Other commands

- `pnpm dev`: web UI at http://localhost:3000 (the server process needs `SUBQ_API_KEY`).
- `pnpm test`: node:test over corpus assembly, report parsing, JSON repair, citation verification and recall.
- `pnpm lint` / `pnpm format:check`: oxlint and oxfmt.

## Example prompts for the human

- "Run `pnpm scan -- samples/policies`, then summarize every HIGH finding with its citation."
- "Audit `contracts/` focusing on notice periods, and return a table of conflicts with document and line."
- "Run the two-phase audit over this folder and tell me whether any citations failed verification."
