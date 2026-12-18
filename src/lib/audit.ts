import type { CorpusDoc } from './corpus.ts';
import {
  SYSTEM_PROMPT,
  TRIAGE_PROMPT,
  buildDetailUserPrompt,
  buildTriageUserPrompt,
  buildUserPrompt,
  parseReport,
  parseTriage,
  verifyCitations,
} from './prompt.ts';
import type { AuditReport, ChatUsage } from './report-types.ts';
import { chat, type ChatMessage } from './subq.ts';

import type { AuditMeta } from './report-types.ts';

export type { AuditMeta };

export type AuditMode = 'auto' | 'single' | 'two-phase';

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
  if (burnedOnReasoning && input.currentEffort !== 'minimal') {
    return {
      reasoningEffort: 'minimal',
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
    'run with SUBQ_REASONING_EFFORT=minimal, or audit a smaller subset (for a repo: docs/ + README.md ' +
    'instead of the whole tree). What does not help: raising SUBQ_MAX_TOKENS above 32k, because ' +
    'the model stops at 32k output tokens anyway.'
  );
}

function describeFailure(error: string | undefined, finishReason: string | null, contentLength: number, reasoningChars: number): string {
  const base = error ?? 'unparsable output';
  return (
    `${base} (finish_reason: ${finishReason ?? 'none'}, ` +
    `${contentLength} chars, ${reasoningChars} reasoning chars)`
  );
}

function burnedOnReasoning(finishReason: string | null, contentLength: number): boolean {
  return finishReason === 'length' && contentLength === 0;
}

type Corpus = {
  text: string;
  docs: AuditMeta['docs'];
  chars: number;
  approxTokens: number;
};

type Deps = {
  started: number;
  instruction?: string;
  reasoningEffort?: string;
};

/**
 * Runs the audit over an already-assembled corpus.
 *
 * `auto` (default): one compact single-pass attempt; if the model burns the
 * output budget on reasoning, switch to a two-phase audit (cheap triage, then a
 * bounded detail pass) instead of repeating the same request.
 */
export async function runAudit(
  corpus: Corpus,
  docs: CorpusDoc[],
  options: { instruction?: string; maxAttempts?: number; mode?: AuditMode } = {},
): Promise<AuditOutcome> {
  const started = Date.now();
  const mode = options.mode ?? 'auto';
  // Higher efforts burn the 32k output budget on internal reasoning and can
  // return zero content (measured 2026-12-16/17: finish_reason length with 0
  // chars at the default effort, a normal report at minimal). Minimal is the
  // default everywhere; override with SUBQ_REASONING_EFFORT.
  const reasoningEffort = process.env.SUBQ_REASONING_EFFORT || 'minimal';
  const deps: Deps = {
    started,
    ...(options.instruction ? { instruction: options.instruction } : {}),
    ...(reasoningEffort ? { reasoningEffort } : {}),
  };

  if (mode === 'two-phase') {
    return runTwoPhase(corpus, docs, deps);
  }

  const single = await runSinglePass(corpus, docs, deps, mode === 'auto' ? 1 : (options.maxAttempts ?? 2));
  if (single.ok || mode === 'single') return single;

  if (/finish_reason: length/.test(single.error)) {
    const two = await runTwoPhase(corpus, docs, deps);
    if (two.ok) return two;
    return {
      ok: false,
      error: `${single.error} | two-phase also failed: ${two.error}`,
      raw: two.raw || single.raw,
      attempts: single.attempts + two.attempts,
    };
  }
  return single;
}

async function runSinglePass(
  corpus: Corpus,
  docs: CorpusDoc[],
  deps: Deps,
  maxAttempts: number,
): Promise<AuditOutcome> {
  const messages: ChatMessage[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: buildUserPrompt(corpus.text, deps.instruction) },
  ];

  let lastRaw = '';
  let lastError = 'unknown error';
  let usage: ChatUsage = null;
  let model = '';
  let attempts = 0;
  let reasoningEffort = deps.reasoningEffort;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    attempts = attempt;
    // maxTokens is left to chat(): SUBQ_MAX_TOKENS (default 32k).
    const result = await chat(messages, {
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
          elapsedMs: Date.now() - deps.started,
          attempts,
          citationCheck: checked.stats,
          mode: 'single',
          reasoningChars: result.reasoningChars,
          ...(parsed.truncated ? { truncated: true } : {}),
          ...(parsed.findingsCapped ? { findingsCapped: true } : {}),
        },
      };
    }

    lastRaw = result.content;
    lastError = describeFailure(
      parsed.error,
      result.finishReason,
      result.content.length,
      result.reasoningChars,
    );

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

/**
 * Two-phase audit: a short triage list (small output, low effort) and then one
 * detail pass that only has to verify those candidates. Each phase still sends
 * the whole corpus, so the long-context mechanism is unchanged. Each phase
 * gets one terse retry when its answer comes back empty or unparsable.
 */
async function runTwoPhase(
  corpus: Corpus,
  docs: CorpusDoc[],
  deps: Deps,
): Promise<AuditOutcome> {
  const effort = deps.reasoningEffort ?? 'minimal';
  let attempts = 0;

  /* Phase 1: triage. Tiny output; one terse retry when it fails. */
  const triageMessages: ChatMessage[] = [
    { role: 'system', content: TRIAGE_PROMPT },
    { role: 'user', content: buildTriageUserPrompt(corpus.text, deps.instruction) },
  ];

  let triage = await chat(triageMessages, { reasoningEffort: effort });
  attempts += 1;
  let parsedTriage = parseTriage(triage.content);
  if ((parsedTriage.candidates ?? []).length === 0) {
    triage = await chat(
      [
        ...triageMessages,
        { role: 'assistant', content: triage.content || '(empty)' },
        {
          role: 'user',
          content:
            'Your previous answer was empty or not valid JSON. Reply with ONLY the JSON ' +
            'object: at most 8 candidates, one short line each, no reasoning in the answer.',
        },
      ],
      { reasoningEffort: effort },
    );
    attempts += 1;
    parsedTriage = parseTriage(triage.content);
  }

  const candidates = parsedTriage.candidates ?? [];
  if (candidates.length === 0) {
    return {
      ok: false,
      error: explainFailure(
        describeFailure(
          parsedTriage.error ?? 'Triage returned no candidates.',
          triage.finishReason,
          triage.content.length,
          triage.reasoningChars,
        ),
      ),
      raw: triage.content,
      attempts,
    };
  }

  /* Phase 2: detail. Verify the candidates; one terse retry when it fails. */
  const detailMessages: ChatMessage[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: buildDetailUserPrompt(corpus.text, candidates, deps.instruction),
    },
  ];

  let detail = await chat(detailMessages, { reasoningEffort: effort });
  attempts += 1;
  let parsed = parseReport(detail.content);
  if (!parsed.report) {
    detail = await chat(
      [
        ...detailMessages,
        { role: 'assistant', content: detail.content || '(empty)' },
        {
          role: 'user',
          content:
            'Your previous answer was empty or not valid JSON. Verify only your strongest ' +
            'candidates (at most 5) and reply with ONLY the JSON object: summary + findings, ' +
            'one-sentence details, at most 2 citations each.',
        },
      ],
      { reasoningEffort: effort },
    );
    attempts += 1;
    parsed = parseReport(detail.content);
  }

  if (!parsed.report) {
    return {
      ok: false,
      error: explainFailure(
        describeFailure(
          parsed.error,
          detail.finishReason,
          detail.content.length,
          detail.reasoningChars,
        ),
      ),
      raw: detail.content,
      attempts,
    };
  }

  const checked = verifyCitations(parsed.report, docs);
  return {
    ok: true,
    report: checked.report,
    meta: {
      model: detail.model,
      docs: corpus.docs,
      chars: corpus.chars,
      approxInputTokens: corpus.approxTokens,
      usage: detail.usage,
      elapsedMs: Date.now() - deps.started,
      attempts,
      citationCheck: checked.stats,
      mode: 'two-phase',
      triageCandidates: candidates.length,
      reasoningChars: detail.reasoningChars,
      ...(parsed.truncated ? { truncated: true } : {}),
      ...(parsed.findingsCapped ? { findingsCapped: true } : {}),
    },
  };
}
