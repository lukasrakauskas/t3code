import { setMarkdownTaskChecked } from "@t3tools/shared/markdownTaskEdits";
import { fileContentRevision } from "@t3tools/shared/fileContentRevision";

export const PROJECT_NOTES = "NOTES.md";

export function initializeNotes(cwd: string) {
  // Older servers ignore createOnly. An empty revision list keeps them from overwriting a file.
  return {
    cwd,
    relativePath: PROJECT_NOTES,
    contents: "# Notes\n\n- [ ] ",
    createOnly: true,
    ifRevisions: [],
  };
}

export function saveNotes(cwd: string, original: string, contents: string) {
  return {
    cwd,
    relativePath: PROJECT_NOTES,
    contents,
    ifRevisions: [fileContentRevision(original)],
  };
}

// A final standalone link is an agent request. Never reopen on remount or refocus.
export function createNotesObserver() {
  let previous: { thread: string; request: string | null } | null = null;
  return (
    thread: string | null,
    messages: readonly { id: string; role: string; text: string; streaming: boolean }[] | undefined,
  ) => {
    if (!thread || !messages) {
      previous = null;
      return false;
    }
    const last = messages.at(-1);
    const request =
      last?.role === "assistant" &&
      !last.streaming &&
      /(?:^|\n)\[Notes\]\(NOTES\.md\)\s*$/u.test(last.text)
        ? last.id
        : null;
    const open = request !== null && previous?.thread === thread && previous.request !== request;
    previous = { thread, request };
    return open;
  };
}

export function toggleNoteTask(cwd: string, contents: string, offset: number, checked: boolean) {
  return saveNotes(cwd, contents, setMarkdownTaskChecked(contents, offset, checked));
}
