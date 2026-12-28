import { Text } from '@/components/ui/Text';
import { AuthScreen } from '@/features/auth/components/AuthScreen';

// Placeholder so Continue on the profile step works; step 6 builds the goal
// screen, creates the account and shows Welcome.
export default function SignupGoal() {
  return (
    <AuthScreen step={3} title="What’s your main goal on Shoppa?" footer={null}>
      <Text variant="body-sm" className="text-grey-300">
        Choosing your goal and creating the account arrive in the next step.
      </Text>
    </AuthScreen>
  );
}
