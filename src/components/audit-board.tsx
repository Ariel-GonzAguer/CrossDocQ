'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { docCode, formatBytes, pad, severityRank } from '../lib/format';
import type {
  AuditResponse,
  Finding,
  SampleFile,
} from '../lib/report-types';

const SEVERITY: Record<
  Finding['severity'],
  { label: string; text: string }
> = {
  high: { label: 'HIGH', text: 'text-alert' },
  medium: { label: 'MED', text: 'text-caution' },
  low: { label: 'LOW', text: 'text-cold' },
};

export function AuditBoard({
  hasKey,
  model,
}: {
  hasKey: boolean;
  model: string;
}) {
  const [files, setFiles] = useState<{ file: File; lines: number | null }[]>([]);
  const [instruction, setInstruction] = useState('');
  const [loading, setLoading] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AuditResponse | null>(null);
  const [seen, setSeen] = useState<Set<number>>(new Set());
  const [dragging, setDragging] = useState(false);
  const [sampleLoading, setSampleLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const boardRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!result) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    boardRef.current?.scrollIntoView({
      behavior: reduce ? 'auto' : 'smooth',
      block: 'start',
    });
  }, [result]);

  useEffect(() => {
    if (!loading) return;
    setElapsed(0);
    const id = setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => clearInterval(id);
  }, [loading]);

  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('example')) return;
    fetch('/example')
      .then((response) => response.json())
      .then((data) => setResult(data as AuditResponse))
      .catch(() => undefined);
  }, []);

  const addFiles = useCallback((incoming: File[]) => {
    setFiles((current) => {
      const known = new Set(
        current.map((entry) => `${entry.file.name}:${entry.file.size}`),
      );
      return [
        ...current,
        ...incoming
          .filter((file) => !known.has(`${file.name}:${file.size}`))
          .map((file) => ({ file, lines: null as number | null })),
      ];
    });
    for (const file of incoming) {
      file
        .text()
        .then((text) => {
          const lines = text.length === 0 ? 0 : text.split('\n').length;
          setFiles((current) =>
            current.map((entry) =>
              entry.file === file && entry.lines === null
                ? { ...entry, lines }
                : entry,
            ),
          );
        })
        .catch(() => undefined);
    }
    setError(null);
  }, []);

  const removeFile = (index: number) =>
    setFiles((current) => current.filter((_, i) => i !== index));

  const loadSample = async () => {
    setSampleLoading(true);
    setError(null);
    try {
      const response = await fetch('/sample');
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error ?? 'Sample not available.');
      const loaded = (data.files as SampleFile[]).map((file) => ({
        file: new File([file.content], file.name, { type: 'text/markdown' }),
        lines: file.content.length === 0 ? 0 : file.content.split('\n').length,
      }));
      setFiles(loaded);
      setResult(null);
      setSeen(new Set());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sample not available.');
    } finally {
      setSampleLoading(false);
    }
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (files.length === 0) {
      setError('Attach at least one document.');
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    setSeen(new Set());

    const body = new FormData();
    for (const entry of files) body.append('files', entry.file);
    body.append('instruction', instruction);

    try {
      const response = await fetch('/audit', { method: 'POST', body });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error ?? `Request failed (${response.status}).`);
      } else {
        setResult(data as AuditResponse);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error.');
    } finally {
      setLoading(false);
    }
  };

  const downloadJson = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'crossdoc-report.json';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const totalBytes = files.reduce((sum, entry) => sum + entry.file.size, 0);
  const estTokens = Math.ceil(totalBytes / 4);

  const findings = result
    ? [...result.report.findings].sort(
        (a, b) => severityRank(a.severity) - severityRank(b.severity),
      )
    : [];

  return (
    <div className="mt-8">
      <form onSubmit={onSubmit}>
        {/* ── Departures: the corpus manifest ─────────────────────────── */}
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-1.5">
          <h2 className="font-mono text-[11px] tracking-[0.24em] text-muted">
            DEPARTURES · CORPUS MANIFEST
          </h2>
          <div className="flex items-center gap-4 font-mono text-[10px] tracking-[0.14em] text-faint tnum">
            <span>{pad(files.length, 2)} DOCS</span>
            <span>{formatBytes(totalBytes)}</span>
            <span>~{estTokens.toLocaleString()} TOK</span>
          </div>
        </div>

        {/* Drop gate */}
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            if (event.dataTransfer.files.length > 0)
              addFiles(Array.from(event.dataTransfer.files));
          }}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              inputRef.current?.click();
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Add documents: drop files or press Enter to browse"
          className={[
            'group flex cursor-pointer flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-rule px-1 py-6 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-signal sm:py-8',
            dragging ? 'bg-signal/10' : 'hover:bg-panel',
          ].join(' ')}
        >
          <div className="flex items-baseline gap-4">
            <span className="font-mono text-2xl font-medium tracking-[0.08em] text-ink sm:text-3xl">
              DROP DOCUMENTS
            </span>
            <span className="font-mono text-xl text-signal">+</span>
          </div>
          <div className="font-mono text-[10px] leading-relaxed tracking-[0.14em] text-faint">
            <span className="text-muted">
              TXT · MD · PDF · CSV · JSON · XML · HTML · LOG · YAML
            </span>
            <br />
            CLICK OR PRESS ENTER TO BROWSE
          </div>
          <input
            ref={inputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(event) => {
              if (event.target.files) addFiles(Array.from(event.target.files));
              event.target.value = '';
            }}
          />
        </div>

        {/* Manifest rows */}
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">
            Documents queued for the audit
          </caption>
          <thead>
            <tr className="font-mono text-[10px] tracking-[0.18em] text-faint">
              <th className="w-10 py-1.5 pl-1 font-normal">SEQ</th>
              <th className="hidden w-16 py-1.5 font-normal sm:table-cell">
                DOC
              </th>
              <th className="py-1.5 font-normal">FILE</th>
              <th className="w-14 py-1.5 text-right font-normal">LINES</th>
              <th className="w-20 py-1.5 text-right font-normal">SIZE</th>
              <th className="w-8 py-1.5" />
            </tr>
          </thead>
          <tbody>
            {files.length === 0 ? (
              <tr className="border-t border-rule">
                <td
                  colSpan={6}
                  className="py-3 pl-1 font-mono text-[11px] tracking-[0.14em] text-faint"
                >
                  NO DOCUMENTS ON THE BOARD
                </td>
              </tr>
            ) : (
              files.map(({ file, lines }, index) => (
                <tr
                  key={`${file.name}-${file.size}-${index}`}
                  className="row-in border-t border-rule align-baseline"
                >
                  <td className="py-2 pl-1 font-mono text-[11px] text-faint tnum">
                    {pad(index + 1, 2)}
                  </td>
                  <td className="hidden py-2 font-mono text-[10px] tracking-[0.12em] text-signal sm:table-cell">
                    {docCode(file.name)}
                  </td>
                  <td className="max-w-0 truncate py-2 pr-3 text-sm text-ink">
                    {file.name}
                  </td>
                  <td className="py-2 text-right font-mono text-[10px] text-faint tnum">
                    {lines === null ? '···' : lines.toLocaleString()}
                  </td>
                  <td className="py-2 text-right font-mono text-[10px] text-faint tnum">
                    {formatBytes(file.size)}
                  </td>
                  <td className="py-2 text-right">
                    <button
                      type="button"
                      onClick={() => removeFile(index)}
                      aria-label={`Remove ${file.name}`}
                      className="px-1 font-mono text-xs text-faint transition hover:text-alert"
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Remarks */}
        <label className="mt-6 block">
          <span className="font-mono text-[10px] tracking-[0.18em] text-faint">
            FOCUS / REMARKS (OPTIONAL)
          </span>
          <input
            type="text"
            value={instruction}
            onChange={(event) => setInstruction(event.target.value)}
            placeholder="e.g. plazos, montos, versiones viejas"
            className="mt-1 w-full border-b border-rule bg-transparent py-2 font-mono text-sm text-ink placeholder:text-faint focus:border-signal focus:outline-none"
          />
        </label>

        {/* Controls */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={loading || !hasKey}
            title={hasKey ? undefined : 'SUBQ_API_KEY is not set on the server'}
            className="group flex items-center gap-3 bg-signal px-5 py-2.5 font-mono text-[11px] font-semibold tracking-[0.18em] text-board transition hover:bg-ink disabled:cursor-not-allowed disabled:opacity-35"
          >
            {loading ? 'AUDITING' : 'AUDIT CORPUS'}
            <span aria-hidden className="text-sm leading-none">
              {loading ? '···' : '→'}
            </span>
          </button>
          <button
            type="button"
            onClick={loadSample}
            disabled={loading || sampleLoading}
            className="border border-rule px-4 py-2.5 font-mono text-[11px] tracking-[0.16em] text-muted transition hover:border-muted hover:text-ink disabled:opacity-35"
          >
            {sampleLoading ? 'LOADING' : 'LOAD SAMPLE SET'}
          </button>
          <button
            type="button"
            onClick={() => {
              fetch('/example')
                .then((response) => response.json())
                .then((data) => setResult(data as AuditResponse))
                .catch(() => undefined);
            }}
            disabled={loading}
            className="border border-rule px-4 py-2.5 font-mono text-[11px] tracking-[0.16em] text-muted transition hover:border-muted hover:text-ink disabled:opacity-35"
          >
            VIEW EXAMPLE
          </button>
          {files.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setFiles([]);
                setResult(null);
                setSeen(new Set());
                setError(null);
              }}
              disabled={loading}
              className="px-2 py-2.5 font-mono text-[11px] tracking-[0.16em] text-faint transition hover:text-ink disabled:opacity-35"
            >
              CLEAR
            </button>
          )}
          <span className="ml-auto font-mono text-[10px] tracking-[0.14em] text-faint">
            {hasKey ? (
              <>
                MODEL <span className="text-muted">{model.toUpperCase()}</span>
              </>
            ) : (
              <span className="text-alert">SUBQ_API_KEY NOT SET ON SERVER</span>
            )}
          </span>
        </div>

        {loading && (
          <div
            role="status"
            aria-live="polite"
            className="mt-6 flex items-center gap-3 border-y border-rule py-2 font-mono text-[11px] tracking-[0.16em] text-signal"
          >
            <span className="signal-dot size-1.5 rounded-full bg-signal" />
            RUNNING · ONE REQUEST · WHOLE CORPUS · {elapsed}s
          </div>
        )}
      </form>

      {error && (
        <div className="mt-6 border border-alert/40 bg-alert/10 px-4 py-3">
          <p className="font-mono text-[10px] tracking-[0.18em] text-alert">
            REQUEST FAILED
          </p>
          <p className="mt-1 text-sm leading-relaxed break-words text-alert/90">
            {error}
          </p>
        </div>
      )}

      {/* ── Arrivals: the report board ───────────────────────────────── */}
      {result && (
        <section ref={boardRef} className="mt-10 scroll-mt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-1.5">
            <h2 className="font-mono text-[11px] tracking-[0.24em] text-muted">
              ARRIVALS · AUDIT REPORT
            </h2>
            <div className="flex items-center gap-4 font-mono text-[10px] tracking-[0.14em] text-faint tnum">
              <span>{result.meta.model.toUpperCase()}</span>
              <span>{(result.meta.elapsedMs / 1000).toFixed(1)}s</span>
              <span>{pad(result.meta.attempts, 2)} PASS</span>
            </div>
          </div>

          <dl className="grid grid-cols-3 border-b border-rule sm:grid-cols-6">
            <Stat label="DOCS" value={String(result.meta.docs.length)} />
            <Stat
              label="LINES"
              value={result.meta.docs
                .reduce((sum, doc) => sum + doc.lines, 0)
                .toLocaleString()}
            />
            <Stat
              label="IN TOK"
              value={`~${result.meta.approxInputTokens.toLocaleString()}`}
            />
            <Stat label="FINDINGS" value={String(findings.length)} />
            <Stat
              label="CITATIONS"
              value={`${result.meta.citationCheck.verified}/${result.meta.citationCheck.total}`}
              verified={result.meta.citationCheck.unverified === 0}
            />
            <Stat
              label="OUT TOK"
              value={
                result.meta.usage?.completionTokens?.toLocaleString() ?? 'n/a'
              }
            />
          </dl>

          <p className="mt-4 max-w-[75ch] text-sm leading-relaxed text-ink">
            {result.report.summary || 'No summary returned.'}
          </p>

          <div className="mt-6 flex items-baseline justify-between border-b border-rule pb-1.5">
            <h3 className="font-mono text-[10px] tracking-[0.2em] text-faint">
              GATE BOARD · {pad(findings.length, 2)} FINDINGS, MOST SEVERE
              FIRST
            </h3>
            <button
              type="button"
              onClick={downloadJson}
              className="font-mono text-[10px] tracking-[0.16em] text-muted transition hover:text-ink"
            >
              DOWNLOAD JSON ↓
            </button>
          </div>

          {findings.length === 0 ? (
            <p className="py-4 font-mono text-[11px] tracking-[0.14em] text-clear">
              NO INCONSISTENCIES FOUND IN THIS CORPUS
            </p>
          ) : (
            <ol>
              {findings.map((finding, index) => {
                const severity = SEVERITY[finding.severity];
                const unseen = !seen.has(index);
                const verified = finding.citations.filter(
                  (citation) => citation.verified,
                ).length;
                return (
                  <li key={index} className="border-b border-rule">
                    <details
                      className={`group ${
                        unseen && finding.severity === 'high'
                          ? 'gate-flash'
                          : ''
                      }`}
                      onToggle={(event) => {
                        if (event.currentTarget.open) {
                          setSeen((current) => {
                            const next = new Set(current);
                            next.add(index);
                            return next;
                          });
                        }
                      }}
                    >
                      <summary className="grid cursor-pointer grid-cols-[2.5ch_4ch_minmax(0,1fr)_auto] items-baseline gap-x-3 px-1 py-2.5 transition-colors hover:bg-panel">
                        <span className="font-mono text-[11px] text-faint tnum">
                          {pad(index + 1, 2)}
                        </span>
                        <span
                          className={`font-mono text-[10px] tracking-[0.1em] ${severity.text}`}
                        >
                          {severity.label}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm leading-snug text-ink">
                            {finding.title}
                          </span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] tracking-[0.12em] text-faint">
                            <span className="text-muted">
                              {finding.type.toUpperCase()}
                            </span>
                            <span>
                              {finding.citations.length} CIT · {verified}/
                              {finding.citations.length} VERIFIED
                            </span>
                          </span>
                        </span>
                        <span className="flex items-center gap-3 self-center">
                          {unseen && (
                            <span
                              className="size-1.5 rounded-full bg-signal"
                              aria-label="new"
                            />
                          )}
                          <span className="chevron font-mono text-xs text-faint">
                            ›
                          </span>
                        </span>
                      </summary>

                      <div className="px-1 pb-5 sm:pl-[calc(2.5ch+4ch+1.5rem)]">
                        {finding.detail && (
                          <p className="mb-3 max-w-[75ch] text-sm leading-relaxed text-muted">
                            {finding.detail}
                          </p>
                        )}
                        {finding.citations.length > 0 && (
                          <div className="border border-rule bg-panel">
                            <div className="flex items-center justify-between border-b border-rule px-3 py-1 font-mono text-[10px] tracking-[0.16em] text-faint">
                              <span>CITATIONS · BOARDING PASSES</span>
                              <span>
                                {verified}/{finding.citations.length} VERIFIED
                              </span>
                            </div>
                            {finding.citations.map((citation, citationIndex) => (
                              <div
                                key={citationIndex}
                                className={citationIndex > 0 ? 'perf' : ''}
                              >
                                <div className="flex items-center justify-between gap-3 px-3 py-1.5 font-mono text-[10px]">
                                  <span className="flex min-w-0 items-center gap-2">
                                    <span
                                      className={`w-14 shrink-0 text-[10px] tracking-[0.08em] ${
                                        citation.verified
                                          ? 'text-clear'
                                          : 'text-caution'
                                      }`}
                                    >
                                      {citation.verified ? 'VERIFIED' : 'UNVER'}
                                    </span>
                                    <span className="text-signal">
                                      {docCode(citation.doc)}
                                    </span>
                                    <span className="truncate text-muted">
                                      {citation.doc}:{citation.line}
                                    </span>
                                  </span>
                                  <span className="text-faint tnum">
                                    L{pad(citation.line, 3)}
                                  </span>
                                </div>
                                {citation.quote && (
                                  <blockquote className="border-t border-rule px-3 py-2 font-mono text-[11px] leading-relaxed text-muted">
                                    “{citation.quote}”
                                  </blockquote>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </details>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      )}
    </div>
  );
}

function Stat({
  label,
  value,
  verified,
}: {
  label: string;
  value: string;
  verified?: boolean;
}) {
  return (
    <div className="border-r border-rule px-3 py-2 last:border-r-0">
      <dt className="font-mono text-[10px] tracking-[0.18em] text-faint">
        {label}
      </dt>
      <dd
        className={`font-mono text-sm tnum ${
          verified ? 'text-clear' : 'text-ink'
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
