# CrossDocQ wiki

CrossDocQ is a global consistency auditor for whole document sets. It sends an
entire corpus in one request to SubQ Savant and returns contradictions, broken
cross-references, orphan obligations, stale rules and missing definitions, each
finding with line-exact citations that are verified against the source. It is
not a document chatbot and it does not use retrieval or embeddings.

Entry for the Contextmaxxing Competition, Document Intelligence category. The
product brief is in [`PRODUCT.md`](../PRODUCT.md) and the visual system in
[`DESIGN.md`](../DESIGN.md).

## Requirements

- Node.js 22.18+ or 24+ (the CLI and tests run TypeScript directly through
  Node's type stripping).
- pnpm, as documented in the README.
- A SubQ API key from <https://console.subq.ai>.

## Run locally

```bash
pnpm install
export SUBQ_API_KEY=sk-...
pnpm dev          # http://localhost:3000
```

The home page reads the model configuration on the server and disables the
audit button when no key is set. Without a key the UI still loads and the
sample and example views still work.

## CLI

```bash
pnpm scan -- samples/policies
pnpm scan -- doc1.md doc2.txt --focus "retention deadlines" --out out
pnpm scan -- samples/policies --two-phase
```

The CLI writes `out/report.md` and `out/report.json`. See
[`deployment/operations.md`](deployment/operations.md) for flags, environment
variables and failure behavior.

## Stack

- Waku 1.0 (React 19) for routing and server rendering, configured in
  [`waku.config.ts`](../waku.config.ts).
- Tailwind CSS 4 through the Vite plugin, plus the React Compiler Babel preset.
- TypeScript with strict settings in [`tsconfig.json`](../tsconfig.json).
- SubQ API over the OpenAI-compatible `chat/completions` endpoint, streamed.

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Waku development server |
| `pnpm build` | Production build |
| `pnpm start` | Serve a production build |
| `pnpm scan -- <paths...>` | CLI audit of a folder or files |
| `pnpm test` | `node:test` suite over `src/lib/*.test.ts` |
| `pnpm lint` | oxlint |
| `pnpm format` / `pnpm format:check` | oxfmt write / verify |

`pnpm test` passes. `pnpm lint` currently fails on an unused import in
`video/src/scenes/OutroScene.tsx`, outside the application source; details in
[`development/testing.md`](development/testing.md).

## Wiki map

- [Architecture overview](architecture/overview.md): stack, routing, modules
  and data flow.
- [HTTP API](backend/api.md): the four endpoints and their inputs, outputs and
  errors.
- [Audit pipeline](backend/audit-pipeline.md): corpus assembly, the SubQ client,
  parsing, repair, verification and caps.
- [UI components](components/ui.md): the home page, the audit board and the
  design system.
- [Two-phase audit](features/two-phase-audit.md): triage, bounded detail pass
  and retries.
- [Report quality](features/report-quality.md): citation verification, the
  severity cap and the planted-defect recall check.
- [Development and testing](development/testing.md): test layers, commands and
  known issues.
- [Operations](deployment/operations.md): environment variables, CLI behavior,
  limits and absence of CI/CD.
- [Data handling and security](security/data-handling.md): API key handling,
  what leaves the machine and what is persisted.

## Suggested reading order

1. This page.
2. [Architecture overview](architecture/overview.md).
3. [Audit pipeline](backend/audit-pipeline.md).
4. The feature page for whatever you are changing.

## References

- [`README.md`](../README.md)
- [`package.json`](../package.json)
- [`PRODUCT.md`](../PRODUCT.md)
- [`DESIGN.md`](../DESIGN.md)
