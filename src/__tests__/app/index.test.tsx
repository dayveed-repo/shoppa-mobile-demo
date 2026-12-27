import { render, screen } from '@testing-library/react-native';

import Index from '@/app/index';

describe('Index screen', () => {
  it('renders the Shoppa heading', async () => {
    await render(<Index />);
    expect(screen.getByText('Shoppa')).toBeOnTheScreen();
  });

  it('links to the design system preview in development', async () => {
    await render(<Index />);
    expect(screen.getByText('Open design system preview')).toBeOnTheScreen();
  });
});
