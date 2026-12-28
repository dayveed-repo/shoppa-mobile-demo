import { Link, type Href } from 'expo-router';

import { Text } from '@/components/ui/Text';

/** "Already have an account? Log in", centred under the button (approved mockup). */
export function AuthSwitchLink({ question, action, href }: { question: string; action: string; href: Href }) {
  return (
    <Text variant="body-sm" className="text-center text-grey-300">
      {`${question} `}
      <Link href={href} replace>
        <Text variant="body-sm" weight="semibold" className="text-primary">
          {action}
        </Text>
      </Link>
    </Text>
  );
}
