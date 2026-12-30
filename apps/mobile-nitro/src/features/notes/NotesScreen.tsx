import { useAtom, useAtomValue, useAtomRefresh } from "@effect/atom-react";
import {
  noteDraft,
  noteSaveTarget,
  notesTarget,
  selectedNote,
  toggleNoteTask,
  type NoteDraft,
} from "@t3tools/client-runtime/project-notes";
import { runAtomCommand } from "@t3tools/client-runtime/state/runtime";
import { markdownTaskMarkerOffset } from "@t3tools/shared/markdownTaskList";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { useState } from "react";
import { useRoute } from "nitro-ui-navigation";
import type { DetailRoutes } from "../../routes.ts";
import { Text, TextInput, View } from "nitro-ui-renderer";
import { msg } from "gt-i18n";
import { useMessages } from "../../i18n/messages.ts";
import { appAtomRegistry } from "../../state/registry.ts";
import { projectEnvironment } from "../../state/projects.ts";
import { Button } from "../../ui/Button.tsx";
import { NavigationBar } from "../../ui/NavigationBar.tsx";
import { ScrollPage } from "../../ui/ScrollPage.tsx";
import { useTheme } from "../../ui/theme.ts";
import { Markdown } from "../markdown/Markdown.tsx";
export function NotesScreen() {
  const target = useRoute().params as DetailRoutes["ProjectNotes"];
  const m = useMessages();
  const theme = useTheme();
  const [id, select] = useAtom(selectedNote(target));
  const [draft, setDraft] = useAtom(noteDraft(target, id));
  const atom = projectEnvironment.notes(notesTarget(target, id));
  const query = useAtomValue(atom);
  const refresh = useAtomRefresh(atom);
  const data = AsyncResult.getOrElse(query, () => null);
  const note = data?.note;
  const canWrite = useAtomValue(projectEnvironment.saveNote.permissionAtom(target.environmentId));
  const [saving, setSaving] = useState(false);
  const save = async (value: NoteDraft) => {
    if (!canWrite || saving || !value.title.trim()) return;
    setSaving(true);
    await runAtomCommand(
      appAtomRegistry,
      projectEnvironment.saveNote,
      noteSaveTarget(target, value),
    );
    setSaving(false);
  };
  const toggle = (index: number, checked: boolean, text: string) => {
    if (!note) return;
    const offset = markdownTaskMarkerOffset(note.markdown, index, text, checked);
    if (offset !== null) void save(toggleNoteTask(note, offset, checked));
  };
  return (
    <View layout={{ flex: 1 }} style={{ background: theme.screen }}>
      <NavigationBar title={{ text: m(msg("Notes")) }} />
      <ScrollPage paddingHorizontal={16} paddingTop={16} gap={12}>
        {query._tag === "Failure" && <Button label={m(msg("Refresh"))} onPress={refresh} />}
        {draft && canWrite ? (
          <View>
            <TextInput
              defaultValue={draft.title}
              placeholder={m(msg("Title"))}
              onTextChanged={({ text }) => setDraft({ ...draft, title: text })}
              layout={{ height: 48 }}
            />
            <TextInput
              multiline
              defaultValue={draft.markdown}
              placeholder={m(msg("Markdown"))}
              onTextChanged={({ text }) => setDraft({ ...draft, markdown: text })}
              layout={{ height: 320 }}
            />
            <Button
              label={m(msg("Save"))}
              disabled={saving || !draft.title.trim()}
              onPress={() => void save(draft)}
            />
            <Button
              tone="text"
              label={m(msg("Cancel"))}
              disabled={saving}
              onPress={() => setDraft(null)}
            />
          </View>
        ) : id ? (
          <View>
            <Button label={m(msg("Notes"))} tone="text" onPress={() => select(null)} />
            {note && (
              <>
                <Text color={theme.foreground} fontSize={22} fontWeight="bold">
                  {note.title}
                </Text>
                {canWrite && (
                  <Button
                    label={m(msg("Edit"))}
                    tone="text"
                    disabled={saving}
                    onPress={() => setDraft(note)}
                  />
                )}
                <Markdown
                  text={note.markdown}
                  {...(canWrite && !saving && { onTaskListItemPress: toggle })}
                />
              </>
            )}
          </View>
        ) : (
          <View>
            {canWrite && (
              <Button
                label={m(msg("New note"))}
                onPress={() => setDraft({ title: "", markdown: "" })}
              />
            )}
            {data?.notes.map((item) => (
              <Button
                key={item.id}
                tone="text"
                label={item.title}
                onPress={() => select(item.id)}
              />
            ))}
            {data?.notes.length === 0 && <Text color={theme.muted}>{m(msg("No notes yet"))}</Text>}
          </View>
        )}
      </ScrollPage>
    </View>
  );
}
