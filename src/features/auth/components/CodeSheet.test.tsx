import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { Text } from '@/components/ui/Text';
import { ApiError } from '@/lib/api-error';

import { CodeSheet, type CodeSheetProps } from './CodeSheet';

afterEach(() => jest.restoreAllMocks());

async function renderSheet(props: Partial<CodeSheetProps<string>> = {}) {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const handlers = {
    verify: jest.fn().mockResolvedValue('reset-pass'),
    resend: jest.fn().mockResolvedValue({ expiresInSeconds: 30 }),
    onVerified: jest.fn(),
    onClose: jest.fn(),
    ...props,
  };
  await render(
    <QueryClientProvider client={queryClient}>
      <CodeSheet visible resendAfter={0} {...props} {...handlers} />
    </QueryClientProvider>,
  );
  return handlers;
}

it('shows the sign-up words by default', async () => {
  await renderSheet();
  expect(screen.getByText('Verify your Phone Number')).toBeOnTheScreen();
  expect(screen.getByText('Enter the OTP we sent to your phone number')).toBeOnTheScreen();
});

it('shows the title and message it is given', async () => {
  await renderSheet({
    title: 'Verify it’s you',
    message: (
      <>
        {'Enter the 6-digit code we sent to '}
        <Text variant="body-sm" weight="semibold">
          +234 803 ••• 4567
        </Text>
      </>
    ),
  });
  expect(screen.getByText('Verify it’s you')).toBeOnTheScreen();
  expect(screen.getByText('+234 803 ••• 4567')).toBeOnTheScreen();
});

it('checks the code with the given function and hands over its result', async () => {
  const { verify, onVerified } = await renderSheet();
  await fireEvent.changeText(screen.getByTestId('code-input'), '123456');
  expect(verify).toHaveBeenCalledWith('123456');
  await waitFor(() => expect(onVerified).toHaveBeenCalledWith('reset-pass'));
});

it('turns a 401 into "Incorrect Code"', async () => {
  const { onVerified } = await renderSheet({
    verify: jest.fn().mockRejectedValue(new ApiError(401, 'Incorrect code.')),
  });
  await fireEvent.changeText(screen.getByTestId('code-input'), '111111');
  expect(await screen.findByText('Incorrect Code')).toBeOnTheScreen();
  expect(onVerified).not.toHaveBeenCalled();
});

it('resends with the given function', async () => {
  const { resend } = await renderSheet();
  await fireEvent.press(screen.getByText('Resend'));
  expect(resend).toHaveBeenCalledTimes(1);
  expect(await screen.findByText('We sent you a new code')).toBeOnTheScreen();
});
