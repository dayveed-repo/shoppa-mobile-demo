import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { OtpInput } from './OtpInput';

function Controlled({ onComplete, error = false }: { onComplete?: (code: string) => void; error?: boolean }) {
  const [code, setCode] = useState('');
  return <OtpInput testID="otp" value={code} onChange={setCode} onComplete={onComplete} error={error} />;
}

const box = (n: number) => screen.getByTestId(`otp-box-${n}`);

it('shows each typed digit in its own box', async () => {
  await render(<Controlled />);
  await fireEvent.changeText(screen.getByTestId('otp'), '12');
  expect(screen.getByText('1')).toBeTruthy();
  expect(screen.getByText('2')).toBeTruthy();
});

it('takes a pasted or autofilled code at once, keeping digits only', async () => {
  const onComplete = jest.fn();
  await render(<Controlled onComplete={onComplete} />);
  await fireEvent.changeText(screen.getByTestId('otp'), '64 7-23x9');
  expect(onComplete).toHaveBeenCalledWith('647239');
  ['6', '4', '7', '2', '3', '9'].forEach((digit) => expect(screen.getByText(digit)).toBeTruthy());
});

it('ignores anything past 6 digits', async () => {
  const onComplete = jest.fn();
  await render(<Controlled onComplete={onComplete} />);
  await fireEvent.changeText(screen.getByTestId('otp'), '12345678');
  expect(onComplete).toHaveBeenCalledWith('123456');
});

it('does not call onComplete until every box is filled', async () => {
  const onComplete = jest.fn();
  await render(<Controlled onComplete={onComplete} />);
  await fireEvent.changeText(screen.getByTestId('otp'), '12345');
  expect(onComplete).not.toHaveBeenCalled();
});

it('outlines every box in red for a wrong code', async () => {
  await render(<Controlled error />);
  for (let n = 1; n <= 6; n += 1) {
    expect(box(n)).toHaveProp('className', expect.stringContaining('border-danger-border'));
  }
  expect(screen.getByTestId('otp')).toHaveProp('aria-invalid', true);
});

it('is set up for the phone to autofill the code', async () => {
  await render(<Controlled />);
  const input = screen.getByTestId('otp');
  expect(input).toHaveProp('textContentType', 'oneTimeCode');
  expect(input).toHaveProp('autoComplete', 'sms-otp');
  expect(input).toHaveProp('keyboardType', 'number-pad');
});
