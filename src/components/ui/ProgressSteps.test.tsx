import { render, screen } from '@testing-library/react-native';

import { ProgressSteps } from './ProgressSteps';

it('fills the steps up to the current one', async () => {
  await render(<ProgressSteps current={2} />);
  expect(screen.getByLabelText('Step 2 of 3')).toBeTruthy();
  expect(screen.getByTestId('progress-step-1')).toHaveProp('className', expect.stringContaining('bg-primary'));
  expect(screen.getByTestId('progress-step-2')).toHaveProp('className', expect.stringContaining('bg-primary'));
  expect(screen.getByTestId('progress-step-3')).toHaveProp('className', expect.stringContaining('bg-grey-50'));
});
