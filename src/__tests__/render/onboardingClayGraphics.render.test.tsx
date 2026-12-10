// PHASE4_ROWS.md row 36: on the Goal, Activity and Training days steps each option card
// shows a clay image that is decorative (the card reads only its label), and no emoji is
// left in the text. The Cuisine step has the same checks in onboardingCuisine.render.test.tsx.
import type { ComponentType } from 'react';

import ActivityScreen from '@/app/onboarding/activity';
import GoalScreen from '@/app/onboarding/goal';
import TrainingDaysScreen from '@/app/onboarding/training-days';
import { allText, findAll, renderScreen } from './helpers';

jest.mock('@/lib/design/reduceMotion', () => ({ useReduceMotion: jest.fn(() => false) }));

const SCREENS: [string, ComponentType][] = [
  ['Goal', GoalScreen],
  ['Activity', ActivityScreen],
  ['Training days', TrainingDaysScreen],
];

test.each(SCREENS)('%s: the clay images are decorative, and no emoji', (_, Screen) => {
  const tree = renderScreen(<Screen />);
  const images = findAll(tree, (p) => p.source !== undefined && p.contentFit === 'contain');

  expect(images.length).toBeGreaterThan(0);
  for (const image of images) {
    expect(image.props.accessible).toBe(false);
    expect(image.props.accessibilityLabel).toBeUndefined();
  }
  expect(allText(tree)).not.toMatch(/\p{Extended_Pictographic}|\p{Regional_Indicator}/u);
});
