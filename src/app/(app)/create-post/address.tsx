import { Button } from '@/components/ui/Button';
import { SelectField } from '@/components/ui/SelectField';
import { PostStepScreen } from '@/features/post/components/PostStepScreen';
import { usePostDraft } from '@/features/post/post-draft';

/**
 * Step 5 of 5 (Figma "Add a delivery address"). Placeholder until step 6 of
 * prompts/03-create-post.md adds the address sheet; nothing can be chosen yet.
 */
export default function AddressStep() {
  const { draft } = usePostDraft();
  return (
    <PostStepScreen
      step={5}
      title="Add a delivery address"
      subtitle="This is where your order will be delivered."
      footer={<Button label="Continue" disabled testID="address-continue" />}
    >
      <SelectField
        label="Delivery address"
        placeholder="Choose a delivery address"
        value={draft.address}
        onPress={() => undefined}
        disabled
        testID="address-field"
      />
    </PostStepScreen>
  );
}
