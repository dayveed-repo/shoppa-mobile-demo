import { router } from 'expo-router';

import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { PostStepScreen } from '@/features/post/components/PostStepScreen';
import { usePostDraft } from '@/features/post/post-draft';
import { NOTE_MAX } from '@/features/post/rules';

/** Step 3 of 5 (Figma "Add a Note"). Required, at most 250 characters. */
export default function NoteStep() {
  const { draft, update } = usePostDraft();
  const length = draft.note.length;

  return (
    <PostStepScreen
      step={3}
      title="Add a note"
      subtitle="You can describe any extra things you need."
      footer={
        <Button
          label="Continue"
          disabled={!draft.note.trim()}
          onPress={() => router.push('/create-post/budget')}
          testID="note-continue"
        />
      }
    >
      <TextField
        label="Note"
        multiline
        placeholder="e.g. Please pick firm, ripe tomatoes."
        value={draft.note}
        onChangeText={(note) => update({ note })}
        maxLength={NOTE_MAX}
        hint={`${length}/${NOTE_MAX}`}
        hintTone={length >= NOTE_MAX ? 'danger' : 'muted'}
        testID="note-input"
      />
    </PostStepScreen>
  );
}
