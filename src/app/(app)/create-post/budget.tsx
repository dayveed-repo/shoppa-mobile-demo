import { router } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { InstalmentsSheet } from '@/features/post/components/InstalmentsSheet';
import { PostStepScreen } from '@/features/post/components/PostStepScreen';
import { budgetError, formatBudgetInput, parseBudget, toMinorUnits } from '@/features/post/money';
import { usePostDraft } from '@/features/post/post-draft';

/** Step 4 of 5 (Figma "Enter your budget"), then the instalments sheet. */
export default function BudgetStep() {
  const { draft, update } = usePostDraft();
  const [sheetOpen, setSheetOpen] = useState(false);
  const error = budgetError(draft.budget);
  const ready = draft.budget !== null && !error;

  return (
    <>
      <PostStepScreen
        step={4}
        title="Enter your budget"
        subtitle="Don’t worry, you can always negotiate the final price later."
        footer={<Button label="Continue" disabled={!ready} onPress={() => setSheetOpen(true)} testID="budget-continue" />}
      >
        <TextField
          label="Budget"
          prefix="₦"
          placeholder="e.g. 50,000"
          keyboardType="number-pad"
          value={formatBudgetInput(draft.budget)}
          onChangeText={(text) => update({ budget: parseBudget(text) })}
          error={error}
          testID="budget-input"
        />
      </PostStepScreen>

      <InstalmentsSheet
        visible={sheetOpen}
        budgetAmount={toMinorUnits(draft.budget ?? 0)}
        paymentType={draft.paymentType}
        onClose={() => setSheetOpen(false)}
        onConfirm={(paymentType) => {
          update({ paymentType });
          setSheetOpen(false);
          router.push('/create-post/address');
        }}
      />
    </>
  );
}
