import { render, screen } from '@testing-library/react-native';

import DesignSystemPreview from '@/app/dev/design-system';

describe('Design system preview', () => {
  it('renders every section', async () => {
    await render(<DesignSystemPreview />);
    for (const title of ['Colours', 'Type', 'Icons', 'Buttons', 'Text fields', 'Sign-up pieces', 'Brand loader']) {
      expect(screen.getByText(title)).toBeOnTheScreen();
    }
    expect(screen.getByText('No messages yet')).toBeOnTheScreen();
    expect(screen.getByText('Add image')).toBeOnTheScreen();
    expect(screen.getByText('Change image')).toBeOnTheScreen();
  });
});
