# HTTP API

Four routes, all defined as Waku API pages under
[`src/pages/_api/`](../../src/pages/_api). There is no authentication or CSRF
layer in the code: the app is built as a local, single-user tool. If it is
exposed publicly, anyone who reaches `/audit` can spend the server's SubQ API
key.

## POST /audit

Source: [`src/pages/_api/audit.ts`](../../src/pages/_api/audit.ts).

Runs one audit over the uploaded documents.

| Item | Detail |
| --- | --- |
| Body | `multipart/form-data` |
| `files` | One or more non-empty `File` fields. Repeated field name. |
| `instruction` | Optional focus text, sent to the model with the corpus. |
| Success | `200` with `{ report, meta }` |
| Model failure | `502` with `{ error, raw }`, where `raw` is the first 4000 chars of the model output |

Validation errors, in order:

| Condition | Status | Body |
| --- | --- | --- |
| No non-empty file | `400` | `{ error: "Attach at least one document." }` |
| Total upload over 25 MB | `413` | `{ error }` with the size and the limit |
| Unsupported file type | `415` | `{ error }` naming the files |
| Assembled corpus over 9M chars | `413` | `{ error }` from `CorpusTooLargeError` |
| Anything else | `500` | `{ error }` |

Supported inputs are text extensions, any `text/*` MIME, JSON, XML, PDF and
`.docx`. The full list lives in [`src/lib/corpus.ts`](../../src/lib/corpus.ts);
legacy binary `.doc` is rejected.

The success body:

```ts
{
  report: {
    summary: string,
    findings: {
      severity: "high" | "medium" | "low",
      type: string,          // contradiction, cross-reference, orphan, stale, missing, risk, other
      title: string,
      detail: string,
      citations: { doc: string, line: number, quote: string, verified?: boolean }[]
    }[]
  },
  meta: {
    model: string,
    docs: { name: string, lines: number, chars: number }[],
    chars: number,
    approxInputTokens: number,
    usage: { promptTokens?: number, completionTokens?: number } | null,
    elapsedMs: number,
    attempts: number,
    citationCheck: { total: number, verified: number, unverified: number },
    mode?: "single" | "two-phase",
    triageCandidates?: number,
    truncated?: boolean,
    reasoningChars?: number,
    findingsCapped?: boolean
  }
}
```

Types: [`src/lib/report-types.ts`](../../src/lib/report-types.ts).

Example with a placeholder key:

```bash
curl -s http://localhost:3000/audit \
  -F "files=@samples/policies/data-retention-policy.md" \
  -F "files=@samples/policies/vendor-security-addendum.md" \
  -F "instruction=retention deadlines"
```

## GET /health

Source: [`src/pages/_api/health.ts`](../../src/pages/_api/health.ts).

```json
{ "ok": true, "model": "subq-savant-1.4", "baseUrl": "https://api.subq.ai/v1", "hasKey": true }
```

`ok` mirrors `hasKey`. The endpoint exposes the base URL and the model name,
never the key.

## GET /sample

Source: [`src/pages/_api/sample.ts`](../../src/pages/_api/sample.ts).

Reads every `.md` file in `samples/policies/` (sorted) and returns:

```json
{ "files": [{ "name": "data-retention-policy.md", "content": "..." }] }
```

`404 { error: "Sample corpus not found." }` when the directory is missing,
empty or unreadable. The path is resolved from `process.cwd()`.

## GET /example

Source: [`src/pages/_api/example.ts`](../../src/pages/_api/example.ts).

Returns `docs/example-report.json` verbatim, with `content-type:
application/json`. This is the recorded run behind the **VIEW EXAMPLE** button
and `/?example=1`; it spends no API call. `404` when the file is missing.

## References

- [`src/pages/_api/audit.ts`](../../src/pages/_api/audit.ts)
- [`src/pages/_api/health.ts`](../../src/pages/_api/health.ts)
- [`src/pages/_api/sample.ts`](../../src/pages/_api/sample.ts)
- [`src/pages/_api/example.ts`](../../src/pages/_api/example.ts)
- [`src/lib/report-types.ts`](../../src/lib/report-types.ts)
- [`src/lib/corpus.ts`](../../src/lib/corpus.ts)
