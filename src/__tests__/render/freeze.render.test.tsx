// Gym "Streak freeze" confirmation sheet (PHASE2_ROWS.md row 11, freeze
// screen only) — no render test ever mounted this screen before. This
// EXECUTES the real screen: src/app/gym/freeze.tsx, whose data comes from
// useGym() (@/lib/data), which hydrates via hydrateGym() calling
// api.gym.listSessions()/api.gym.streak(). Mocked at that one module
// boundary — @/lib/api — so the real hook, mapper (streakFromApi) and
// screen all run.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import { addDays } from '@/lib/date/localDate';
import { useGymStore } from '@/lib/data/gymStore';
import { todayISO } from '@/lib/data/mappers';
import FreezeScreen from '@/app/gym/freeze';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, findAll, renderScreen } from './helpers';

const mockListSessions = jest.fn();
const mockStreak = jest.fn();
jest.mock('@/lib/api', () => ({
  api: {
    gym: {
      listSessions: (...args: unknown[]) => mockListSessions(...args),
      streak: (...args: unknown[]) => mockStreak(...args),
    },
  },
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

const renderWithInsets = () =>
  renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <FreezeScreen />
    </SafeAreaProvider>,
  );

beforeEach(() => {
  useGymStore.getState().reset();
  mockListSessions.mockReset();
  mockStreak.mockReset();
  mockListSessions.mockResolvedValue([]);
});

test('renders the confirm copy with the real freeze count and streak length', async () => {
  mockStreak.mockResolvedValue({
    current_streak: 12,
    longest_streak: 20,
    total_days: 20,
    last_gym_date: null,
    freeze_used: false,
    last_freeze_date: null,
  });

  const tree = renderWithInsets();
  await settle();

  const text = allText(tree);
  expect(text).toContain('Streak freeze');
  expect(text).toContain('Use your 1 freeze for today?');
  expect(text).toContain('A freeze protects your 12-day streak on a planned rest day — it just keeps the streak alive.');
});

test('renders zero freezes available once this streak has already used its freeze', async () => {
  mockStreak.mockResolvedValue({
    current_streak: 5,
    longest_streak: 20,
    total_days: 20,
    last_gym_date: null,
    freeze_used: true,
    last_freeze_date: '2026-11-10',
  });

  const tree = renderWithInsets();
  await settle();

  // The headline no longer offers a freeze it cannot give; the reason line says why.
  const text = allText(tree);
  expect(text).toContain(en.gym.freeze.noneLeft);
  expect(text).not.toContain('Use');
  expect(text).toContain(en.gymStreak.noFreezes);
  expect(text).toContain('A freeze protects your 5-day streak on a planned rest day — it just keeps the streak alive.');
});

describe('Fix 18: Done says why it is off at 0 freezes', () => {
  const streakWith = (freezeUsed: boolean) => ({
    current_streak: 5,
    longest_streak: 20,
    total_days: 20,
    last_gym_date: null,
    freeze_used: freezeUsed,
    last_freeze_date: freezeUsed ? '2026-11-10' : null,
  });
  const done = (tree: ReturnType<typeof renderWithInsets>) =>
    findAll(tree, (p) => p.accessibilityLabel === en.common.done && typeof p.onPress === 'function')[0];

  test('1 freeze: no reason line, and Done is enabled', async () => {
    // The server freezes only the day after the last workout (round 1366).
    mockStreak.mockResolvedValue({ ...streakWith(false), last_gym_date: addDays(todayISO(), -1) });
    const tree = renderWithInsets();
    await settle();
    expect(allText(tree)).not.toContain(en.gymStreak.noFreezes);
    expect(done(tree).props.disabled).toBeFalsy();
  });

  test('0 freezes: the reason line shows, and Done is disabled', async () => {
    mockStreak.mockResolvedValue(streakWith(true));
    const tree = renderWithInsets();
    await settle();
    expect(allText(tree)).toContain(en.gymStreak.noFreezes);
    expect(done(tree).props.disabled).toBe(true);
  });
});

// Row 40 item (3): the freeze snowflake is the Icon primitive's SF Symbol in
// both states, never a text or emoji glyph.
describe('Row 40: the freeze snowflake is a vector icon', () => {
  const snowflakes = (tree: ReturnType<typeof renderWithInsets>) =>
    findAll(tree, (p) => p.name === 'snowflake' && p.tintColor !== undefined);

  test.each([
    ['a freeze available', false],
    ['no freeze available', true],
  ])('%s: the SF Symbol snowflake and no glyph', async (_label, freezeUsed) => {
    mockStreak.mockResolvedValue({
      current_streak: 5,
      longest_streak: 20,
      total_days: 20,
      last_gym_date: null,
      freeze_used: freezeUsed,
      last_freeze_date: freezeUsed ? '2026-11-10' : null,
    });
    const tree = renderWithInsets();
    await settle();
    const icons = snowflakes(tree);
    expect(icons.length).toBeGreaterThan(0);
    expect(icons.every((n) => n.props.size === 44)).toBe(true);
    expect(allText(tree)).not.toMatch(/[\u2744\u2745\u2746\u2603]/);
  });
});
