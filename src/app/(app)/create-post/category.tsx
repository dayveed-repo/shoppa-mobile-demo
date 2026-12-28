import { router } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { SelectField } from '@/components/ui/SelectField';
import { CategorySheet } from '@/features/post/components/CategorySheet';
import { PostStepScreen } from '@/features/post/components/PostStepScreen';
import { usePostDraft } from '@/features/post/post-draft';

/** Step 1 of 5 (Figma "Start with a category"). */
export default function CategoryStep() {
  const { draft, update } = usePostDraft();
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <>
      <PostStepScreen
        step={1}
        title="Start with a category"
        subtitle="What category is your shopping list in?"
        footer={
          <Button
            label="Continue"
            disabled={!draft.category}
            onPress={() => router.push('/create-post/items')}
            testID="category-continue"
          />
        }
      >
        <SelectField
          label="Category"
          placeholder="Select your category"
          value={draft.category}
          onPress={() => setSheetOpen(true)}
          testID="category-field"
        />
      </PostStepScreen>

      <CategorySheet
        visible={sheetOpen}
        selected={draft.category}
        onClose={() => setSheetOpen(false)}
        onDone={(category) => {
          update({ category });
          setSheetOpen(false);
        }}
      />
    </>
  );
}
