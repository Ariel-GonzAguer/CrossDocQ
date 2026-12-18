# Audit pipeline

This page follows one audit from raw files to a verified report. The
orchestration lives in [`src/lib/audit.ts`](../../src/lib/audit.ts); the
contracts it calls live in `corpus.ts`, `subq.ts`, `prompt.ts` and
`json-repair.ts`.

## 1. Uploads and corpus assembly

[`src/lib/corpus.ts`](../../src/lib/corpus.ts).

- `readUploads(files)` converts each upload: PDF through `unpdf` (text layer,
  merged pages), `.docx` through `mammoth`, anything else through
  `file.text()`.
- `docFromText(name, text)` normalizes `\r\n` to `\n`, strips NUL characters and
  counts lines.
- `assembleCorpus(docs)` concatenates every document with a header
  (`===== DOCUMENT 3: "contract.md" (412 lines) =====`) and prefixes each line
  with its 1-based number (`412| text of line 412`).
- Guards: 25 MB of raw upload (`MAX_UPLOAD_BYTES`) and 9,000,000 characters of
  assembled corpus (`MAX_CORPUS_CHARS`, roughly 2.25M tokens at the
  chars/4 estimate). Over the second limit, `assembleCorpus` throws
  `CorpusTooLargeError`.

No chunking, embedding or retrieval happens at any point. The whole corpus is
one string.

## 2. The SubQ client

[`src/lib/subq.ts`](../../src/lib/subq.ts).

`chat(messages, options)` is the only network entry point.

| Setting | Source | Default |
| --- | --- | --- |
| Base URL | `SUBQ_BASE_URL` | `https://api.subq.ai/v1` |
| Model | `SUBQ_MODEL` | `subq-savant-1.4` |
| Output budget | `SUBQ_MAX_TOKENS` or `options.maxTokens` | 32,000 |
| Reasoning effort | `options.reasoningEffort` or `SUBQ_REASONING_EFFORT` | omitted if unset; callers in `audit.ts` pass `minimal` |
| Request timeout | `options.timeoutMs` | 900,000 ms |

The request is always `stream: true`. The client reads the SSE stream, accumulates
`delta.content`, counts `delta.reasoning` characters, records `finish_reason`,
model name and the final `usage`, and returns a `ChatResult`. Temperature is
omitted unless explicitly provided, because Savant only accepts 1.

Network failures get two attempts inside `fetchStreaming`; the thrown error
includes the base URL and the underlying cause. A missing key throws before any
request: `SUBQ_API_KEY is not set`.

## 3. Orchestration

[`src/lib/audit.ts`](../../src/lib/audit.ts), `runAudit`.

Three modes:

- **`single`**: one pass with up to two attempts.
- **`two-phase`**: triage then detail, described in
  [two-phase audit](../features/two-phase-audit.md).
- **`auto`** (default): one single-pass attempt; if it fails with a
  `finish_reason: length` error, switch to two-phase instead of repeating the
  same request. Other failures are returned as-is.

Every request uses `reasoningEffort: minimal` unless `SUBQ_REASONING_EFFORT`
overrides it. The reason is measured, not theoretical: Savant charges internal
reasoning against `max_tokens`, and higher efforts repeatedly produced empty
answers with `finish_reason: length`.

`planRetry` chooses the retry shape:

- If the budget was burned on reasoning (length with zero content), lower the
  effort to `minimal` and ask for at most 10 terse findings.
- Otherwise append a message asking for only the JSON object matching the
  schema.

`explainFailure` appends actionable advice for length failures: lower effort or
a smaller subset; raising `SUBQ_MAX_TOKENS` above 32k does not help.

## 4. Parsing and the severity cap

[`src/lib/prompt.ts`](../../src/lib/prompt.ts), `parseReport`.

1. `extractJson` removes a BOM and markdown fences, then takes the text from
   the first `{` to the last `}`.
2. `JSON.parse`; on failure, [`json-repair.ts`](../../src/lib/json-repair.ts)
   scans the truncated text, tries the latest complete element and closes the
   open structures. A repaired answer is flagged `truncated`.
3. Each finding is coerced: a missing title drops it, an unknown severity
   becomes `medium`, malformed citations are dropped.
4. Findings are stable-sorted `high`, `medium`, `low` and sliced to
   `MAX_FINDINGS = 12`. If the model listed more, `findingsCapped` is set.

Sorting before slicing is deliberate: the prompt asks for severity order, but
the cap does not trust it. A low finding can never displace a high one.

## 5. Citation verification

`verifyCitations(report, docs)` checks every citation:

- the document name exists in the corpus (case-insensitive);
- the line is within the document;
- the quote, after normalizing curly quotes, dashes and whitespace, appears on
  that line or within the two lines above or below.

Each citation gets `verified: true | false`, and the returned stats count
`total`, `verified` and `unverified`. Unverified citations are marked in the UI
and in the markdown, never silently removed or trusted.

## 6. Rendering

`reportToMarkdown(report, meta)` writes the CLI report: model, document count,
findings, token usage, reasoning characters, elapsed time, attempts, citation
totals, truncation and cap notes, the summary, then findings grouped by
severity with their citations and verification marks.

## Failure surface

| Failure | Detected as | Handled by |
| --- | --- | --- |
| Key missing | `hasKey` false / thrown error | UI disables the button; CLI exits 1 |
| Empty answer, budget spent on reasoning | `finish_reason: length`, 0 chars | Retry with `minimal`; in `auto`, two-phase |
| Truncated JSON | `JSON.parse` throws | `repairTruncatedJson`, flagged |
| More than 12 findings | parsed array length | Severity sort and slice, flagged |
| Wrong citation | line/quote check | Marked unverified, counted |
| Network error | fetch throws | Two attempts, then a descriptive error |

## References

- [`src/lib/corpus.ts`](../../src/lib/corpus.ts)
- [`src/lib/subq.ts`](../../src/lib/subq.ts)
- [`src/lib/audit.ts`](../../src/lib/audit.ts)
- [`src/lib/prompt.ts`](../../src/lib/prompt.ts)
- [`src/lib/json-repair.ts`](../../src/lib/json-repair.ts)
- [`src/lib/report-types.ts`](../../src/lib/report-types.ts)
