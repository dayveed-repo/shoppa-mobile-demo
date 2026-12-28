import { Stack, useGlobalSearchParams } from 'expo-router';

import { initialDraft, PostDraftProvider } from '@/features/post/post-draft';

export const unstable_settings = { anchor: 'category' };

/**
 * The create-post flow. The draft lives here, so it disappears when the buyer
 * leaves the flow. The Post tab can start it with a category or a first item.
 */
export default function CreatePostLayout() {
  const params = useGlobalSearchParams<{ category?: string; item?: string }>();
  return (
    <PostDraftProvider initial={initialDraft(params)}>
      <Stack screenOptions={{ headerShown: false }} />
    </PostDraftProvider>
  );
}
