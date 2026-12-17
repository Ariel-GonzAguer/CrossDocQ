import type { CorpusDoc } from './corpus.ts';
import {
  SYSTEM_PROMPT,
  buildUserPrompt,
  parseReport,
  verifyCitations,
} from './prompt.ts';
import type { AuditReport, ChatUsage } from './report-types.ts';
import { chat, type ChatMessage } from './subq.ts';

import type { AuditMeta } from './report-types.ts';

export type { AuditMeta };

export type AuditOutcome =
  | { ok: true; report: AuditReport; meta: AuditMeta }
  | { ok: false; error: string; raw: string; attempts: number };

export type RetryPlan = {
  reasoningEffort?: string;
  extraInstruction: string;
};

/**
 * Decides how the next attempt differs from the failed one. When the model
 * burned the whole budget on internal reasoning and emitted nothing, retrying
 * with the same settings just wastes another long request: the retry lowers
 * the reasoning effort and asks for a terser report.
 */
export function planRetry(input: {
  finishReason: string | null;
  contentLength: number;
  currentEffort?: string;
}): RetryPlan {
  const burnedOnReasoning =
    input.finishReason === 'length' && input.contentLength === 0;
  if (burnedOnReasoning && input.currentEffort !== 'low') {
    return {
      reasoningEffort: 'low',
      extraInstruction:
        'The previous attempt exhausted its whole output budget on internal reasoning. ' +
        'This time be terse: at most 10 findings, short fields, and answer with the JSON object only.',
    };
  }
  return {
    extraInstruction:
      'Your previous answer was empty or not valid JSON. Reply with ONLY the JSON object ' +
      'matching the requested schema, no markdown fence, no commentary.',
  };
}

/** Actionable text for the most common failure: the reasoning budget. */
export function explainFailure(error: string): string {
  if (!/finish_reason: length/.test(error)) return error;
  return (
    `${error}\n` +
    'The model spent the entire output budget before writing the report. What helps: ' +
    'run with SUBQ_REASONING_EFFORT=low, or audit a smaller subset (for a repo: docs/ + README.md ' +
    'instead of the whole tree). What does not help: raising SUBQ_MAX_TOKENS above 32k, because ' +
    'the model stops at 32k output tokens anyway.'
  );
}

/**
 * Runs the audit over an already-assembled corpus, with one automatic retry
 * that changes strategy when the first attempt fails.
 */
export async function runAudit(
  corpus: { text: string; docs: AuditMeta['docs']; chars: number; approxTokens: number },
  docs: CorpusDoc[],
  options: { instruction?: string; maxAttempts?: number } = {},
): Promise<AuditOutcome> {
  const started = Date.now();
  const maxAttempts = options.maxAttempts ?? 2;
  const messages: ChatMessage[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: buildUserPrompt(corpus.text, options.instruction) },
  ];

  let lastRaw = '';
  let lastError = 'unknown error';
  let usage: ChatUsage = null;
  let model = '';
  let attempts = 0;
  let reasoningEffort: string | undefined =
    process.env.SUBQ_REASONING_EFFORT || undefined;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    attempts = attempt;
    const result = await chat(messages, {
      maxTokens: 32_000,
      ...(reasoningEffort ? { reasoningEffort } : {}),
    });
    model = result.model;
    usage = result.usage;

    const parsed = parseReport(result.content);
    if (parsed.report) {
      const checked = verifyCitations(parsed.report, docs);
      return {
        ok: true,
        report: checked.report,
        meta: {
          model,
          docs: corpus.docs,
          chars: corpus.chars,
          approxInputTokens: corpus.approxTokens,
          usage,
          elapsedMs: Date.now() - started,
          attempts,
          citationCheck: checked.stats,
          ...(parsed.truncated ? { truncated: true } : {}),
        },
      };
    }

    lastRaw = result.content;
    lastError = parsed.error ?? 'unparsable output';
    lastError +=
      ` (finish_reason: ${result.finishReason ?? 'none'}, ` +
      `${result.content.length} chars, ${result.reasoningChars} reasoning chars)`;

    if (attempt < maxAttempts) {
      const plan = planRetry({
        finishReason: result.finishReason,
        contentLength: result.content.length,
        ...(reasoningEffort ? { currentEffort: reasoningEffort } : {}),
      });
      if (plan.reasoningEffort) reasoningEffort = plan.reasoningEffort;
      messages.push({ role: 'assistant', content: result.content || '(empty)' });
      messages.push({ role: 'user', content: plan.extraInstruction });
    }
  }

  return { ok: false, error: explainFailure(lastError), raw: lastRaw, attempts };
}
