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

describe('colour', () => {
  // NativeWind orders colour rules alphabetically, so two colour classes on
  // one Text would let `text-ink` beat `text-danger`, `text-grey-*` and `text-info`.
  it('uses ink when no colour is given', async () => {
    await render(<Text>Plain</Text>);
    expect(screen.getByText('Plain').props.className).toContain('text-ink');
  });

  it.each(['text-info', 'text-grey-300', 'text-danger', 'text-white', 'text-primary/50'])(
    'leaves out ink when %s is given',
    async (color) => {
      await render(<Text className={`${color} text-center`}>Coloured</Text>);
      const classes: string = screen.getByText('Coloured').props.className;
      expect(classes).toContain(color);
      expect(classes.split(' ')).not.toContain('text-ink');
    },
  );

  it('keeps ink when the only text- classes are sizes or alignment', async () => {
    await render(<Text className="text-center text-caption">Sized</Text>);
    expect(screen.getByText('Sized').props.className.split(' ')).toContain('text-ink');
  });
});
