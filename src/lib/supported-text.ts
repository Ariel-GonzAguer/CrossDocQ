/**
 * Pure, client-safe list of the document types CrossDocQ accepts.
 * Kept apart from corpus.ts so the browser bundle never pulls the PDF/DOCX parsers.
 */

/** Text-based extensions accepted by the uploader and the CLI. */
export const TEXT_EXTENSIONS = [
  ".txt",
  ".md",
  ".markdown",
  ".mdx",
  ".csv",
  ".tsv",
  ".json",
  ".jsonl",
  ".xml",
  ".html",
  ".htm",
  ".log",
  ".yaml",
  ".yml",
  ".rst",
  ".tex",
  ".srt",
] as const;

/**
 * True when the file name looks like a supported document.
 * `.pdf` and `.docx` are included: both are parsed server-side.
 *
 * @example
 * hasSupportedExtension("data-retention-policy.md"); // true
 * hasSupportedExtension("runbook.PDF"); // true
 * hasSupportedExtension("logo.png"); // false
 */
export function hasSupportedExtension(name: string): boolean {
  const lower = name.toLowerCase();
  return (
    lower.endsWith(".pdf") ||
    lower.endsWith(".docx") ||
    TEXT_EXTENSIONS.some((extension) => lower.endsWith(extension))
  );
}
