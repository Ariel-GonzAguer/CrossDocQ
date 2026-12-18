import type { CorpusDoc } from "./corpus.ts";
import { formatCount } from "./format.ts";
import { repairTruncatedJson } from "./json-repair.ts";

import type { AuditReport, ChatUsage, CitationCheck, Finding, Severity } from "./report-types.ts";

export type { AuditReport, ChatUsage, CitationCheck, Finding, Severity };

export const SYSTEM_PROMPT = `You are CrossDocQ, a meticulous cross-document auditor.

You receive a CORPUS: several documents concatenated into one context. Each document has a header line like:
===== DOCUMENT 3: "contract.md" (412 lines) =====
and every line is prefixed with its 1-based line number and a pipe:
412| text of line 412

Your job is a GLOBAL consistency audit across the WHOLE corpus, not a summary and not a Q&A. Look for:
- contradiction: two documents (or distant sections) state incompatible facts, numbers, deadlines, obligations or definitions.
- cross-reference: a document points to a section, annex, policy or clause that does not exist, has a different number, or was superseded.
- orphan: a rule, obligation or exception that exists in one document but is never referenced or is left without owner.
- stale: an outdated value, date, version or instruction that conflicts with a newer revision in the corpus.
- missing: something the corpus itself promises or requires but never defines.
- risk: ambiguity that could cause a wrong operational or legal decision.

Hard rules:
1. Cite ONLY lines that exist in the corpus, using the exact document name from its header and the exact line number.
2. The quote must be copied verbatim from that line (or the surrounding 1-2 lines). Never paraphrase a quote.
3. A finding must be supported by evidence in the corpus. Do not speculate about documents that are not present.
4. Two findings that share the same root cause should be merged into one.
5. Severity: high = wrong decisions, legal/financial exposure or broken process; medium = inconsistency that will confuse or mislead; low = cosmetic or documentary.
6. If the corpus is consistent, return an empty findings array. Never invent problems.
7. Report at most 12 findings, most severe first. Stop analyzing once you have 12 solid findings: do not enumerate every possible issue, and keep each detail field to 1-2 sentences with at most 3 citations.

Respond with STRICT JSON only, no markdown fence, matching:
{
  "summary": "2-5 sentences: what the corpus is and its overall consistency",
  "findings": [
    {
      "severity": "high" | "medium" | "low",
      "type": "contradiction" | "cross-reference" | "orphan" | "stale" | "missing" | "risk",
      "title": "short, specific title",
      "detail": "what conflicts with what, and why it matters",
      "citations": [
        { "doc": "exact document name", "line": 123, "quote": "verbatim text" }
      ]
    }
  ]
}`;

export function buildUserPrompt(corpusText: string, instruction?: string): string {
  const focus = instruction?.trim();
  return `${corpusText}

===== END OF CORPUS =====

${focus ? `The user asks you to focus on: ${focus}\n\n` : ""}Audit the whole corpus now and return the JSON report.`;
}

function extractJson(raw: string): string | null {
  const cleaned = raw
    .replace(/^\uFEFF/, "")
    .replace(/```(?:json)?/gi, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  return cleaned.slice(start, end + 1);
}

const SEVERITIES: Severity[] = ["high", "medium", "low"];

/** Rank used to order findings before the cap is applied. */
const SEVERITY_RANK: Record<Severity, number> = { high: 0, medium: 1, low: 2 };

/** Hard caps enforced while parsing, so prompt and code cannot drift apart. */
export const MAX_FINDINGS = 12;
export const MAX_TRIAGE_CANDIDATES = 8;

export function parseReport(raw: string): {
  report: AuditReport | null;
  error?: string;
  truncated?: boolean;
  findingsCapped?: boolean;
} {
  const json = extractJson(raw);
  if (!json) return { report: null, error: "No JSON object found in the model output." };

  let data: unknown;
  let truncated = false;
  try {
    data = JSON.parse(json);
  } catch (error) {
    data = repairTruncatedJson(json);
    if (!data) {
      return {
        report: null,
        error: `Invalid JSON: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
    truncated = true;
  }

  if (!data || typeof data !== "object") {
    return { report: null, error: "The JSON root is not an object." };
  }

  const root = data as Record<string, unknown>;
  const summary = typeof root.summary === "string" ? root.summary : "";
  const rawFindings = Array.isArray(root.findings) ? root.findings : [];

  const findings: Finding[] = [];
  for (const item of rawFindings) {
    if (!item || typeof item !== "object") continue;
    const f = item as Record<string, unknown>;
    const title = typeof f.title === "string" ? f.title.trim() : "";
    if (!title) continue;
    const severity = SEVERITIES.includes(f.severity as Severity)
      ? (f.severity as Severity)
      : "medium";
    const citations = Array.isArray(f.citations)
      ? f.citations
          .filter((c): c is Record<string, unknown> => Boolean(c) && typeof c === "object")
          .map((c) => ({
            doc: typeof c.doc === "string" ? c.doc : "",
            line: typeof c.line === "number" ? c.line : Number(c.line) || 0,
            quote: typeof c.quote === "string" ? c.quote : "",
          }))
          .filter((c) => c.doc && c.line > 0)
      : [];

    findings.push({
      severity,
      type: typeof f.type === "string" ? f.type : "other",
      title,
      detail: typeof f.detail === "string" ? f.detail : "",
      citations,
    });
  }

  // The prompt asks for most severe first, but the cap must not depend on the
  // model obeying it: sort before slicing so a low finding can never displace a
  // high one. The sort is stable, so the model's order survives within a level.
  findings.sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
  const findingsCapped = findings.length > MAX_FINDINGS;
  const report: AuditReport = {
    summary,
    findings: findings.slice(0, MAX_FINDINGS),
  };

  return {
    report,
    truncated,
    ...(findingsCapped ? { findingsCapped: true } : {}),
  };
}

function normalizeForMatch(value: string): string {
  return value
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Checks every citation against the source corpus: the document must exist,
 * the line must be in range, and the quote must appear on that line or within
 * the 2 surrounding lines. Unverifiable citations are marked, not deleted.
 */
export function verifyCitations(
  report: AuditReport,
  docs: CorpusDoc[],
): { report: AuditReport; stats: CitationCheck } {
  const byName = new Map<string, CorpusDoc>();
  for (const doc of docs) {
    byName.set(doc.name, doc);
    byName.set(doc.name.toLowerCase(), doc);
  }

  let total = 0;
  let verified = 0;

  const findings = report.findings.map((finding) => ({
    ...finding,
    citations: finding.citations.map((citation) => {
      total += 1;
      const doc = byName.get(citation.doc) ?? byName.get(citation.doc.toLowerCase());
      let ok = false;
      if (doc) {
        const lines = doc.text.split("\n");
        if (citation.line >= 1 && citation.line <= lines.length) {
          const from = Math.max(1, citation.line - 2);
          const to = Math.min(lines.length, citation.line + 2);
          const window = normalizeForMatch(lines.slice(from - 1, to).join(" "));
          const quote = normalizeForMatch(citation.quote);
          ok = quote.length > 0 && window.includes(quote);
        }
      }
      if (ok) verified += 1;
      return { ...citation, verified: ok };
    }),
  }));

  return {
    report: { ...report, findings },
    stats: { total, verified, unverified: total - verified },
  };
}

export type ReportMeta = {
  docs: { name: string; lines: number }[];
  model: string;
  usage?: ChatUsage;
  approxInputTokens?: number;
  elapsedMs?: number;
  attempts?: number;
  citationCheck?: CitationCheck;
  truncated?: boolean;
  reasoningChars?: number;
  findingsCapped?: boolean;
};

export function reportToMarkdown(report: AuditReport, meta: ReportMeta): string {
  const lines: string[] = [];
  const promptTokens = meta.usage?.promptTokens;
  const completionTokens = meta.usage?.completionTokens;
  const inputTokens =
    promptTokens !== undefined
      ? formatCount(promptTokens)
      : meta.approxInputTokens !== undefined
        ? `~${formatCount(meta.approxInputTokens)}`
        : "n/a";
  const outputTokens = completionTokens !== undefined ? formatCount(completionTokens) : "n/a";

  lines.push("# CrossDocQ report", "");
  lines.push(`Model: \`${meta.model}\``);
  lines.push(
    `Documents: ${meta.docs.length} (${formatCount(meta.docs.reduce((n, d) => n + d.lines, 0))} lines)`,
  );
  lines.push(`Findings: ${report.findings.length}`);
  lines.push(
    `Tokens: ${inputTokens} in / ${outputTokens} out` +
      (promptTokens === undefined && meta.approxInputTokens !== undefined
        ? " (input estimated from characters)"
        : ""),
  );
  if (meta.reasoningChars !== undefined) {
    lines.push(`Reasoning (final attempt): ${formatCount(meta.reasoningChars)} chars`);
  }
  if (meta.elapsedMs !== undefined) {
    lines.push(`Elapsed: ${(meta.elapsedMs / 1000).toFixed(1)}s`);
  }
  if (meta.attempts !== undefined) {
    lines.push(`Attempts: ${meta.attempts}`);
  }
  if (meta.citationCheck) {
    lines.push(`Citations verified: ${meta.citationCheck.verified}/${meta.citationCheck.total}`);
  }
  if (meta.truncated) {
    lines.push("Note: the answer reached the output budget; the report is partial.");
  }
  if (meta.findingsCapped) {
    lines.push(
      `Note: the model listed more than ${MAX_FINDINGS} findings; ` +
        `the report keeps the first ${MAX_FINDINGS}.`,
    );
  }
  lines.push("");
  lines.push("## Summary", "", report.summary || "(no summary)", "");

  const order: Severity[] = ["high", "medium", "low"];
  for (const severity of order) {
    const group = report.findings.filter((f) => f.severity === severity);
    if (group.length === 0) continue;
    lines.push(`## ${severity.toUpperCase()} (${group.length})`, "");
    for (const finding of group) {
      lines.push(`### ${finding.title}`, "");
      lines.push(`Type: \`${finding.type}\``, "");
      if (finding.detail) lines.push(finding.detail, "");
      for (const citation of finding.citations) {
        const mark = citation.verified === false ? "⚠ unverified" : "✓";
        lines.push(`- ${mark} \`${citation.doc}:${citation.line}\` — "${citation.quote}"`);
      }
      lines.push("");
    }
  }
  return lines.join("\n");
}

/* ── Two-phase audit: a cheap triage first, then one bounded detail pass ── */

export type TriageCandidate = {
  id: number;
  tipo: string;
  resumen: string;
  docs: string[];
  lineas: number[];
};

export const TRIAGE_PROMPT = `You are CrossDocQ in TRIAGE mode.

You receive a CORPUS: several documents concatenated into one context, each with a header and line-numbered content:
===== DOCUMENT 3: "contract.md" (412 lines) =====
412| text of line 412

Your job is NOT to write a report. List the most promising cross-document inconsistencies, briefly, so a second pass can verify them:
- contradiction: incompatible facts, numbers, deadlines, obligations or definitions.
- cross-reference: a pointer to a section, annex or policy that does not exist, has another number, or was superseded.
- orphan / stale / missing / risk, as defined by the audit rules.

Hard rules:
1. At most 8 candidates, most promising first.
2. Each candidate: one line, terse, naming the documents and line numbers involved. No long reasoning, no quotes.
3. Only candidates you could support with evidence in the corpus. Never invent.
4. Do not explain the corpus, do not summarize it, and stop as soon as you have 8 candidates.
5. Do not analyze in depth before answering: skim, list, and keep your whole answer short.

Respond with STRICT JSON only, no markdown:
{ "candidatos": [ { "id": 1, "tipo": "contradiction", "resumen": "one line", "docs": ["a.md"], "lineas": [12, 40] } ] }`;

export function buildTriageUserPrompt(corpusText: string, instruction?: string): string {
  const focus = instruction?.trim();
  return `${corpusText}

===== END OF CORPUS =====

${focus ? `The user asks you to focus on: ${focus}\n\n` : ""}List the candidates now and return the JSON.`;
}

export function buildDetailUserPrompt(
  corpusText: string,
  candidates: TriageCandidate[],
  instruction?: string,
): string {
  const focus = instruction?.trim();
  return `${corpusText}

===== END OF CORPUS =====

${focus ? `The user asks you to focus on: ${focus}\n\n` : ""}A triage pass over this same corpus proposed these candidates:
${JSON.stringify(candidates)}

Verify each candidate against the corpus and return the final report JSON with the findings that hold. Drop the false positives. Cite exact document names and line numbers, verbatim quotes. At most one finding per candidate, detail in 1-2 sentences, at most 3 citations each.`;
}

export function parseTriage(raw: string): { candidates: TriageCandidate[] | null; error?: string } {
  const json = extractJson(raw);
  if (!json) return { candidates: null, error: "No JSON object found in the triage output." };
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch (error) {
    data = repairTruncatedJson(json);
    if (!data) {
      return {
        candidates: null,
        error: `Invalid triage JSON: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }
  if (!data || typeof data !== "object") {
    return { candidates: null, error: "The triage JSON root is not an object." };
  }
  const list = (data as Record<string, unknown>).candidatos;
  if (!Array.isArray(list)) return { candidates: [] };
  const candidates: TriageCandidate[] = [];
  for (const [index, item] of list.entries()) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const resumen = typeof record.resumen === "string" ? record.resumen.trim() : "";
    if (!resumen) continue;
    candidates.push({
      id: Number(record.id) || index + 1,
      tipo: typeof record.tipo === "string" ? record.tipo : "other",
      resumen,
      docs: Array.isArray(record.docs) ? record.docs.map(String) : [],
      lineas: Array.isArray(record.lineas)
        ? record.lineas.map(Number).filter((n) => Number.isFinite(n) && n > 0)
        : [],
    });
  }
  return { candidates: candidates.slice(0, MAX_TRIAGE_CANDIDATES) };
}
