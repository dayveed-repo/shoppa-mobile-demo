import { Text } from '@/components/ui/Text';
import { AuthScreen } from '@/features/auth/components/AuthScreen';
import { AuthSwitchLink } from '@/features/auth/components/AuthSwitchLink';

// Placeholder so "Log in" links work; step 7 builds the real screen.
export default function Login() {
  return (
    <AuthScreen
      title="Log in"
      subtitle="Welcome back to Shoppa."
      footer={<AuthSwitchLink question="Don't have an account?" action="Sign up" href="/signup/phone" />}
    >
      <Text variant="body-sm" className="text-grey-300">
        Log in arrives in the next step.
      </Text>
    </AuthScreen>
  );
}
