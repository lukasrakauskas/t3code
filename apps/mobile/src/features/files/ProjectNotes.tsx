import { TextInput, View } from "react-native";
import { useGT } from "gt-react-native";
import { Button } from "../../components/ui/Button";
import { useAtomCommand } from "../../state/use-atom-command";
import { projectEnvironment } from "../../state/projects";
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
  const gt = useGT();
  const write = useAtomCommand(projectEnvironment.writeFile);
  const canWrite = useAtomValue(projectEnvironment.writeFile.permissionAtom(environmentId));
  const onPress = async () => {
    if (canWrite) {
      const result = await write({ environmentId, input: initializeNotes(cwd) });
      if (result._tag !== "Success") return;
    }
    open(PROJECT_NOTES);
  };
  return <Button label={gt`Notes`} tone="text" onPress={() => void onPress()} />;
}

export function NotesEditor({
  environmentId,
  cwd,
  contents,
  refresh,
}: Workspace & { contents: string; refresh: () => void }) {
  const gt = useGT();
  const write = useAtomCommand(projectEnvironment.writeFile);
  const canWrite = useAtomValue(projectEnvironment.writeFile.permissionAtom(environmentId));
  const [draft, setDraft] = useState<{ original: string; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  if (!canWrite) return null;
  if (!draft)
    return (
      <Button
        label={gt`Edit`}
        tone="text"
        onPress={() => setDraft({ original: contents, text: contents })}
      />
    );
  const save = async () => {
    setSaving(true);
    const result = await write({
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
        editable={!saving}
        className="h-48 px-4 font-mono text-foreground"
        value={draft.text}
        onChangeText={(text) => setDraft({ ...draft, text })}
      />
      <Button label={gt`Save`} disabled={saving} onPress={() => void save()} />
      <Button label={gt`Cancel`} tone="text" disabled={saving} onPress={() => setDraft(null)} />
    </View>
  );
}
