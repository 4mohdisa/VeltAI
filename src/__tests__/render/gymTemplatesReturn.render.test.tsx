// Row 31: My Workouts stays mounted under New or Edit workout, which saves and goes back.
// Coming back must read the list again, so a new or renamed workout shows; and a quick
// second tap on any of its pushes must not open the next screen twice. Mounts the real
// screen and useTemplates, with @/lib/api mocked and every focus callback captured.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import TemplatesScreen from '@/app/gym/templates';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, findAll, renderScreen } from './helpers';

const mockFocusCallbacks = new Set<() => void>();
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  useFocusEffect: (cb: () => void) => {
    mockFocusCallbacks.add(cb);
    jest.requireActual('react').useEffect(cb, [cb]);
  },
  Href: {},
}));

const mockGetTemplates = jest.fn();
jest.mock('@/lib/api', () => ({
  api: { gym: { getTemplates: (...args: unknown[]) => mockGetTemplates(...args) } },
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({ Skeleton: () => null }));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const template = (id: string, name: string) => ({
  id,
  user_id: 'u1',
  name,
  estimated_duration_minutes: null,
  created_at: '2026-11-01T00:00:00Z',
  updated_at: '2026-11-01T00:00:00Z',
  exercises: [{}],
});

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

async function renderTemplates() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <TemplatesScreen />
    </SafeAreaProvider>,
  );
  await settle();
  return tree;
}

const pressTwice = (onPress: () => void) =>
  act(async () => {
    onPress();
    onPress();
  });

beforeEach(() => {
  mockFocusCallbacks.clear();
  mockGetTemplates.mockReset().mockResolvedValue([template('t1', 'Push day')]);
});

test('coming back after a save shows the new workout', async () => {
  const tree = await renderTemplates();
  expect(allText(tree)).not.toContain('Leg day');

  mockGetTemplates.mockResolvedValue([template('t1', 'Push day'), template('t2', 'Leg day')]);
  act(() => mockFocusCallbacks.forEach((cb) => cb()));
  await settle();

  expect(allText(tree)).toContain('Leg day');
  expect(allText(tree)).toContain('Push day');
});

test('two taps on the + in one frame open New workout once', async () => {
  const tree = await renderTemplates();
  const [plus] = findAll(tree, (p) => p.accessibilityLabel === en.gymTemplates.newWorkoutLabel && typeof p.onPress === 'function');
  await pressTwice(plus.props.onPress as () => void);
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/gym/new-template');
});

test('two taps on a workout card in one frame open it once', async () => {
  const tree = await renderTemplates();
  const [card] = findAll(tree, (p) => p.accessibilityLabel === 'Push day' && typeof p.onPress === 'function');
  await pressTwice(card.props.onPress as () => void);
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/gym/new-template?id=t1');
});
