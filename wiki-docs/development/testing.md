# Development and testing

## Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Waku dev server on port 3000 |
| `pnpm build` | Production build |
| `pnpm start` | Serve the build |
| `pnpm test` | `node --test src/lib/*.test.ts` |
| `pnpm lint` | oxlint over the repository |
| `pnpm lint:fix` | oxlint with fixes |
| `pnpm format` | oxfmt write |
| `pnpm format:check` | oxfmt check |
| `pnpm scan -- <paths...>` | CLI audit |

Node 22.18+ or 24+ is required for native TypeScript type stripping. There is no
dedicated typecheck script; `tsconfig.json` is `noEmit` and the editor or build
tooling is expected to surface type errors.

## Test layers

Tests are `node:test` files next to the modules they cover, using
`node:assert/strict`. There is no test framework, no mocking library and no
network access: the tested units are pure functions.

| File | Covers |
| --- | --- |
| [`src/lib/prompt.test.ts`](../../src/lib/prompt.test.ts) | Corpus assembly and size guard, report parsing, markdown fences, truncated JSON, severity coercion, citation verification, markdown output, triage parsing, output caps and severity ordering |
| [`src/lib/corpus.test.ts`](../../src/lib/corpus.test.ts) | Supported types, `.docx` yes / `.doc` no, text extraction from the fixture |
| [`src/lib/audit.test.ts`](../../src/lib/audit.test.ts) | Retry planning and failure explanations |
| [`src/lib/recall.test.ts`](../../src/lib/recall.test.ts) | Recall of the recorded run, recall drop when a finding is removed, cap behavior |

Fixture: [`src/lib/fixtures/sample.docx`](../../src/lib/fixtures/sample.docx),
a minimal Word document used by the extraction test.

`pnpm test` passed 29 tests in 10 suites when this wiki was written.

## Adding a test

Create `<module>.test.ts` next to the module under `src/lib/`. The `pnpm test`
glob picks it up automatically. Prefer asserting observable behavior
(parsed report, verified citations, stats) over internal helpers.

## Linting and formatting

- oxlint is configured in [`.oxlintrc.json`](../../.oxlintrc.json) with the
  TypeScript, unicorn and oxc plugins and only the `correctness` category as an
  error.
- oxfmt is configured in [`.oxfmtrc.json`](../../.oxfmtrc.json) with no ignore
  patterns.

Known issues in the current tree, both outside the application source:

- `pnpm lint` fails on `video/src/scenes/OutroScene.tsx:3:19`, an unused `H`
  import.
- `pnpm format:check` flags several files under `video/`.

The application files under `src/` pass lint; the files touched by this
documentation and the recent cap/recall work were formatted with oxfmt.

## Conventions

- TypeScript strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`;
  local imports include the `.ts`/`.tsx` extension.
- Declared functions with JSDoc for exported helpers.
- English for code, comments, tests and documentation artifacts.

## References

- [`package.json`](../../package.json)
- [`tsconfig.json`](../../tsconfig.json)
- [`.oxlintrc.json`](../../.oxlintrc.json)
- [`.oxfmtrc.json`](../../.oxfmtrc.json)
- [`src/lib/prompt.test.ts`](../../src/lib/prompt.test.ts)
- [`src/lib/recall.test.ts`](../../src/lib/recall.test.ts)
