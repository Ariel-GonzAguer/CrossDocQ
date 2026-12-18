# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary (competition)**: judges and visitors evaluating a Contextmaxxing Competition entry in the Document Intelligence category. They open the app once, with little patience, and must immediately understand what it does and why it needs long context.
- **Secondary (real use)**: developers, analysts and anyone who has to reconcile a set of documents that reference each other (policies, contracts, runbooks, specs), usually alone at a desk with a laptop.

<!-- inferred: the brief named the competition and the document-intelligence idea; the secondary audience is inferred from the tool's nature. -->

## Product Purpose

CrossDocQ audits an entire document set in one pass: it finds contradictions between documents, broken cross-references, orphan obligations, stale rules and missing definitions, and returns each finding with line-exact citations verified against the source. Success means a user drops a folder and gets findings they could not have found by reading each document separately.

## Positioning

Global consistency audit over the whole corpus in a single request to SubQ Savant. It is not a document chatbot and not per-document summarization: contradictions often live between distant documents that retrieval would never pair.

## Operating Context

- Documents arrive as a folder of text-based files (md, txt, csv, json, xml, html, log, yaml).
- The user runs it locally (`npm run dev`) or through the CLI (`npm run scan -- <folder>`).
- A demo is recorded and a public repo accompanies the X post for the competition.
- Needs a SUBQ_API_KEY in the environment; without it the UI must say so plainly.

## Capabilities and Constraints

- One request carries the entire corpus, line-numbered per document, up to ~9M chars (~2.25M tokens).
- The model returns strict JSON: summary + findings (severity, type, title, detail, citations).
- Every citation is verified against the source (doc exists, line in range, quote appears within ±2 lines); unverified citations are marked, never dropped or silently trusted.
- One automatic retry when the output is empty or unparsable.
- PDF (text layer, `unpdf`) and `.docx` (`mammoth`) are parsed; legacy binary `.doc` is not.
- Built with Waku (React 19) + Tailwind CSS, no database.

## Evidence on Hand

- Working app at `src/pages/index.tsx` + `src/pages/_api/audit.ts`.
- Sample corpus with planted inconsistencies at `samples/policies/`.
- Real audit runs produced 15 findings with 35/35 citations verified on the sample corpus.

## Product Principles

1. **Global over local**: never design a flow that only sees one document at a time.
2. **Evidence over prose**: every claim points to a document and a line, verified.
3. **One request**: the long-context mechanism is the product, not an implementation detail.
4. **Legible in one screen**: a visitor must understand the mechanism without reading docs.
5. **Honest limits**: unsupported formats, missing keys and unverified citations are stated plainly.

## Accessibility & Inclusion

- Dark UI with high-contrast text; interactive drop zone must be keyboard reachable (role=button, Enter/Space).
- No known additional requirements.
