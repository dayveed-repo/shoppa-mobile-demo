import { render, screen } from '@testing-library/react-native';

import { Icon } from './Icon';
import { icons } from './icons.generated';

describe('Icon', () => {
  it('has an icon for every name the design uses', () => {
    const required = [
      'bag', 'plus-circle', 'store', 'message', 'user', 'bell', 'chevron-left', 'chevron-right',
      'chevron-down', 'close', 'dots', 'image', 'location', 'send', 'arrow-top-right',
      'eye', 'eye-off', 'alert', 'apple', 'google',
    ];
    for (const name of required) {
      expect(icons).toHaveProperty(name);
    }
  });

  it('uses currentColor so the colour prop controls every icon', () => {
    for (const xml of Object.values(icons)) {
      expect(xml).toContain('currentColor');
      expect(xml).not.toMatch(/(fill|stroke)="(black|#[0-9A-Fa-f]{3,6})"/);
    }
  });

  it('is announced when it has a label', async () => {
    await render(<Icon name="bell" accessibilityLabel="Notifications" />);
    expect(screen.getByLabelText('Notifications')).toBeOnTheScreen();
  });
});
