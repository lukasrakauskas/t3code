import { describe, expect, it } from "vite-plus/test";
import { createNotesObserver, toggleNoteTask } from "./projectNotes.ts";
import { fileContentRevision } from "@t3tools/shared/fileContentRevision";

describe("project notes", () => {
  it("only opens a newly completed assistant request once in the current thread", () => {
    const observe = createNotesObserver();
    const request = {
      id: "reply",
      role: "assistant",
      streaming: false,
      text: "Updated.\n\n[Notes](NOTES.md)\n",
    };
    expect(observe("one", [request])).toBe(false);
    expect(observe("two", [request])).toBe(false);
    expect(observe("two", [{ ...request, role: "user" }])).toBe(false);
    expect(observe("two", [{ ...request, streaming: true }])).toBe(false);
    expect(observe("two", [request])).toBe(true);
    expect(observe("two", [request])).toBe(false);
    expect(observe(null, undefined)).toBe(false);
    expect(observe("two", [request])).toBe(false);
  });

  it("saves a task against the exact document that was reviewed", () => {
    const source = "- [ ] One\r\n- [ ] Two\r\n";
    expect(toggleNoteTask("/repo", source, source.lastIndexOf("["), true)).toEqual({
      cwd: "/repo",
      relativePath: "NOTES.md",
      contents: "- [ ] One\r\n- [x] Two\r\n",
      ifRevisions: [fileContentRevision(source)],
    });
  });
});
