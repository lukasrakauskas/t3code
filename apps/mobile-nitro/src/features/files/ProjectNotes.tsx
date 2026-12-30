import { TextInput, View } from "nitro-ui-renderer";
import { msg } from "gt-i18n";
import { useMessages } from "../../i18n/messages.ts";
import { Button } from "../../ui/Button.tsx";
import { runAtomCommand } from "@t3tools/client-runtime/state/runtime";
import { appAtomRegistry } from "../../state/registry.ts";
import { projectEnvironment } from "../../state/projects.ts";
import { useAtomValue } from "@effect/atom-react";
import { useState } from "react";
import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import { PROJECT_NOTES, initializeNotes, saveNotes } from "@t3tools/client-runtime/project-notes";

type Workspace = { environmentId: EnvironmentId; cwd: string };

export function NotesButton({
  environmentId,
  cwd,
  open,
}: Workspace & { open: (path: string) => void }) {
  const m = useMessages();
  const canWrite = useAtomValue(projectEnvironment.writeFile.permissionAtom(environmentId));
  const onPress = async () => {
    if (canWrite) {
      const result = await runAtomCommand(appAtomRegistry, projectEnvironment.writeFile, {
        environmentId,
        input: initializeNotes(cwd),
      });
      if (result._tag !== "Success") return;
    }
    open(PROJECT_NOTES);
  };
  return <Button label={m(msg("Notes"))} tone="text" onPress={() => void onPress()} />;
}

export function NotesEditor({
  environmentId,
  cwd,
  contents,
  refresh,
}: Workspace & { contents: string; refresh: () => void }) {
  const m = useMessages();
  const canWrite = useAtomValue(projectEnvironment.writeFile.permissionAtom(environmentId));
  const [draft, setDraft] = useState<{ original: string; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  if (!canWrite) return null;
  if (!draft)
    return (
      <Button
        label={m(msg("Edit"))}
        tone="text"
        onPress={() => setDraft({ original: contents, text: contents })}
      />
    );
  const save = async () => {
    setSaving(true);
    const result = await runAtomCommand(appAtomRegistry, projectEnvironment.writeFile, {
      environmentId,
      input: saveNotes(cwd, draft.original, draft.text),
    });
    setSaving(false);
    if (result._tag === "Success") {
      setDraft(null);
      refresh();
    }
  };
  return (
    <View>
      <TextInput
        multiline
        defaultValue={draft.original}
        onTextChanged={({ text }) => setDraft({ ...draft, text })}
        layout={{ height: 180 }}
      />
      <Button label={m(msg("Save"))} disabled={saving} onPress={() => void save()} />
      <Button
        label={m(msg("Cancel"))}
        tone="text"
        disabled={saving}
        onPress={() => setDraft(null)}
      />
    </View>
  );
}
