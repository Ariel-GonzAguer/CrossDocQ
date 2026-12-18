# Report quality

Three mechanisms decide whether the final report can be trusted: JSON repair so
a truncated answer still yields findings, citation verification so every claim
points at real source lines, and a severity cap plus a recall check so the
report is both bounded and measurable.

## Citation verification

Implementation: `verifyCitations` in
[`src/lib/prompt.ts`](../../src/lib/prompt.ts).

For every citation in every finding:

1. Find the document by exact name, then case-insensitively.
2. Check that the line is within the document.
3. Build a window of that line plus the two lines above and below.
4. Normalize both window and quote (lowercase, curly quotes to straight,
   en/em dashes to `-`, whitespace collapsed) and check that the window
   contains the quote.

The citation gets `verified: true | false`, and the report carries
`citationCheck: { total, verified, unverified }`. Unverified citations are
shown with a warning mark in the UI and in the markdown; they are never dropped
or presented as true.

What it does and does not prove: it proves the quoted text exists near the cited
line. It does not prove the interpretation, the severity or the finding itself.

## The severity cap

`MAX_FINDINGS = 12`, enforced in `parseReport`. The prompt also asks for at
most 12, but the code sorts findings `high`, `medium`, `low` (stable) and slices
before trusting the model's order. If the model listed more, `findingsCapped`
is set and the report metadata says so.

The cap is a response to the output budget: enumerating every possible issue
tends to end in a truncated or empty answer. It is a ceiling on volume, not on
severity, because the sort guarantees no high finding is displaced by a low
one.

## Planted-defect recall

Implementation: [`src/lib/recall.ts`](../../src/lib/recall.ts), tests in
[`src/lib/recall.test.ts`](../../src/lib/recall.test.ts).

The sample corpus has 13 inconsistencies planted by hand. `PLANTED_DEFECTS`
lists each one with a short description and anchor lines, grouped as:

- numeric contradictions (backup retention, access-log retention, vendor
  notification, vendor deletion, customer notification);
- process contradictions (legal review, break-glass MFA, access-review
  cadence);
- broken or misleading cross-references (runbook to addendum 9.3, addendum to
  runbook 5.2);
- stale or missing material (superseded policy version, security-artifact
  retention, duplicated Customer Data term).

`scoreRecall(findings)` marks a defect found when a finding cites a line within
one line of an anchor in the same document. It returns
`{ total, found, recall, missed }`.

Current results against the recorded run [`docs/example-report.json`](../../docs/example-report.json):

| View | Recall | Missed |
| --- | --- | --- |
| Saved run (13 findings) | 13/13 | none |
| After the 12-finding cap | 12/13 | `customer-data-term` (the low finding) |

The second row is exactly the cap's intended trade-off. This is a regression
check on a saved artifact, not evidence that a live run will score the same.

## Truncated JSON repair

[`src/lib/json-repair.ts`](../../src/lib/json-repair.ts) scans the answer,
remembers every position where a `}` or `]` closed with a known stack, then
tries the latest complete element first, appending the missing closers and
parsing. It walks backwards until something parses. The recovered report is
flagged `truncated: true`, so a partial answer is never mistaken for a complete
one.

## References

- [`src/lib/prompt.ts`](../../src/lib/prompt.ts)
- [`src/lib/recall.ts`](../../src/lib/recall.ts)
- [`src/lib/recall.test.ts`](../../src/lib/recall.test.ts)
- [`src/lib/json-repair.ts`](../../src/lib/json-repair.ts)
- [`docs/example-report.json`](../../docs/example-report.json)
