import {
  ProjectNoteError,
  type ProjectNote,
  type ProjectNoteOpen,
  type ProjectNotesInput,
  type SaveProjectNoteInput,
} from "@t3tools/contracts/project";
import * as Effect from "effect/Effect";
import * as PubSub from "effect/PubSub";
import * as Stream from "effect/Stream";
import * as SqlClient from "effect/sql/SqlClient";

const failed = () => new ProjectNoteError({ message: "Could not access project notes." });
export const make = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  const opens = yield* PubSub.sliding<typeof ProjectNoteOpen.Type>(32);
  // The project identifies the caller and records where a note began. The server owns the collection.
  const read = Effect.fn("ProjectNotes.read")(function* ({
    projectId,
    id,
  }: typeof ProjectNotesInput.Type) {
    const project =
      yield* sql`SELECT 1 FROM projection_projects WHERE project_id=${projectId} AND deleted_at IS NULL`.pipe(
        Effect.mapError(failed),
      );
    if (!project.length) return yield* new ProjectNoteError({ message: "Project not found." });
    const notes = yield* sql<
      Omit<ProjectNote, "markdown">
    >`SELECT id,title,revision FROM project_notes
 ORDER BY updated_at DESC, id`.pipe(Effect.mapError(failed));
    const note =
      id === undefined
        ? null
        : (yield* sql<ProjectNote>`SELECT id,title,revision,markdown FROM project_notes WHERE id=${id}`.pipe(
            Effect.mapError(failed),
          ))[0];
    if (note === undefined) return yield* new ProjectNoteError({ message: "Note not found." });
    return { notes, note };
  });
  const save = Effect.fn("ProjectNotes.save")(function* ({
    projectId,
    id,
    revision,
    title,
    markdown,
  }: typeof SaveProjectNoteInput.Type) {
    if ((id === undefined) !== (revision === undefined))
      return yield* new ProjectNoteError({
        message: "Editing a note requires its ID and current revision.",
      });
    const rows = yield* (
      id === undefined
        ? sql<ProjectNote>`INSERT INTO project_notes(project_id,id,title,markdown,revision,updated_at)
 SELECT project_id, lower(hex(randomblob(16))), ${title}, ${markdown}, 1, unixepoch('subsec')*1000 FROM projection_projects WHERE project_id=${projectId} AND deleted_at IS NULL
 RETURNING id,title,revision,markdown`
        : sql<ProjectNote>`UPDATE project_notes SET title=${title}, markdown=${markdown}, revision=revision+1, updated_at=unixepoch('subsec')*1000
 WHERE id=${id} AND revision=${revision ?? 0} AND EXISTS (SELECT 1 FROM projection_projects WHERE project_id=${projectId} AND deleted_at IS NULL)
 RETURNING id,title,revision,markdown`
    ).pipe(Effect.mapError(failed));
    if (!rows[0])
      return yield* new ProjectNoteError({
        message: "The project or note changed. Reload before saving.",
      });
    return rows[0];
  });
  return {
    read,
    save,
    open: (event: typeof ProjectNoteOpen.Type) => PubSub.publish(opens, event),
    events: Stream.fromPubSub(opens),
  };
});
