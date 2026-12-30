import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { ItemRow } from '@/features/post/components/ItemRow';
import { PostStepScreen } from '@/features/post/components/PostStepScreen';
import { SummaryRow } from '@/features/post/components/SummaryRow';
import {
  formatMoney,
  PAYMENT_COUNT,
  PAYMENT_TYPE_LABEL,
  paymentLabel,
  splitAmount,
  toMinorUnits,
} from '@/features/post/money';
import { createPost, postKeys, toCreatePostBody } from '@/features/post/post-api';
import { usePostDraft } from '@/features/post/post-draft';
import { getErrorMessage, getFieldErrors } from '@/lib/errors';
import { useRequestId } from '@/lib/use-request-id';

const ITEM_PHOTO_FIELD = /^items\.(\d+)\.imageUrl$/;

/** Review and post (Figma "Ready to get offers?"). */
export default function ReviewStep() {
  const { draft, updateItem } = usePostDraft();
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  // The post carries a clientId made on the first press and reused when the
  // buyer tries the same post again, so the API saves it once even if an
  // answer was lost. Retries stay with the button, as before.
  const requestId = useRequestId();
  const mutation = useMutation({ mutationFn: createPost, retry: false });

  const budgetAmount = toMinorUnits(draft.budget ?? 0);
  const paymentType = draft.paymentType ?? 'FULL';
  const parts = PAYMENT_COUNT[paymentType] > 1 ? splitAmount(budgetAmount, PAYMENT_COUNT[paymentType]) : [];

  async function post() {
    setError(null);
    try {
      const body = toCreatePostBody(draft);
      const created = await mutation.mutateAsync({ ...body, clientId: requestId.idFor(body) });
      requestId.reset();
      // The new post opens without a fetch; My posts and the Post tab line refetch.
      queryClient.setQueryData(postKeys.detail(created.id), created);
      void queryClient.invalidateQueries({ queryKey: postKeys.mine });
      router.replace({ pathname: '/create-post/success', params: { id: created.id } });
    } catch (failure) {
      // A photo link the API refused: mark that item so Items shows Retry.
      const fields = getFieldErrors(failure);
      const photoField = Object.keys(fields)
        .map((key) => ITEM_PHOTO_FIELD.exec(key))
        .find(Boolean);
      const item = photoField ? draft.items[Number(photoField[1])] : undefined;
      if (item) {
        updateItem(item.id, { upload: 'failed', uploadError: fields[photoField![0]] });
        setError(`The photo for ${item.name} didn’t go through. Go back to your items and tap Retry.`);
      } else {
        setError(getErrorMessage(failure));
      }
    }
  }

  return (
    <PostStepScreen
      step={5}
      title="Ready to get offers?"
      subtitle="Post your shopping list."
      footer={
        <Button
          label="Post"
          loading={mutation.isPending}
          loadingLabel="Posting…"
          error={error}
          onPress={post}
          testID="post-submit"
        />
      }
    >
      <View className="gap-6">
        <SummaryRow
          icon="bag"
          onPress={() => router.dismissTo('/create-post/category')}
          accessibilityLabel={`Category: ${draft.category}. Change category`}
          testID="review-category"
        >
          {draft.category}
        </SummaryRow>

        <View className="gap-3.5">
          <Pressable
            onPress={() => router.dismissTo('/create-post/items')}
            accessibilityRole="button"
            accessibilityLabel={`Items, ${draft.items.length}. Change items`}
            testID="review-items"
            className="flex-row items-center justify-between"
          >
            <Text variant="body-sm" weight="medium" className="text-grey-150">
              {`Items (${draft.items.length})`}
            </Text>
            <Icon name="chevron-right" size={20} color="grey-200" />
          </Pressable>
          {draft.items.map((item) => (
            <ItemRow key={item.id} item={item} />
          ))}
        </View>

        <SummaryRow icon="document" testID="review-note">
          {draft.note.trim()}
        </SummaryRow>

        <SummaryRow
          icon="naira"
          detail={
            parts.length
              ? parts.map((amount, index) => `${paymentLabel(index)} ${formatMoney(amount)}`).join(' · ')
              : undefined
          }
          testID="review-budget"
        >
          {`${formatMoney(budgetAmount)} · ${PAYMENT_TYPE_LABEL[paymentType]}`}
        </SummaryRow>

        <SummaryRow icon="location" testID="review-address">
          {draft.address}
        </SummaryRow>
      </View>
    </PostStepScreen>
  );
}
