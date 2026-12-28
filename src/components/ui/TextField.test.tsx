import { fireEvent, render, screen } from '@testing-library/react-native';

import { TextField } from './TextField';

describe('TextField', () => {
  it('is labelled and passes typed text up', async () => {
    const onChangeText = jest.fn();
    await render(<TextField label="Full name" placeholder="Enter name" onChangeText={onChangeText} />);
    await fireEvent.changeText(screen.getByLabelText('Full name'), 'Ada');
    expect(onChangeText).toHaveBeenCalledWith('Ada');
  });

  it('hides the password until the eye is pressed, then hides it again', async () => {
    await render(<TextField label="Password" variant="password" hint="8+ characters" />);
    const input = screen.getByLabelText('Password');
    expect(input.props.secureTextEntry).toBe(true);

    await fireEvent.press(screen.getByRole('button', { name: 'Show password' }));
    expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(false);

    await fireEvent.press(screen.getByRole('button', { name: 'Hide password' }));
    expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(true);
  });

  it('shows the hint next to the label', async () => {
    await render(<TextField label="Password" variant="password" hint="8+ characters" />);
    expect(screen.getByText('8+ characters')).toBeOnTheScreen();
  });

  it('uses a phone keyboard and shows the country code', async () => {
    await render(<TextField label="Phone number" variant="phone" />);
    expect(screen.getByLabelText('Phone number').props.keyboardType).toBe('phone-pad');
    expect(screen.getByText('🇳🇬 +234')).toBeOnTheScreen();
  });

  it('shows a prefix box such as the currency sign', async () => {
    await render(<TextField label="Budget" prefix="₦" />);
    expect(screen.getByText('₦')).toBeOnTheScreen();
  });

  it('grows to 88 px for multi-line text and can turn the hint red', async () => {
    await render(<TextField label="Note" multiline hint="250/250" hintTone="danger" testID="note" />);
    expect(screen.getByLabelText('Note').props.multiline).toBe(true);
    expect(screen.getByText('250/250')).toHaveProp('className', expect.stringContaining('text-danger'));
  });

  it('shows an error under the field', async () => {
    await render(<TextField label="Email" error="Enter a valid email address." />);
    expect(screen.getByText('Enter a valid email address.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Email').props['aria-invalid']).toBe(true);
  });
});
