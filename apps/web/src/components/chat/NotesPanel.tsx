import { useAtom, useAtomValue } from "@effect/atom-react";
import {
  noteDraft,
  noteSaveTarget,
  notesTarget,
  selectedNote,
  toggleNoteTask,
  type NotesScope,
  type NoteDraft,
} from "@t3tools/client-runtime/project-notes";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { useGT } from "gt-react";
import { ChevronLeft, NotebookPen, Plus, RefreshCw } from "lucide-react";
import { useState } from "react";
import { projectEnvironment } from "~/state/projects";
import { useEnvironmentQuery } from "~/state/query";
import { useAtomCommand } from "~/state/use-atom-command";
import ChatMarkdown from "../ChatMarkdown";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";

export function NotesPanel(
  props: NotesScope & { threadRef: ScopedThreadRef; cwd: string | undefined },
) {
  const gt = useGT();
  const [id, select] = useAtom(selectedNote(props));
  const [draft, setDraft] = useAtom(noteDraft(props, id));
  const query = useEnvironmentQuery(projectEnvironment.notes(notesTarget(props, id)));
  const note = query.data?.note;
  const canWrite = useAtomValue(projectEnvironment.saveNote.permissionAtom(props.environmentId));
  const saveNote = useAtomCommand(projectEnvironment.saveNote);
  const [saving, setSaving] = useState(false);
  const save = async (value: NoteDraft) => {
    if (saving || !canWrite || !value.title.trim()) return;
    setSaving(true);
    await saveNote(noteSaveTarget(props, value));
    setSaving(false);
  };
  const editing = canWrite && draft;
  return (
    <section aria-label={gt`Notes`} className="flex min-h-0 flex-1 flex-col bg-background">
      <div className="flex min-h-10 items-center gap-1 border-b border-border/60 px-2">
        {editing ? (
          <>
            <Button
              variant="ghost"
              size="sm"
              disabled={saving}
              onClick={() => setDraft(null)}
            >{gt`Cancel`}</Button>
            <div className="flex-1" />
            <Button
              size="sm"
              disabled={saving || !editing.title.trim()}
              onClick={() => void save(editing)}
            >{gt`Save`}</Button>
          </>
        ) : (
          <>
            {id ? (
              <Button variant="ghost" size="sm" disabled={saving} onClick={() => select(null)}>
                <ChevronLeft />
                {gt`Notes`}
              </Button>
            ) : (
              <span className="px-2 text-sm font-medium">{gt`Notes`}</span>
            )}
            <div className="flex-1" />
            <Button variant="ghost" size="icon-xs" aria-label={gt`Refresh`} onClick={query.refresh}>
              <RefreshCw />
            </Button>
            {canWrite &&
              (id ? (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={!note || saving}
                  onClick={() => note && setDraft(note)}
                >{gt`Edit`}</Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDraft({ title: "", markdown: "" })}
                >
                  <Plus />
                  {gt`New note`}
                </Button>
              ))}
          </>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto scrollbar-gutter-both p-4">
        {query.error && (
          <p role="alert" className="text-sm text-destructive">
            {query.error}
          </p>
        )}
        {editing ? (
          <div className="flex h-full flex-col gap-3">
            <Input
              autoFocus
              aria-label={gt`Title`}
              placeholder={gt`Title`}
              maxLength={160}
              value={editing.title}
              disabled={saving}
              onChange={(event) => setDraft({ ...editing, title: event.target.value })}
            />
            <Textarea
              className="min-h-48 flex-1"
              style={{ maxHeight: "none", height: "100%", resize: "none" }}
              aria-label={gt`Markdown`}
              placeholder={gt`Markdown`}
              maxLength={256000}
              disabled={saving}
              value={editing.markdown}
              onChange={(event) => setDraft({ ...editing, markdown: event.target.value })}
            />
          </div>
        ) : note ? (
          <article className="mx-auto max-w-2xl break-words">
            <h2 className="mb-4 text-xl font-semibold">{note.title}</h2>
            <ChatMarkdown
              text={note.markdown}
              cwd={props.cwd}
              threadRef={props.threadRef}
              projectId={props.projectId}
              environmentId={props.environmentId}
              renderInsights
              previewMarkdownFences
              onTaskListChange={
                canWrite && !saving
                  ? ({ markerOffset, checked }) =>
                      void save(toggleNoteTask(note, markerOffset, checked))
                  : undefined
              }
            />
          </article>
        ) : (
          !id &&
          query.data && (
            <div className="flex flex-col gap-1">
              {query.data.notes.length === 0 && (
                <div className="flex flex-col items-center gap-3 py-12 text-sm text-muted-foreground">
                  <NotebookPen className="size-6" />
                  {gt`No notes yet`}
                </div>
              )}
              {query.data.notes.map((item) => (
                <Button
                  key={item.id}
                  variant="ghost"
                  className="justify-start"
                  onClick={() => select(item.id)}
                >
                  <NotebookPen />
                  <span className="truncate">{item.title}</span>
                </Button>
              ))}
            </div>
          )
        )}
      </div>
    </section>
  );
}
