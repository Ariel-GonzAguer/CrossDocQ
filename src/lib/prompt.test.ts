import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CorpusTooLargeError, assembleCorpus, docFromText } from "./corpus.ts";
import {
  MAX_FINDINGS,
  MAX_TRIAGE_CANDIDATES,
  parseReport,
  parseTriage,
  verifyCitations,
} from "./prompt.ts";

const VALID = JSON.stringify({
  summary: "The corpus is inconsistent.",
  findings: [
    {
      severity: "high",
      type: "contradiction",
      title: "Backup retention is 35 and 90 days",
      detail: "Section 4.3 and section 6 disagree.",
      citations: [
        { doc: "policy.md", line: 3, quote: "Backups are retained for 35 days" },
        { doc: "policy.md", line: 9, quote: "kept for 90 days" },
      ],
    },
  ],
});

describe("assembleCorpus", () => {
  it("numbers lines per document and keeps document headers", () => {
    const corpus = assembleCorpus([
      docFromText("a.md", "first\nsecond"),
      docFromText("b.md", "other"),
    ]);
    assert.match(corpus.text, /DOCUMENT 1: "a\.md" \(2 lines\)/);
    assert.match(corpus.text, /\n1\| first\n2\| second/);
    assert.match(corpus.text, /DOCUMENT 2: "b\.md" \(1 lines\)/);
    assert.equal(corpus.docs.length, 2);
  });

  it("refuses a corpus over the context guard", () => {
    const huge = "x".repeat(9_000_001);
    assert.throws(() => assembleCorpus([docFromText("big.txt", huge)]), CorpusTooLargeError);
  });
});

describe("parseReport", () => {
  it("parses a plain JSON report", () => {
    const { report, error } = parseReport(VALID);
    assert.equal(error, undefined);
    assert.equal(report?.findings.length, 1);
    assert.equal(report?.findings[0]?.severity, "high");
  });

  it("strips a markdown fence", () => {
    const { report } = parseReport("```json\n" + VALID + "\n```");
    assert.equal(report?.findings.length, 1);
  });

  it("recovers complete findings from a truncated answer", () => {
    const cut = VALID.slice(0, VALID.indexOf('"line":9') + 4);
    const { report, truncated } = parseReport(cut);
    assert.equal(truncated, true);
    assert.equal(report?.findings.length, 1);
    assert.equal(report?.findings[0]?.title, "Backup retention is 35 and 90 days");
  });

  it("rejects an answer with no JSON", () => {
    const { report, error } = parseReport("I could not audit this.");
    assert.equal(report, null);
    assert.ok(error);
  });

  it("coerces an unknown severity to medium and drops findings without title", () => {
    const raw = JSON.stringify({
      summary: "",
      findings: [
        { severity: "catastrophic", title: "Kept", citations: [] },
        { severity: "high", citations: [] },
      ],
    });
    const { report } = parseReport(raw);
    assert.equal(report?.findings.length, 1);
    assert.equal(report?.findings[0]?.severity, "medium");
  });
});

describe("verifyCitations", () => {
  const docs = [
    docFromText(
      "policy.md",
      [
        "line one",
        "line two",
        "Backups are retained for 35 days",
        "line four",
        "line five",
        "line six",
        "line seven",
        "line eight",
        "kept for 90 days",
      ].join("\n"),
    ),
  ];

  it("verifies a quote on the cited line and within two lines", () => {
    const { report } = parseReport(VALID);
    assert.ok(report);
    const checked = verifyCitations(report, docs);
    assert.deepEqual(checked.stats, { total: 2, verified: 2, unverified: 0 });
  });

  it("marks a quote that is not near the cited line", () => {
    const { report } = parseReport(
      JSON.stringify({
        summary: "",
        findings: [
          {
            severity: "low",
            title: "wrong line",
            citations: [{ doc: "policy.md", line: 1, quote: "kept for 90 days" }],
          },
        ],
      }),
    );
    assert.ok(report);
    const checked = verifyCitations(report, docs);
    assert.equal(checked.stats.unverified, 1);
    assert.equal(checked.report.findings[0]?.citations[0]?.verified, false);
  });

  it("marks a citation to a document that is not in the corpus", () => {
    const { report } = parseReport(
      JSON.stringify({
        summary: "",
        findings: [
          {
            severity: "low",
            title: "ghost doc",
            citations: [{ doc: "ghost.md", line: 1, quote: "anything" }],
          },
        ],
      }),
    );
    assert.ok(report);
    const checked = verifyCitations(report, docs);
    assert.equal(checked.stats.verified, 0);
    assert.equal(checked.stats.total, 1);
  });
});

describe("reportToMarkdown", () => {
  it("shows API token usage when present", async () => {
    const { reportToMarkdown } = await import("./prompt.ts");
    const { report } = parseReport(VALID);
    assert.ok(report);
    const md = reportToMarkdown(report, {
      docs: [{ name: "policy.md", lines: 9 }],
      model: "subq-savant-1.4",
      usage: { promptTokens: 1234, completionTokens: 567 },
      elapsedMs: 12_300,
      attempts: 1,
      citationCheck: { total: 2, verified: 2, unverified: 0 },
    });
    assert.match(md, /Tokens: 1,234 in \/ 567 out/);
    assert.match(md, /Elapsed: 12\.3s/);
  });

  it("falls back to the estimated input when the API reports no usage", async () => {
    const { reportToMarkdown } = await import("./prompt.ts");
    const { report } = parseReport(VALID);
    assert.ok(report);
    const md = reportToMarkdown(report, {
      docs: [{ name: "policy.md", lines: 9 }],
      model: "subq-savant-1.4",
      approxInputTokens: 2000,
    });
    assert.match(md, /Tokens: ~2,000 in \/ n\/a out \(input estimated from characters\)/);
  });
});

describe("parseTriage", () => {
  it("parses candidates and drops empty ones", async () => {
    const { parseTriage } = await import("./prompt.ts");
    const raw = JSON.stringify({
      candidatos: [
        { id: 1, tipo: "contradiction", resumen: "port differs", docs: ["a.md"], lineas: [3, 9] },
        { id: 2, resumen: "" },
      ],
    });
    const { candidates, error } = parseTriage(raw);
    assert.equal(error, undefined);
    assert.equal(candidates?.length, 1);
    assert.equal(candidates?.[0]?.resumen, "port differs");
  });

  it("recovers a truncated triage list", async () => {
    const { parseTriage } = await import("./prompt.ts");
    const raw =
      '{"candidatos":[{"id":1,"resumen":"a","docs":["x.md"],"lineas":[1]},{"id":2,"resumen":"b';
    const { candidates } = parseTriage(raw);
    assert.equal(candidates?.length, 1);
  });

  it("rejects prose", async () => {
    const { parseTriage } = await import("./prompt.ts");
    const { candidates, error } = parseTriage("no candidates here");
    assert.equal(candidates, null);
    assert.ok(error);
  });
});

describe("output caps", () => {
  const finding = (n: number) => ({
    severity: "medium",
    type: "contradiction",
    title: `Finding ${n}`,
    detail: "d",
    citations: [{ doc: "policy.md", line: 3, quote: "Backups are retained for 35 days" }],
  });

  it("caps findings at MAX_FINDINGS and flags it", () => {
    const raw = JSON.stringify({
      summary: "s",
      findings: Array.from({ length: MAX_FINDINGS + 5 }, (_, i) => finding(i + 1)),
    });
    const parsed = parseReport(raw);
    assert.ok(parsed.report);
    assert.equal(parsed.report!.findings.length, MAX_FINDINGS);
    assert.equal(parsed.findingsCapped, true);
  });

  it("keeps the most severe findings when the model returns more than the cap", () => {
    const raw = JSON.stringify({
      summary: "s",
      findings: [
        { ...finding(1), severity: "low", title: "Low first" },
        ...Array.from({ length: MAX_FINDINGS }, (_, i) => ({
          ...finding(i + 2),
          severity: "high",
        })),
        { ...finding(MAX_FINDINGS + 2), severity: "medium", title: "Medium last" },
      ],
    });
    const parsed = parseReport(raw);
    assert.ok(parsed.report);
    assert.equal(parsed.findingsCapped, true);
    assert.equal(parsed.report!.findings.length, MAX_FINDINGS);
    assert.ok(parsed.report!.findings.every((f) => f.severity === "high"));
    assert.ok(!parsed.report!.findings.some((f) => f.title === "Low first"));
  });

  it("does not flag the cap when the model stayed within it", () => {
    const raw = JSON.stringify({ summary: "s", findings: [finding(1)] });
    const parsed = parseReport(raw);
    assert.equal(parsed.findingsCapped, undefined);
  });

  it("caps triage candidates at MAX_TRIAGE_CANDIDATES", () => {
    const raw = JSON.stringify({
      candidatos: Array.from({ length: MAX_TRIAGE_CANDIDATES + 4 }, (_, i) => ({
        id: i + 1,
        tipo: "contradiction",
        resumen: `candidate ${i + 1}`,
        docs: ["a.md"],
        lineas: [1],
      })),
    });
    const parsed = parseTriage(raw);
    assert.ok(parsed.candidates);
    assert.equal(parsed.candidates!.length, MAX_TRIAGE_CANDIDATES);
  });
});
