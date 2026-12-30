import type { EnvironmentId, ProjectId } from "@t3tools/contracts/baseSchemas";
import type { ProjectNote } from "@t3tools/contracts/project";
import { setMarkdownTaskChecked } from "@t3tools/shared/markdownTaskEdits";
import * as Atom from "effect/reactivity/Atom";

export type NotesScope = { environmentId: EnvironmentId; projectId: ProjectId };
export type NoteDraft = Pick<ProjectNote, "title" | "markdown"> &
  Partial<Pick<ProjectNote, "id" | "revision">>;
const selection = Atom.family((_key: EnvironmentId) =>
  Atom.make<string | null>(null).pipe(Atom.setIdleTTL("30 minutes")),
);
const drafts = Atom.family((_key: string) =>
  Atom.make<NoteDraft | null>(null).pipe(Atom.setIdleTTL("30 minutes")),
);
export const selectedNote = ({ environmentId }: NotesScope) => selection(environmentId);
export const noteDraft = ({ environmentId }: NotesScope, id: string | null) =>
  drafts(JSON.stringify([environmentId, id]));
export const notesTarget = ({ environmentId, projectId }: NotesScope, id: string | null) => ({
  environmentId,
  input: { projectId, ...(id === null ? {} : { id }) },
});
export const noteSaveTarget = ({ environmentId, projectId }: NotesScope, note: NoteDraft) => ({
  environmentId,
  input: { projectId, ...note, title: note.title.trim() },
});
export function toggleNoteTask(note: ProjectNote, markerOffset: number, checked: boolean) {
  return { ...note, markdown: setMarkdownTaskChecked(note.markdown, markerOffset, checked) };
}
