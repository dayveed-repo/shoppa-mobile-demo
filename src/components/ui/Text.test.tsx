import { render, screen } from '@testing-library/react-native';

import { Text } from './Text';

describe('Text', () => {
  it('renders its children', async () => {
    await render(<Text variant="display">Shoppa</Text>);
    expect(screen.getByText('Shoppa')).toBeOnTheScreen();
  });
});
