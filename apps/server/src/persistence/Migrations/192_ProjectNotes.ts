import * as Effect from "effect/Effect";
import * as SqlClient from "effect/sql/SqlClient";

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  yield* sql`CREATE TABLE project_notes (
 project_id TEXT NOT NULL, id TEXT NOT NULL, title TEXT NOT NULL,
 markdown TEXT NOT NULL, revision INTEGER NOT NULL, updated_at INTEGER NOT NULL,
 PRIMARY KEY (project_id, id)
 )`;
});
