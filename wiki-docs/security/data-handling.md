# Data handling and security

This page records what the code does with documents and credentials. It is not
a threat model of a hosted service, because the project is built as a local,
single-user tool.

## The API key

- Read only from `process.env.SUBQ_API_KEY` in
  [`src/lib/subq.ts`](../../src/lib/subq.ts).
- Sent as a bearer header to the configured base URL. Never written to disk,
  never logged, never included in a response.
- `/health` returns `hasKey`, the model and the base URL, not the key.
- The UI disables the audit action when the server has no key.
- [`.gitignore`](../../.gitignore) excludes `.env*` and `*.pem`.

## What leaves the machine

The entire corpus, the optional focus instruction and the prompts are sent to
the SubQ API (`https://api.subq.ai/v1` by default) over HTTPS. That is the
product: one long-context request. Documents are therefore handled under the
SubQ API terms and the user's agreement with Subquadratic.

Locally:

- The web app keeps uploads in memory for the request. There is no database and
  no server-side persistence.
- The browser keeps the queue and the report in React state.
- The CLI writes `out/report.md` and `out/report.json`; `out/` is gitignored.
- Reports quote source text verbatim, so downloading or sharing a report shares
  parts of the documents.

## Endpoint exposure

`/audit`, `/health`, `/sample` and `/example` have no authentication,
authorization, CSRF protection or rate limiting in the code. On localhost that
is a deliberate simplification. If the app is ever exposed publicly, anyone who
can reach `/audit` can spend the server's API key, and `/sample` and `/example`
read files from the deployment working directory. Put it behind a proxy with
access control first.

## Input handling

- File types are allowlisted by extension or MIME type; unsupported files
  return 415.
- Raw uploads are capped at 25 MB and the assembled corpus at 9M characters.
- PDF text is extracted with `unpdf`, DOCX with `mammoth`. Both are third-party
  parsers, so their own vulnerabilities are part of the supply chain.
- Document text is placed in the user message with line numbers. It is treated
  as data by the prompt, but it is untrusted input: a document can contain
  instructions aimed at the model (prompt injection). The app gives the model no
  tools and takes no actions from its output, so the blast radius is the content
  of the report, which is displayed and downloadable, not executed.
- Citation verification checks that quotes exist near the cited lines. It does
  not validate the model's interpretation.

## Dependencies

Runtime dependencies: `waku`, `react`, `react-dom`,
`react-server-dom-webpack`, `hono`, `mammoth`, `unpdf`. Development: `oxlint`,
`oxfmt`, `typescript`, Tailwind, Vite and Babel plugins. Versions are in
[`package.json`](../../package.json).

## References

- [`src/lib/subq.ts`](../../src/lib/subq.ts)
- [`src/pages/_api/audit.ts`](../../src/pages/_api/audit.ts)
- [`src/pages/_api/health.ts`](../../src/pages/_api/health.ts)
- [`src/lib/corpus.ts`](../../src/lib/corpus.ts)
- [`.gitignore`](../../.gitignore)
