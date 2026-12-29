import { handoverMs, launchTimeline as t } from './launch-timeline';

it('hands over in the planned times', () => {
  expect(handoverMs('signedOut', false)).toBe(420);
  expect(handoverMs('signedIn', false)).toBe(600);
  expect(handoverMs('signedOut', true)).toBe(0);
  expect(handoverMs('signedIn', true)).toBe(300);
});

it('builds onboarding in after the logo, in order', () => {
  expect(t.logoMin).toBe(1200);
  const order = [t.intro.flowersFrom, t.intro.photo, t.intro.eyebrow, t.intro.headline, ...t.intro.actions];
  expect(order).toEqual([...order].sort((a, b) => a - b));
  expect(t.intro.actions).toEqual([450, 530, 610, 690]);
});
