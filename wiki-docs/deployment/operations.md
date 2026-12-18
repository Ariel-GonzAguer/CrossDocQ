# Operations

CrossDocQ is a local-first tool: a Waku server plus a CLI. The repository has
no CI/CD configuration and no deployment target configuration (no Netlify,
Vercel, Cloudflare or GitHub Actions files). This page documents how the project
actually runs, not a hypothetical pipeline.

## Environment variables

Read in [`src/lib/subq.ts`](../../src/lib/subq.ts).

| Name | Required | Purpose | Default |
| --- | --- | --- | --- |
| `SUBQ_API_KEY` | Yes for audits | Bearer key for the SubQ API | none |
| `SUBQ_BASE_URL` | No | API base URL | `https://api.subq.ai/v1` |
| `SUBQ_MODEL` | No | Model name | `subq-savant-1.4` |
| `SUBQ_MAX_TOKENS` | No | Output budget | `32000` |
| `SUBQ_REASONING_EFFORT` | No | Overrides the default `minimal` effort used by the audit code | unset |

The key is read from the environment only. It is never written to disk, logged
or returned by an endpoint. The UI disables the audit button when the server has
no key; `/health` reports `hasKey` and the base URL.

## Running the web app

```bash
pnpm install
export SUBQ_API_KEY=sk-...
pnpm dev        # http://localhost:3000
pnpm build && pnpm start   # production build
```

The home page needs the server process to read the environment; the endpoints
are described in [the HTTP API page](../backend/api.md).

## Running the CLI

Script: [`scripts/scan.ts`](../../scripts/scan.ts), invoked as
`pnpm scan -- <paths...>`.

```bash
pnpm scan -- samples/policies
pnpm scan -- docs/ README.md --focus "deadlines and versions" --out out
pnpm scan -- samples/policies --two-phase
```

| Flag | Effect |
| --- | --- |
| positional paths | Files or folders; folders are walked recursively, skipping `node_modules` and dot directories |
| `--focus "text"` | Extra instruction sent with the corpus |
| `--two-phase` | Forces triage plus detail instead of the default `auto` mode |
| `--out dir` | Output directory, default `out` |
| `--help`, `-h` | Usage |

Preconditions: a SubQ key and at least one supported text document. Outputs:
`out/report.md` and `out/report.json` (the `out/` directory is gitignored). The
CLI prints the corpus size, model, findings and citation totals.

Exit behavior: `1` for a missing key, no documents or an uncaught error; `2`
when the model answer never became a parsable report. On the last case the raw
output is printed, truncated.

## Limits

| Limit | Value | Enforced in |
| --- | --- | --- |
| Raw upload | 25 MB | `MAX_UPLOAD_BYTES`, API only |
| Assembled corpus | 9,000,000 chars (~2.25M tokens) | `MAX_CORPUS_CHARS` |
| Output tokens | 32k, the model's measured cap | `SUBQ_MAX_TOKENS`, `subq.ts` |
| Findings per report | 12 | `MAX_FINDINGS`, `parseReport` |
| Triage candidates | 8 | `MAX_TRIAGE_CANDIDATES`, `parseTriage` |
| Request timeout | 900 s | `chat()` default |

## Failure handling

The pipeline retries a network call once, retries a failed model request once
with a terser instruction, and in `auto` mode falls back to the two-phase audit
when the single pass ended on `finish_reason: length`. The full behavior is in
[the audit pipeline page](../backend/audit-pipeline.md) and
[two-phase audit](../features/two-phase-audit.md).

## Package manager and locks

The README documents pnpm. The working tree contains both
`package-lock.json` (tracked) and `pnpm-lock.yaml` (untracked), so the two were
in use at different times. Pick one before publishing.

## References

- [`package.json`](../../package.json)
- [`scripts/scan.ts`](../../scripts/scan.ts)
- [`src/lib/subq.ts`](../../src/lib/subq.ts)
- [`.gitignore`](../../.gitignore)
- [`README.md`](../../README.md)
