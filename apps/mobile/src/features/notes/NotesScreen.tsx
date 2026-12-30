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
import { type StaticScreenProps, useNavigation } from "@react-navigation/native";
import type { NotesScope } from "@t3tools/client-runtime/project-notes";
import { ScrollView, TextInput, View } from "react-native";
import { useGT } from "gt-react-native";
import { projectEnvironment } from "../../state/projects";
import { appAtomRegistry } from "../../state/atom-registry";
import { Button } from "../../components/ui/Button";
import { AppText } from "../../components/ui/AppText";
import { AppBar } from "../../components/ui/AppBar";
import { useMarkdownPreviewStyles } from "../files/FileMarkdownPreview";
import { SelectableMarkdownText } from "../../native/SelectableMarkdownText";
export function NotesScreen({ route }: StaticScreenProps<NotesScope>) {
  const target = route.params;
  const gt = useGT();
  const navigation = useNavigation();
  const styles = useMarkdownPreviewStyles();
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
    <View className="flex-1 bg-sheet">
      <AppBar title={gt`Notes`} onBack={() => navigation.goBack()} />
      <ScrollView className="flex-1 px-4 py-4" keyboardShouldPersistTaps="handled">
        {query._tag === "Failure" && <Button label={gt`Refresh`} onPress={refresh} />}
        {draft && canWrite ? (
          <View>
            <TextInput
              className="text-xl text-foreground"
              value={draft.title}
              placeholder={gt`Title`}
              maxLength={160}
              editable={!saving}
              onChangeText={(title) => setDraft({ ...draft, title })}
            />
            <TextInput
              className="min-h-64 text-foreground"
              multiline
              value={draft.markdown}
              placeholder={gt`Markdown`}
              editable={!saving}
              maxLength={256000}
              onChangeText={(markdown) => setDraft({ ...draft, markdown })}
            />
            <Button
              label={gt`Save`}
              disabled={saving || !draft.title.trim()}
              onPress={() => void save(draft)}
            />
            <Button
              tone="text"
              label={gt`Cancel`}
              disabled={saving}
              onPress={() => setDraft(null)}
            />
          </View>
        ) : id ? (
          <View>
            <Button label={gt`Notes`} tone="text" onPress={() => select(null)} />
            {note && (
              <>
                <AppText className="text-xl font-bold">{note.title}</AppText>
                {canWrite && (
                  <Button
                    label={gt`Edit`}
                    tone="text"
                    disabled={saving}
                    onPress={() => setDraft(note)}
                  />
                )}
                <SelectableMarkdownText
                  markdown={note.markdown}
                  textStyle={styles.nativeTextStyle}
                  onTaskListItemPress={
                    canWrite && !saving
                      ? (event) => toggle(event.index, event.checked, event.text)
                      : undefined
                  }
                />
              </>
            )}
          </View>
        ) : (
          <View>
            {canWrite && (
              <Button label={gt`New note`} onPress={() => setDraft({ title: "", markdown: "" })} />
            )}
            {data?.notes.map((item) => (
              <Button
                key={item.id}
                tone="text"
                label={item.title}
                onPress={() => select(item.id)}
              />
            ))}
            {data?.notes.length === 0 && (
              <AppText className="my-4 text-center text-muted-foreground">{gt`No notes yet`}</AppText>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
