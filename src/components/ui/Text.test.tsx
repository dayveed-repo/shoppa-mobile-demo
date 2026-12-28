import { render, screen } from '@testing-library/react-native';

import { Text } from './Text';

describe('Text', () => {
  it('renders its children', async () => {
    await render(<Text variant="display">Shoppa</Text>);
    expect(screen.getByText('Shoppa')).toBeOnTheScreen();
  });
});

describe('display-sm', () => {
  it('is Clash Grotesk at the heading size, with no Onest weight', async () => {
    await render(<Text variant="display-sm">Verify your Phone Number</Text>);
    const className = screen.getByText('Verify your Phone Number').props.className as string;
    expect(className).toContain('font-display');
    expect(className).toContain('text-heading');
    expect(className).not.toMatch(/font-sans/);
  });
});
