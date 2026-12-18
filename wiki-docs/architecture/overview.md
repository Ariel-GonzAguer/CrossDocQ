# Architecture overview

CrossDocQ is a single-page Waku application with four server endpoints and no
database. Every audit is one stateless HTTP request: files go in, one long
request goes to SubQ Savant, a verified JSON report comes out.

## Runtime shape

- **Waku 1.0 (React 19)** provides file-system routing, server rendering and
  API routes. Configuration: [`waku.config.ts`](../../waku.config.ts).
- **Tailwind CSS 4** is applied through the Vite plugin; the **React Compiler**
  runs through the Babel preset. Both are wired in the same config file.
- **Hono middleware** trims trailing slashes:
  [`src/middleware/no-trailing-slash.ts`](../../src/middleware/no-trailing-slash.ts).
- **No state store, no database, no authentication layer.** The browser keeps
  the queue and the report in React state; the server keeps nothing.

Rendering is configured per page: the home page is dynamic because it reads
`SUBQ_API_KEY` presence and the model name at request time
([`src/pages/index.tsx`](../../src/pages/index.tsx)), while the root layout is
static ([`src/pages/_layout.tsx`](../../src/pages/_layout.tsx)).

## Module map

| Path | Responsibility |
| --- | --- |
| [`src/lib/subq.ts`](../../src/lib/subq.ts) | Streaming SubQ API client, config, timeout and network retry |
| [`src/lib/corpus.ts`](../../src/lib/corpus.ts) | Upload parsing (PDF, DOCX, text), line numbering, size guards |
| [`src/lib/prompt.ts`](../../src/lib/prompt.ts) | Auditor and triage prompts, JSON parsing, severity cap, citation verification, markdown report |
| [`src/lib/audit.ts`](../../src/lib/audit.ts) | Single-pass and two-phase orchestration, retry planning, failure messages |
| [`src/lib/recall.ts`](../../src/lib/recall.ts) | Ground truth of planted sample defects and recall scoring |
| [`src/lib/json-repair.ts`](../../src/lib/json-repair.ts) | Salvages complete findings from a truncated JSON answer |
| [`src/lib/report-types.ts`](../../src/lib/report-types.ts) | Shared report, citation and metadata types |
| [`src/components/audit-board.tsx`](../../src/components/audit-board.tsx) | Client island for upload, sample, example and report display |
| [`src/pages/index.tsx`](../../src/pages/index.tsx) | Home page, server component |
| [`src/pages/_api/`](../../src/pages/_api) | HTTP endpoints, documented in [the API page](../backend/api.md) |
| [`scripts/scan.ts`](../../scripts/scan.ts) | CLI over a folder or file list |
| [`samples/policies/`](../../samples/policies) | Demo corpus with planted inconsistencies |

## Request flow

```mermaid
flowchart LR
  A[Browser: files + instruction] --> B[POST /audit]
  B --> C[readUploads: text, PDF, DOCX]
  C --> D[assembleCorpus: headers + line numbers]
  D --> E[runAudit]
  E --> F[SubQ Savant chat/completions, streamed]
  F --> G[parseReport: JSON, repair, severity cap]
  G --> H[verifyCitations against source]
  H --> I[report + meta as JSON]
  I --> A
```

The CLI follows the same path minus the HTTP layer: it reads files from disk,
assembles the corpus and calls `runAudit` directly
([`scripts/scan.ts`](../../scripts/scan.ts)).

## What is outside the web app

- [`video/`](../../video) is a separate Remotion subproject with its own
  `package.json` and lockfile, used to render the demo. It is not part of the
  Waku build.
- [`demo/`](../../demo) holds the rendered 30-second demo linked from the
  README.
- [`docs/`](../../docs) contains real recorded runs
  ([`example-report.json`](../../docs/example-report.json),
  [`example-report-rfcs.json`](../../docs/example-report-rfcs.json)) and the UI
  screenshot.
- [`public/`](../../public) holds the favicon and `robots.txt`.

## Repository conventions

- Package manager: pnpm is what the README documents, although both
  `package-lock.json` and `pnpm-lock.yaml` are present in the working tree.
- TypeScript is strict with `noUncheckedIndexedAccess` and
  `exactOptionalPropertyTypes` ([`tsconfig.json`](../../tsconfig.json)).
- Imports of local TypeScript files use explicit `.ts`/`.tsx` extensions,
  allowed by `allowImportingTsExtensions`.
- Tests use `node:test` and `node:assert/strict`, with no test framework
  dependency.

## References

- [`waku.config.ts`](../../waku.config.ts)
- [`tsconfig.json`](../../tsconfig.json)
- [`src/pages/index.tsx`](../../src/pages/index.tsx)
- [`src/pages/_layout.tsx`](../../src/pages/_layout.tsx)
- [`src/lib/audit.ts`](../../src/lib/audit.ts)
- [`scripts/scan.ts`](../../scripts/scan.ts)
