# Wiki plan: CrossDocQ

Working document for this documentation run. It records what is covered, what
is not, and which sources back each claim.

- **Mode**: create
- **Scope**: standard
- **Language**: English (the repository's own docs and UI copy are English)
- **Wiki dir**: `wiki-docs/`
- **Audience**: a developer who has to run, modify or judge the project, and a
  reader who wants to understand the long-context mechanism without reading
  every source file.
- **Coverage**: complete for the application source under `src/` and
  `scripts/`; representative for auxiliary artifacts (`video/`, `demo/`,
  `docs/` example reports), which are described but not documented file by
  file.

## Documents

| Document | Status | Sources |
| --- | --- | --- |
| `quickstart.md` | done | `README.md`, `package.json`, `scripts/scan.ts`, `src/lib/subq.ts` |
| `architecture/overview.md` | done | `waku.config.ts`, `tsconfig.json`, `src/pages/`, `src/components/`, `src/lib/`, `video/package.json` |
| `backend/api.md` | done | `src/pages/_api/audit.ts`, `health.ts`, `sample.ts`, `example.ts`, `src/lib/corpus.ts` |
| `backend/audit-pipeline.md` | done | `src/lib/audit.ts`, `src/lib/subq.ts`, `src/lib/corpus.ts`, `src/lib/prompt.ts`, `src/lib/json-repair.ts` |
| `components/ui.md` | done | `src/pages/index.tsx`, `src/pages/_layout.tsx`, `src/components/audit-board.tsx`, `header.tsx`, `footer.tsx`, `src/lib/format.ts`, `DESIGN.md`, `src/styles.css` |
| `features/two-phase-audit.md` | done | `src/lib/audit.ts`, `src/lib/prompt.ts`, `README.md` measured runs |
| `features/report-quality.md` | done | `src/lib/prompt.ts`, `src/lib/recall.ts`, `src/lib/json-repair.ts`, `docs/example-report.json` |
| `development/testing.md` | done | `package.json`, `src/lib/*.test.ts`, `src/lib/fixtures/`, `.oxlintrc.json`, `.oxfmtrc.json`; commands executed in this run |
| `deployment/operations.md` | done | `package.json`, `.gitignore`, `README.md`, `scripts/scan.ts`, `src/lib/subq.ts` |
| `security/data-handling.md` | done | `src/lib/subq.ts`, `src/pages/_api/*.ts`, `src/lib/corpus.ts`, `.gitignore` |

## Omitted or summarized

- `video/`: a separate Remotion subproject with its own dependencies. It is
  summarized in `architecture/overview.md`; its scenes are not documented.
- `demo/*.mp4`, `public/images/favicon.png`: binary artifacts, referenced only.
- `docs/example-report*.json|md`: real recorded runs, used as fixtures and
  examples, not documented line by line.
- `.impeccable/`, `DESIGN.md`, `PRODUCT.md`: design-process artifacts, linked
  from `components/ui.md`.
- `samples/policies/`: documented through the recall ground truth in
  `features/report-quality.md`.

## Assumptions and pending evidence

- There is no CI/CD configuration in the repository; `deployment/operations.md`
  says so instead of inventing a pipeline.
- No deployment target is configured in the repo. The wiki describes the
  local-first usage the README documents, not a hosted setup.
- `pnpm test` and `pnpm lint` were executed in this run. The lint failure in
  `video/src/scenes/OutroScene.tsx` predates this documentation and is recorded,
  not fixed.
- Both `package-lock.json` and `pnpm-lock.yaml` exist; the README documents
  pnpm. The wiki states the fact without deciding which one should be removed.
