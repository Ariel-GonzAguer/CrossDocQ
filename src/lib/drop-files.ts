/**
 * Turns a browser drop into a flat list of documents.
 * Dropping a folder yields one directory entry, not its files, so directories
 * are walked here instead of being queued as zero-byte documents.
 */
import { hasSupportedExtension } from "./supported-text.ts";

/** Minimal shape of a dropped entry, so the walk is plain logic and testable. */
export type DropEntry = {
  name: string;
  isFile: boolean;
  isDirectory: boolean;
  readFile?: () => Promise<File>;
  readEntries?: () => Promise<DropEntry[]>;
};

const SKIPPED_DIRECTORIES = new Set(["node_modules"]);

/** Hidden folders and dependency trees never belong in an audit. */
function isSkippedDirectory(name: string): boolean {
  return SKIPPED_DIRECTORIES.has(name) || name.startsWith(".");
}

/**
 * Walks dropped entries and returns the supported documents inside.
 * Directories are traversed recursively; hidden folders and node_modules are ignored.
 *
 * @example
 * const files = await collectFiles([
 *   { name: "policies", isFile: false, isDirectory: true, readEntries: async () => [mdEntry] },
 * ]);
 */
export async function collectFiles(entries: DropEntry[]): Promise<File[]> {
  const files: File[] = [];
  for (const entry of entries) {
    if (entry.isFile && entry.readFile) {
      const file = await entry.readFile();
      if (hasSupportedExtension(file.name)) files.push(file);
    } else if (entry.isDirectory && entry.readEntries && !isSkippedDirectory(entry.name)) {
      files.push(...(await collectFiles(await entry.readEntries())));
    }
  }
  return files;
}

/** Adapts a browser file-system entry to the testable shape. */
async function toDropEntry(entry: FileSystemEntry): Promise<DropEntry> {
  if (entry.isFile) {
    return {
      name: entry.name,
      isFile: true,
      isDirectory: false,
      readFile: () =>
        new Promise((resolve, reject) => (entry as FileSystemFileEntry).file(resolve, reject)),
    };
  }
  if (entry.isDirectory) {
    return {
      name: entry.name,
      isFile: false,
      isDirectory: true,
      readEntries: async () => {
        const reader = (entry as FileSystemDirectoryEntry).createReader();
        const children: FileSystemEntry[] = [];
        // readEntries returns results in batches; keep reading until it is empty.
        for (;;) {
          const batch = await new Promise<FileSystemEntry[]>((resolve, reject) =>
            reader.readEntries(resolve, reject),
          );
          if (batch.length === 0) break;
          children.push(...batch);
        }
        return Promise.all(children.map(toDropEntry));
      },
    };
  }
  return { name: entry.name, isFile: false, isDirectory: false };
}

/**
 * Files from a drop event: folders are walked, plain files pass through.
 *
 * @example
 * onDrop={async (event) => addFiles(await filesFromDataTransfer(event.dataTransfer))}
 */
export async function filesFromDataTransfer(dataTransfer: DataTransfer): Promise<File[]> {
  const entries = Array.from(dataTransfer.items ?? [])
    .filter((item) => item.kind === "file")
    .map(
      (item) =>
        (
          item as DataTransferItem & { webkitGetAsEntry?: () => FileSystemEntry | null }
        ).webkitGetAsEntry?.() ?? null,
    )
    .filter((entry): entry is FileSystemEntry => entry !== null);
  if (entries.length === 0) return Array.from(dataTransfer.files);
  return collectFiles(await Promise.all(entries.map(toDropEntry)));
}
