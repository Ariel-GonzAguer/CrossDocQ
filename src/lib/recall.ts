import type { Finding } from "./report-types.ts";

/**
 * A known inconsistency planted in the sample corpus.
 *
 * `anchors` are the lines a correct audit has to cite (within
 * {@link RECALL_LINE_TOLERANCE}) to count the defect as reported. They were
 * enumerated by reading `samples/policies/`, not from a model output, so the
 * check is independent of any particular run.
 */
export type PlantedDefect = {
  id: string;
  description: string;
  anchors: { doc: string; line: number }[];
};

/** Lines of slack when matching a citation to an anchor, same idea as citation verification. */
export const RECALL_LINE_TOLERANCE = 1;

export type RecallScore = {
  total: number;
  found: number;
  /** found / total, 1 when there is nothing to find. */
  recall: number;
  missed: string[];
};

/**
 * Compares a report against the planted defects of the sample corpus.
 *
 * A defect counts as found when at least one finding cites a line within
 * {@link RECALL_LINE_TOLERANCE} of one of its anchors in the same document.
 * It measures whether the audit surfaced the known problems, not whether it
 * described them the way a human would.
 *
 * @example
 * const report = JSON.parse(readFileSync("out/report.json", "utf8")).report;
 * const score = scoreRecall(report.findings);
 * console.log(`${score.found}/${score.total} planted defects reported`);
 */
export function scoreRecall(
  findings: Finding[],
  planted: PlantedDefect[] = PLANTED_DEFECTS,
): RecallScore {
  const missed: string[] = [];
  let found = 0;

  for (const defect of planted) {
    const hit = findings.some((finding) =>
      finding.citations.some((citation) =>
        defect.anchors.some(
          (anchor) =>
            citation.doc.toLowerCase() === anchor.doc.toLowerCase() &&
            Math.abs(citation.line - anchor.line) <= RECALL_LINE_TOLERANCE,
        ),
      ),
    );
    if (hit) found += 1;
    else missed.push(defect.id);
  }

  return {
    total: planted.length,
    found,
    recall: planted.length === 0 ? 1 : found / planted.length,
    missed,
  };
}

/** The inconsistencies deliberately planted in `samples/policies/`. */
export const PLANTED_DEFECTS: PlantedDefect[] = [
  {
    id: "backup-retention",
    description: "Backups are kept 35 days in section 4.3 and Appendix A but 90 days in section 6.",
    anchors: [
      { doc: "data-retention-policy.md", line: 34 },
      { doc: "data-retention-policy.md", line: 49 },
    ],
  },
  {
    id: "vendor-notification",
    description:
      "Vendors must report incidents within 72 hours per the policy but 24 hours per the addendum.",
    anchors: [
      { doc: "data-retention-policy.md", line: 69 },
      { doc: "vendor-security-addendum.md", line: 30 },
    ],
  },
  {
    id: "vendor-deletion",
    description:
      "Vendor data deletion is 30 days in the policy, 10 business days in the addendum, 90 days for backups.",
    anchors: [
      { doc: "data-retention-policy.md", line: 71 },
      { doc: "vendor-security-addendum.md", line: 54 },
    ],
  },
  {
    id: "access-log-retention",
    description:
      "Access logs are kept 30 days by the policy but vendor access logs 180 days by the addendum.",
    anchors: [
      { doc: "data-retention-policy.md", line: 32 },
      { doc: "vendor-security-addendum.md", line: 43 },
    ],
  },
  {
    id: "customer-notification",
    description:
      "Customer breach notification is 72 hours in the policy but 48 hours in the runbook.",
    anchors: [
      { doc: "data-retention-policy.md", line: 61 },
      { doc: "incident-response-runbook.md", line: 26 },
    ],
  },
  {
    id: "legal-review",
    description:
      "The handbook requires Legal and DPO approval of breach notices; the runbook waives it for P1.",
    anchors: [
      { doc: "employee-handbook-excerpt.md", line: 27 },
      { doc: "incident-response-runbook.md", line: 29 },
    ],
  },
  {
    id: "runbook-broken-xref",
    description:
      "The runbook points to Vendor Security Addendum section 9.3, which does not exist.",
    anchors: [
      { doc: "incident-response-runbook.md", line: 38 },
      { doc: "vendor-security-addendum.md", line: 59 },
    ],
  },
  {
    id: "break-glass-mfa",
    description:
      "The runbook says to disable MFA for break-glass; the handbook forbids disabling it.",
    anchors: [
      { doc: "incident-response-runbook.md", line: 47 },
      { doc: "employee-handbook-excerpt.md", line: 13 },
    ],
  },
  {
    id: "access-review-cadence",
    description:
      "Access reviews are quarterly in the policy but every six months in the handbook and runbook.",
    anchors: [
      { doc: "data-retention-policy.md", line: 54 },
      { doc: "employee-handbook-excerpt.md", line: 18 },
      { doc: "incident-response-runbook.md", line: 56 },
    ],
  },
  {
    id: "stale-policy-version",
    description:
      "The handbook references Data Retention Policy v4.1 while the corpus contains v4.2.",
    anchors: [
      { doc: "employee-handbook-excerpt.md", line: 37 },
      { doc: "data-retention-policy.md", line: 3 },
    ],
  },
  {
    id: "security-artifacts-retention",
    description: "The policy defines security artifacts but sets no retention period for them.",
    anchors: [
      { doc: "data-retention-policy.md", line: 23 },
      { doc: "incident-response-runbook.md", line: 34 },
    ],
  },
  {
    id: "addendum-bad-xref",
    description:
      "The addendum points to runbook section 5.2 for escalation, but 5.2 is break-glass.",
    anchors: [
      { doc: "vendor-security-addendum.md", line: 62 },
      { doc: "incident-response-runbook.md", line: 42 },
    ],
  },
  {
    id: "customer-data-term",
    description:
      "Customer Data is defined twice and the deletion clause uses the undefined term Customer Content.",
    anchors: [
      { doc: "data-retention-policy.md", line: 16 },
      { doc: "data-retention-policy.md", line: 36 },
    ],
  },
];
