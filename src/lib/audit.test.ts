import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { explainFailure, planRetry } from "./audit.ts";

describe("planRetry", () => {
  it("lowers the reasoning effort when the budget was burned on reasoning", () => {
    const plan = planRetry({ finishReason: "length", contentLength: 0 });
    assert.equal(plan.reasoningEffort, "minimal");
    assert.match(plan.extraInstruction, /terse/);
  });

  it("does not lower it twice", () => {
    const plan = planRetry({
      finishReason: "length",
      contentLength: 0,
      currentEffort: "minimal",
    });
    assert.equal(plan.reasoningEffort, undefined);
  });

  it("keeps settings when the failure was unparsable content", () => {
    const plan = planRetry({ finishReason: "stop", contentLength: 1200 });
    assert.equal(plan.reasoningEffort, undefined);
    assert.match(plan.extraInstruction, /ONLY the JSON/);
  });
});

describe("explainFailure", () => {
  it("adds actionable advice for a length failure", () => {
    const text = explainFailure(
      "No JSON object found. (finish_reason: length, 0 chars, 149982 reasoning chars)",
    );
    assert.match(text, /SUBQ_REASONING_EFFORT=minimal/);
    assert.match(text, /32k/);
  });

  it("passes other errors through", () => {
    assert.equal(explainFailure("Network error"), "Network error");
  });
});
