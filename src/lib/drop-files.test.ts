import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { collectFiles, type DropEntry } from "./drop-files.ts";

function fileEntry(name: string): DropEntry {
  return {
    name,
    isFile: true,
    isDirectory: false,
    readFile: async () => new File(["text"], name, { type: "text/plain" }),
  };
}

function dirEntry(name: string, children: DropEntry[]): DropEntry {
  return {
    name,
    isFile: false,
    isDirectory: true,
    readEntries: async () => children,
  };
}

describe("folder drops", () => {
  it("walks nested folders and keeps only supported documents", async () => {
    const entries = [
      dirEntry("experimental-y-otros", [
        dirEntry("project-a", [fileEntry("README.md"), fileEntry("logo.png")]),
        dirEntry("project-b", [fileEntry("notes.txt")]),
      ]),
    ];
    const files = await collectFiles(entries);
    assert.deepEqual(
      files.map((file) => file.name),
      ["README.md", "notes.txt"],
    );
  });

  it("skips hidden folders and node_modules", async () => {
    const entries = [
      dirEntry("repo", [
        dirEntry(".git", [fileEntry("config.md")]),
        dirEntry("node_modules", [fileEntry("dependency.md")]),
        dirEntry("docs", [fileEntry("guide.md")]),
      ]),
    ];
    const files = await collectFiles(entries);
    assert.deepEqual(
      files.map((file) => file.name),
      ["guide.md"],
    );
  });

  it("ignores directories that cannot be read", async () => {
    const entries: DropEntry[] = [{ name: "empty", isFile: false, isDirectory: true }];
    assert.deepEqual(await collectFiles(entries), []);
  });
});
