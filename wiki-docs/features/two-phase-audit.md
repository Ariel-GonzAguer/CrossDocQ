# Two-phase audit

The two-phase audit exists because of the output budget, not the context
window. Savant's internal reasoning is charged against `max_tokens` (measured
cap: 32k output tokens), so on a difficult corpus a single pass can spend the
whole budget thinking and return nothing, or truncate the report. Triage
shrinks the output problem before the detail pass spends the budget.

## When it runs

- Explicitly: `pnpm scan -- <paths> --two-phase`, or `mode: "two-phase"` in
  `runAudit`.
- Automatically, in the default `auto` mode: only when the single pass fails
  with a `finish_reason: length` error. Other failures do not trigger it.

Source: [`src/lib/audit.ts`](../../src/lib/audit.ts), `runTwoPhase`.

## Phase 1: triage

Prompt: `TRIAGE_PROMPT` in [`src/lib/prompt.ts`](../../src/lib/prompt.ts).

The same full corpus goes in, with a different task: list at most 8 promising
cross-document inconsistencies, one terse line each, naming documents and line
numbers, no quotes and no report. The JSON shape is:

```json
{ "candidatos": [{ "id": 1, "tipo": "contradiction", "resumen": "one line", "docs": ["a.md"], "lineas": [12, 40] }] }
```

`parseTriage` coerces the list, drops entries without a summary, repairs
truncated JSON, and enforces `MAX_TRIAGE_CANDIDATES = 8`. If the answer has no
candidates, one terse retry asks for JSON only.

## Phase 2: detail

The full corpus goes in again, with the auditor system prompt and
`buildDetailUserPrompt`, which embeds the triage candidates and asks the model
to verify each one against the corpus, drop false positives, cite exact
documents and lines with verbatim quotes, keep one finding per candidate, and
stay within 1 to 2 sentence details and 3 citations.

The answer is parsed and verified exactly like a single pass. If it is empty or
unparsable, one terse retry asks for at most 5 of the strongest candidates with
shorter fields.

## Cost and attempt accounting

Each phase sends the entire corpus, so the long-context mechanism is unchanged:
this is two long requests, not a shorter-context shortcut. `meta.attempts`
counts every request across both phases, and `meta.mode` is `"two-phase"` with
`meta.triageCandidates` set to the number of candidates.

## Measured results

The README records these runs; they were not re-executed for this wiki:

- 18 HTTP RFCs, 2,319,173 chars, about 580k input tokens per phase. Two-phase
  returned 5 findings with 11/11 citations verified, no truncation, in 189.5 s
  with one attempt per phase.
- An earlier single pass over the same corpus found 2 findings in 807 s and hit
  the 32k output cap; JSON repair recovered the findings, but the summary named
  clashes that never became structured findings.

See [`README.md`](../../README.md) for the full run notes and
[`docs/example-report-rfcs.md`](../../docs/example-report-rfcs.md) for the
recorded report.

## Limitations

- Triage is a recall gate: a defect the triage list misses never reaches the
  detail pass, and the list is capped at 8.
- The detail pass is bounded to those candidates, so it cannot discover
  unrelated defects.
- Each phase can still burn its budget on reasoning; `minimal` effort is the
  mitigation, not a guarantee.

## References

- [`src/lib/audit.ts`](../../src/lib/audit.ts)
- [`src/lib/prompt.ts`](../../src/lib/prompt.ts)
- [`README.md`](../../README.md)
- [`docs/example-report-rfcs.md`](../../docs/example-report-rfcs.md)
- [`docs/example-report-rfcs.json`](../../docs/example-report-rfcs.json)
