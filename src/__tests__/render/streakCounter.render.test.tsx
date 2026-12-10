// StreakCounter (src/components/domain/StreakCounter.tsx) and its StreakFlame,
// PHASE4_ROWS.md row 40: the flame is Lume's own vector glyph, never an emoji.
// Active streaks use the orange to yellow gradient; a 0 day streak is grey.
import { StreakCounter } from '@/components/domain/StreakCounter';
import { accent, categoryAccent, color } from '@/lib/design/tokens';
import en from '@/lib/i18n/locales/en.json';
import { allText, findAll, renderScreen } from './helpers';

const stopColours = (tree: ReturnType<typeof renderScreen>) =>
  findAll(tree, (p) => typeof p.stopColor === 'string').map((n) => n.props.stopColor as string);

test.each([
  [0, [color.gray400, color.gray400]],
  [1, [categoryAccent.streak, accent.yellow]],
  [5, [categoryAccent.streak, accent.yellow]],
])('a %i day streak shows the vector flame and no flame emoji', (days, gradient) => {
  const tree = renderScreen(<StreakCounter days={days} />);
  expect(findAll(tree, (p) => p.testID === 'streak-flame').length).toBeGreaterThan(0);
  expect([...new Set(stopColours(tree))]).toEqual([...new Set(gradient)]);
  expect(allText(tree)).not.toContain('🔥');
  expect(allText(tree)).toContain(String(days));
});

test('an unknown streak shows a dash and says it is not available yet, never 0', () => {
  const tree = renderScreen(<StreakCounter days={null} />);
  const labels = findAll(tree, (p) => typeof p.accessibilityLabel === 'string').map((n) => n.props.accessibilityLabel as string);
  expect(labels.includes(en.gym.streakUnavailable)).toBe(true);
  expect(labels.some((l) => l.includes('—') || l.startsWith('0'))).toBe(false);
  expect(allText(tree).includes('—')).toBe(true);
});
