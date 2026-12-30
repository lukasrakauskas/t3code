import * as Effect from "effect/Effect";
import * as SqlClient from "effect/sql/SqlClient";

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  // Existing IDs are random 128-bit values. Keep them so open tabs and revisions survive.
  yield* sql`CREATE UNIQUE INDEX project_notes_id ON project_notes(id)`;
});
