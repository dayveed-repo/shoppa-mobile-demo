import { render, screen } from '@testing-library/react-native';

import { ProgressBar } from './ProgressBar';

it('fills its share in green and says the step', async () => {
  await render(<ProgressBar current={2} total={5} />);
  expect(screen.getByLabelText('Step 2 of 5')).toBeTruthy();
  const fill = screen.getByTestId('progress-fill');
  expect(fill).toHaveProp('className', expect.stringContaining('bg-success'));
  expect(fill).toHaveStyle({ width: '40%' });
});
