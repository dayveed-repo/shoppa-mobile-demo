import { Link, type Href } from 'expo-router';

import { Text } from '@/components/ui/Text';

type AuthSwitchLinkProps = {
  question: string;
  action: string;
  href: Href;
  /** Runs instead of following `href`, when the screen must do something first. */
  onPress?: () => void;
};

/** "Already have an account? Log in", centred under the button (approved mockup). */
export function AuthSwitchLink({ question, action, href, onPress }: AuthSwitchLinkProps) {
  const label = (
    <Text variant="body-sm" weight="semibold" className="text-primary" onPress={onPress} accessibilityRole="link">
      {action}
    </Text>
  );
  return (
    <Text variant="body-sm" className="text-center text-grey-300">
      {`${question} `}
      {onPress ? (
        label
      ) : (
        <Link href={href} replace>
          {label}
        </Link>
      )}
    </Text>
  );
}
