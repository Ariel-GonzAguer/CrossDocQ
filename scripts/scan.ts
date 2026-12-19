#!/usr/bin/env node
/**
 * CrossDocQ CLI: audit a document folder without the web UI.
 *
 * Usage:
 *   SUBQ_API_KEY=... node scripts/scan.ts samples/policies
 *   node scripts/scan.ts doc1.md doc2.txt --focus "retention deadlines" --out out
 *
 * Requires Node >= 22.18 (native TypeScript type stripping) or Node 24.
 */
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { runAudit } from "../src/lib/audit.ts";
import { assembleCorpus, docFromText, isSupportedText } from "../src/lib/corpus.ts";
import { reportToMarkdown } from "../src/lib/prompt.ts";
import { subqConfig } from "../src/lib/subq.ts";

type Options = { paths: string[]; focus: string; out: string; twoPhase: boolean };

/** The waiting cat, printed before the long request. */
const CAT = [
  ",-.       _,---._ __  / \\",
  " /  )    .-'       `./ /   \\",
  "(  (   ,'            `/    /|",
  " \\  `-\"             \\'\\   / |",
  "  `.              ,  \\ \\ /  |",
  "   /`.          ,'-`----Y   |",
  "  (            ;        |   '",
  "  |  ,-.    ,-'         |  /",
  "  |  | (   |        hjw | /",
  "  )  |  \\  `.___________|/",
  "  `--'   `--'",
].join("\n");

function parseArgs(argv: string[]): Options {
  const paths: string[] = [];
  let focus = "";
  let out = "out";
  let twoPhase = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i] ?? "";
    if (arg === "--") {
      // pnpm/npm forward the separator before the script arguments; it is not a path.
      continue;
    } else if (arg === "--focus") {
      focus = argv[i + 1] ?? "";
      i += 1;
    } else if (arg === "--two-phase") {
      twoPhase = true;
    } else if (arg === "--out") {
      out = argv[i + 1] ?? "out";
      i += 1;
    } else if (arg === "--help" || arg === "-h") {
      console.log('Usage: node scripts/scan.ts <folder-or-files...> [--focus "..."] [--out dir]');
      process.exit(0);
    } else {
      paths.push(arg);
    }
  }
  if (paths.length === 0) {
    console.error('Usage: node scripts/scan.ts <folder-or-files...> [--focus "..."] [--out dir]');
    process.exit(1);
  }
  return { paths, focus, out, twoPhase };
}

async function collectFiles(target: string): Promise<string[]> {
  const absolute = resolve(target);
  const entries = await readdir(absolute, { withFileTypes: true }).catch(() => null);
  if (!entries) {
    const exists = await stat(absolute).catch(() => null);
    if (!exists) throw new Error(`No such file or folder: ${absolute}`);
    return [absolute];
  }
  const files: string[] = [];
  for (const entry of entries) {
    const full = join(absolute, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
      files.push(...(await collectFiles(full)));
    } else if (isSupportedText(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const config = subqConfig();
  if (!config.hasKey) {
    console.error("SUBQ_API_KEY is not set. Export it first: export SUBQ_API_KEY=...");
    process.exit(1);
  }

  const files: string[] = [];
  for (const target of options.paths) files.push(...(await collectFiles(target)));
  if (files.length === 0) {
    console.error("No supported text documents found.");
    process.exit(1);
  }

  const docs = [];
  for (const file of files) {
    const text = await readFile(file, "utf8");
    docs.push(docFromText(basename(file), text));
  }

  const corpus = assembleCorpus(docs);
  console.log(
    `Corpus: ${docs.length} documents, ${corpus.chars.toLocaleString()} chars, ~${corpus.approxTokens.toLocaleString()} tokens`,
  );
  console.log(`Model: ${config.model}`);
  console.log(CAT);
  console.log("auditing, this can take a few minutes...");

  const outcome = await runAudit(corpus, docs, {
    ...(options.focus ? { instruction: options.focus } : {}),
    ...(options.twoPhase ? { mode: "two-phase" as const } : {}),
  });

  if (!outcome.ok) {
    console.error(
      `Could not parse the report after ${outcome.attempts} attempt(s): ${outcome.error}`,
    );
    console.error(outcome.raw.slice(0, 2000));
    process.exitCode = 2;
    return;
  }

  const { report, meta } = outcome;
  await mkdir(options.out, { recursive: true });
  await writeFile(join(options.out, "report.json"), JSON.stringify({ report, meta }, null, 2));
  await writeFile(
    join(options.out, "report.md"),
    reportToMarkdown(report, {
      docs: corpus.docs,
      model: meta.model,
      usage: meta.usage,
      approxInputTokens: meta.approxInputTokens,
      elapsedMs: meta.elapsedMs,
      attempts: meta.attempts,
      citationCheck: meta.citationCheck,
      ...(meta.truncated ? { truncated: true } : {}),
      ...(meta.reasoningChars !== undefined ? { reasoningChars: meta.reasoningChars } : {}),
      ...(meta.findingsCapped ? { findingsCapped: true } : {}),
    }),
  );

  console.log("");
  console.log(
    `Findings: ${report.findings.length} in ${(meta.elapsedMs / 1000).toFixed(1)}s (attempts: ${meta.attempts})`,
  );
  for (const finding of report.findings) {
    const mark = finding.severity === "high" ? "!!" : finding.severity === "medium" ? "!" : "·";
    console.log(`${mark} [${finding.severity}] ${finding.title}`);
    for (const citation of finding.citations) {
      console.log(`    ${citation.verified ? "✓" : "⚠"} ${citation.doc}:${citation.line}`);
    }
  }
  console.log("");
  console.log(
    `Citations: ${meta.citationCheck.verified}/${meta.citationCheck.total} verified against the source.`,
  );
  console.log(`Wrote ${options.out}/report.md and ${options.out}/report.json`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
