# CrossDocQ

**Global consistency audit for entire document sets, powered by SubQ Savant's long context.**

Drop a whole folder of documents and CrossDocQ returns the contradictions between them, broken cross-references, orphan obligations, stale rules and missing definitions, each finding with line-exact citations that are verified against the source.

**Watch the 30-second demo:** [Demo](demo/crossdocq.mp4)

This is an entry for the **Contextmaxxing Competition** (Document Intelligence category).

## Why this needs long context

CrossDocQ is not a document chatbot. It's not a RAG. It is a consistency pass over the **whole corpus at once**:

- A contradiction often lives between page 12 of one document and page 431 of another. Retrieval would never fetch that pair, because neither chunk looks relevant on its own.
- A cross-reference is only broken if you can see the target section, wherever it is.
- A rule can be defined in one document and silently superseded in another.

So the entire corpus is sent in **one request**, with per-document line numbers, and Savant reasons globally. No chunking, no embeddings, no vector store.

## How SubQ Savant is used

- Model: `subq-savant-1.4` through the SubQ API (`https://api.subq.ai/v1`, OpenAI-compatible `chat/completions`).
- One system prompt defines the auditor role, the finding taxonomy and a strict JSON schema ([`src/lib/prompt.ts`](src/lib/prompt.ts)).
- One user message contains the **entire corpus**: every document concatenated with a header and line-numbered content (`412| text of line 412`), so citations can be exact ([`src/lib/corpus.ts`](src/lib/corpus.ts)).
- The model's JSON is parsed, validated, and every citation is **checked against the source** (document exists, line in range, quote appears on that line ± 2 lines). Unverified citations are marked with ⚠, never silently kept as true.

The corpus guard allows up to ~9M characters (~2.25M tokens), comfortably inside Savant's 4M-token window while leaving room for the report.

## Quick start

Requirements: Node.js 22.18+ or 24+, and a SubQ API key.

Set the key first, from https://console.subq.ai:

```bash
export SUBQ_API_KEY=sk-...      # macOS / Linux (Bash)
```

```powershell
$env:SUBQ_API_KEY = "sk-..."    # Windows PowerShell
```

```bash
pnpm install

# web UI
pnpm dev                 # http://localhost:3000

# or the CLI
pnpm scan -- samples/policies

# basic example
$ pnpm scan -- "C:\Users\arieg\OneDrive\Escritorio\gatanas\projectzzz\2066\cats\firestore-proyect-size"
```

The CLI writes `out/report.md` and `out/report.json`.

## The sample corpus

[`samples/policies/`](samples/policies) is a realistic set of four documents from a fictional company (retention policy, vendor addendum, incident runbook, handbook excerpt) with a number of inconsistencies deliberately planted between and inside documents: conflicting deadlines, a policy version that was superseded, cross-references to sections that do not exist, and a runbook procedure that the handbook forbids. It is a good first run and a good way to see the difference between a global audit and a per-document summary.

## Input formats

Text-based documents: `.txt`, `.md`, `.csv`, `.json`, `.jsonl`, `.xml`, `.html`, `.log`, `.yaml`, `.rst`, `.tex`, **`.pdf`** (text layer extracted with `unpdf`) and **`.docx`** (text extracted with `mammoth`; legacy binary `.doc` is not supported).

![The UI showing a real audit report](docs/screenshot-report.png)

- Optional settings for large runs: `SUBQ_MAX_TOKENS` (output budget, default 32k) and `SUBQ_REASONING_EFFORT` (default `minimal`, the lowest accepted value and the only one that reliably leaves room for the report; `none` is rejected by the API).

## A long-context run: 580k tokens over the HTTP RFCs

The sample corpus is small on purpose. To check the mechanism at scale, [`scripts/fetch-rfcs.sh`](scripts/fetch-rfcs.sh) downloads 18 IETF HTTP RFCs (the current 911x set plus the obsolete 723x set it supersedes, cookies, OAuth, HTTP/2 and HTTP/3, ~2 MB) and the CLI audits the whole set in one request. The reference run uses the two-phase audit (triage, then one detail pass — the default in `auto`):

- 18 documents, 2,319,173 chars, **~580k input tokens** per phase (626,102 reported by the API in the detail pass)
- **5 findings**, all real cross-RFC contradictions between current and obsolete RFCs: Last-Modified's 60-second vs 1-second strong-validator threshold, If-Range's validator discrimination, the obsoleted Warning 214, incompatible OWS/obs-fold definitions, and the superseded Via grammar
- **11/11 citations verified** against the exact source lines, no output-cap truncation, no capped findings
- **189.5 s**, 2 attempts (one per phase), 27,510 chars of reasoning
- report: [`docs/example-report-rfcs.md`](docs/example-report-rfcs.md)

An earlier single-pass run over the same corpus found 2 findings in 807 s and hit the 32k output cap (the JSON repair recovered its findings, but the summary named further clashes that never became structured findings). Two-phase was both faster and more complete: the triage shrinks the output problem before the detail pass spends the budget where it matters.

## When the model returns nothing

Savant reasons internally before answering, and that reasoning is charged against the output budget (measured cap: 32k tokens). On open-ended corpora it can burn the whole budget and emit an empty answer (`finish_reason: length`). This is not a context-length failure: the 580k-token RFC run produced a report, while much smaller heterogeneous repos can fail.

CrossDocQ handles it in layers:

- the default reasoning effort is `minimal` for every request (the only level that reliably leaves room for the report); override with `SUBQ_REASONING_EFFORT`;
- the caps are enforced in code, not just asked for in the prompt: the report keeps the first 12 findings, the triage keeps 8 candidates, and both cap events are flagged in the report metadata;
- in the default `auto` mode, a failed single pass switches to a **two-phase audit**: a cheap triage list (max 8 candidates, tiny output), then one bounded detail pass that only verifies those candidates. Every phase still sends the whole corpus, so the long-context mechanism does not change;
- every phase carries one terse retry (same effort, an "answer with JSON only, at most N items" instruction) instead of repeating the same request.

Force a mode with `--two-phase` on the CLI (or `mode: 'two-phase' | 'single'` in `runAudit`). What does not help: raising `SUBQ_MAX_TOKENS` above 32k, since the model stops at 32k output tokens anyway.

Measured problems (2026-12-16/17, `subq-savant-1.4`):

- **Empty answer with `finish_reason=length`**: the model's internal reasoning is charged against `max_tokens`. On a 19k-token repository subset (12 markdown docs) it returned 0 chars of content with ~147k chars of reasoning, repeatedly.
- **`max_tokens: 64000` is accepted but the completion still stops at 32000** output tokens.
- **`reasoning_effort: none` is rejected** ("Thinking cannot be disabled for this model"); `low` was not enough on that corpus; **`minimal` produced a normal report**: 4 findings, 10/10 citations verified, 183 s.
- **The context length is not the trigger**: the same day, a 580k-token corpus (18 RFCs) answered in 807 s, while a 19k-token corpus returned nothing. The failure follows the task's reasoning difficulty, not its size.
- The single-pass 580k-token run hit the 32k output cap; the JSON repair recovered its findings, but the count (2) was a floor. The two-phase rerun over the same corpus returned 5 findings with every citation verified and no truncation.

What CrossDocQ does about it: defaults `reasoning_effort` to `minimal` for every request (override with `SUBQ_REASONING_EFFORT`), enforces the 12-finding and 8-candidate caps while parsing, and in `auto` mode falls back to a two-phase audit (triage then bounded detail), each phase with one terse retry. It also records how many characters went to reasoning (`meta.reasoningChars`). These reduce the chance of an empty answer; they cannot guarantee one, because the limit is the model's reasoning, not the context.

## Tests

```bash
pnpm test     # node:test over the core: corpus assembly, report parsing, JSON repair, citation verification, planted-defect recall
```

## Viewing the example report

The UI has a **VIEW EXAMPLE** button (or open `/?example=1`) that loads the real saved run from `docs/example-report.json` without spending an API call.

## An example run

[`docs/example-report.md`](docs/example-report.md) is the real output of the CLI on the sample corpus: 13 findings (6 high, 6 medium, 1 low), every citation verified against the source, in one request of ~2,156 input tokens that took ~264s. The saved run is one finding over the current 12-finding cap: the cap sorts by severity, so a live run keeps every high and medium finding and can only drop lows. Against the 13 planted defects, the saved run scores 13/13 and the capped view 12/13.

## Architecture

```
src/
  lib/
    subq.ts           SubQ API client (key read from env only)
    corpus.ts         corpus assembly, line numbering, size guard
    prompt.ts         auditor prompt, JSON parsing, severity cap, citation verification
    audit.ts          single-pass and two-phase orchestration, retry planning
    recall.ts         planted-defect ground truth and recall scoring
    format.ts         number and text formatting helpers
    json-repair.ts    recovery of truncated or malformed model JSON
    report-types.ts   report and finding types
    supported-text.ts accepted document extensions (shared by browser and server)
    drop-files.ts     folder drops: walks directories into a flat file list
  components/
    audit-board.tsx  upload, sample, example and report UI
  pages/
    index.tsx   upload UI
    _api/
      audit.ts  POST /audit  (multipart: files[], instruction)
      health.ts GET /health  (model + key status)
      sample.ts GET /sample  (the sample corpus as files)
      example.ts GET /example (the recorded run)
scripts/
  scan.ts       CLI over a folder or a list of files
samples/
  policies/     demo corpus with planted inconsistencies
```

Built with [Waku](https://waku.gg), React 19 and Tailwind CSS.

## Limits

- The audit is only as good as the model's attention over very large inputs; citations are verified, the interpretation is not.
- Legacy binary `.doc` (Word 97-2003) is not parsed; modern `.docx` and PDF text layers are.
- The report is capped at 12 findings, most severe first: findings are sorted by severity before the cap, so a low finding can never displace a high one. The saved example run contains 13 findings; a live run shows at most 12.

## Credits

The waiting cat printed by the CLI is ASCII art by [Hayley Jane Wakenshaw (Flump)](https://www.asciiart.eu/art/8c5113000921d06a), from the ASCII Art Archive:

```text
,-.       _,---._ __  / \
 /  )    .-'       `./ /   \
(  (   ,'            `/    /|
 \  `-"             \'\   / |
  `.              ,  \ \ /  |
   /`.          ,'-`----Y   |
  (            ;        |   '
  |  ,-.    ,-'         |  /
  |  | (   |        hjw | /
  )  |  \  `.___________|/
  `--'   `--'
```

## License

Apache License 2.0 (see [LICENSE](LICENSE)). Copyright 2026 [Ariel-GonzAguer](https://github.com/Ariel-GonzAguer).
Chosen for a developer tool: permissive for use and embedding, with an
explicit patent grant and trademark protection.
