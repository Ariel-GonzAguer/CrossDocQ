import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { parseReport } from "./prompt.ts";
import { PLANTED_DEFECTS, scoreRecall } from "./recall.ts";
import type { Finding } from "./report-types.ts";

const saved = JSON.parse(
  readFileSync(new URL("../../docs/example-report.json", import.meta.url), "utf8"),
) as { report: { findings: Finding[] } };

describe("scoreRecall", () => {
  it("the recorded sample run reports every planted defect", () => {
    const score = scoreRecall(saved.report.findings);
    assert.deepEqual(score.missed, []);
    assert.equal(score.found, PLANTED_DEFECTS.length);
    assert.equal(score.recall, 1);
  });

  it("lists a defect as missed when its finding is dropped", () => {
    const withoutFirst = saved.report.findings.slice(1);
    const score = scoreRecall(withoutFirst);
    assert.equal(score.found, score.total - 1);
    assert.ok(score.missed.includes("customer-notification"));
  });

  it("the severity cap drops the low finding, never a high or medium one", () => {
    const raw = JSON.stringify({
      summary: "s",
      findings: [...saved.report.findings].reverse(),
    });
    const parsed = parseReport(raw);
    assert.ok(parsed.report);
    assert.equal(parsed.findingsCapped, true);
    assert.equal(parsed.report!.findings.length, 12);

    const score = scoreRecall(parsed.report!.findings);
    assert.deepEqual(score.missed, ["customer-data-term"]);
    assert.ok(parsed.report!.findings.every((f) => f.severity !== "low"));
  });
});
