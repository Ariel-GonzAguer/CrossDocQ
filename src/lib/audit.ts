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

/**
 * Runs the audit over an already-assembled corpus, with one automatic retry
 * when the model output cannot be parsed as a report.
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

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    attempts = attempt;
    const result = await chat(messages, { maxTokens: 32_000 });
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

    // Retry with an explicit nudge appended to the conversation.
    messages.push({ role: 'assistant', content: result.content || '(empty)' });
    messages.push({
      role: 'user',
      content:
        'Your previous answer was empty or not valid JSON. Reply again with ONLY the JSON object ' +
        'matching the requested schema, no markdown fence, no commentary.',
    });
  }

  return { ok: false, error: lastError, raw: lastRaw, attempts };
}
