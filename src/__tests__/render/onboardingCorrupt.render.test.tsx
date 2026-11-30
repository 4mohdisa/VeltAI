// Corrupt saved onboarding answers (PHASE4_ROWS.md row 31). EXECUTES the real
// launch gate (src/app/index.tsx) over the real onboarding store while it reads
// lume.onboarding back. A value that cannot be read, parsed or used counts as no
// saved answers: the store finishes loading and the gate opens onboarding. A
// valid value still routes as before. Clerk and the API client are mocked.
import { Text } from 'react-native';
import * as SecureStore from 'expo-secure-store';

import Index from '@/app/index';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { act, renderScreen } from './helpers';

jest.mock('expo-router', () => {
  const { Text: MockText } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
    Redirect: ({ href }: { href: string }) => <MockText>{`redirect:${href}`}</MockText>,
    useLocalSearchParams: () => ({}),
    usePathname: () => '/',
    Href: {},
  };
});

jest.mock('@/components/display/LoadingSkeleton', () => ({ SkeletonList: () => null }));
jest.mock('@/lib/auth/clerkEnv', () => ({ isClerkEnabled: () => true }));

let mockSignedIn = false;
jest.mock('@clerk/clerk-expo', () => ({ useAuth: () => ({ isSignedIn: mockSignedIn }) }));

const mockGet = jest.fn();
jest.mock('@/lib/api', () => ({ api: { onboarding: { get: (...args: unknown[]) => mockGet(...args) } } }));

const KEY = 'lume.onboarding';
const ROOT = '/onboarding';
const SAVED_STEP = '/onboarding/measurements';
const SAVED = { goal: 'lose', age: 30, cuisines: ['western'], last_step: SAVED_STEP, completed: false };

const record = (state: unknown) => JSON.stringify({ state, version: 0 });

async function launch(): Promise<string | null> {
  void useOnboardingStore.persist.rehydrate();
  const tree = renderScreen(<Index />);
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  expect(useOnboardingStore.persist.hasHydrated()).toBe(true);
  const redirect = tree.root.findAllByType(Text).find((n) => String(n.props.children).startsWith('redirect:'));
  return redirect ? String(redirect.props.children).slice('redirect:'.length) : null;
}

function expectNoAnswers() {
  expect(useOnboardingStore.getState()).toEqual(useOnboardingStore.getInitialState());
}

beforeEach(() => {
  mockSignedIn = false;
  mockGet.mockReset().mockResolvedValue({ completed: false });
  useOnboardingStore.setState(useOnboardingStore.getInitialState(), true);
});

describe.each([
  ['an empty string', ''],
  ['text that is not JSON', 'not json'],
  ['JSON cut short', record(SAVED).slice(0, -5)],
  ['null', 'null'],
  ['a number', '5'],
  ['an array', '[]'],
  ['no state', '{"version":0}'],
  ['a null state', record(null)],
  ['a text state', record('abc')],
  ['an array state', record(['lose'])],
  ['a step that is not text', record({ ...SAVED, last_step: 5 })],
  ['a completed flag that is not a boolean', record({ ...SAVED, completed: 'false' })],
  ['a completed flag that is null', record({ ...SAVED, completed: null })],
  ['an age that is not a number', record({ ...SAVED, age: '30' })],
  ['a goal that is not text', record({ ...SAVED, goal: {} })],
  ['cuisines that are not a list', record({ ...SAVED, cuisines: null })],
  ['a cuisine that is not text', record({ ...SAVED, cuisines: [null] })],
])('%s', (_name, value) => {
  beforeEach(() => SecureStore.setItemAsync(KEY, value));

  test('signed out, opens onboarding from the start', async () => {
    expect(await launch()).toBe(ROOT);
    expectNoAnswers();
  });

  test('signed in, asks the server, then opens onboarding from the start', async () => {
    mockSignedIn = true;
    expect(await launch()).toBe(ROOT);
    expect(mockGet).toHaveBeenCalledTimes(1);
    expectNoAnswers();
  });
});

test('a value the Keychain refuses to read opens onboarding from the start', async () => {
  await SecureStore.setItemAsync(KEY, record(SAVED));
  const read = jest.spyOn(SecureStore, 'getItemAsync').mockRejectedValue(new Error('keychain'));
  expect(await launch()).toBe(ROOT);
  expectNoAnswers();
  read.mockRestore();
});

test('a corrupt value still sends an account the server has onboarded to the tabs', async () => {
  await SecureStore.setItemAsync(KEY, 'not json');
  mockSignedIn = true;
  mockGet.mockResolvedValue({ completed: true });
  expect(await launch()).toBe('/(tabs)');
});

test('the next answer replaces a corrupt value', async () => {
  await SecureStore.setItemAsync(KEY, 'not json');
  await launch();
  useOnboardingStore.getState().setGoal('muscle');
  const kept = JSON.parse((await SecureStore.getItemAsync(KEY)) as string);
  expect(kept.state).toMatchObject({ goal: 'muscle', last_step: null });
});

test.each([false, true])('a valid value resumes at the saved step (signed in: %s)', async (signedIn) => {
  mockSignedIn = signedIn;
  await SecureStore.setItemAsync(KEY, record(SAVED));
  expect(await launch()).toBe(SAVED_STEP);
  // SAVED is an older build's record: the answers it does not name keep their defaults.
  expect(useOnboardingStore.getState()).toMatchObject({ ...SAVED, training_days: 'days_3_4', account: null });
});

test('every answer this build saves is read back', async () => {
  const store = useOnboardingStore.getState();
  store.setGoal('lose');
  store.setActivity('light');
  store.setTrainingDays('days_5_plus');
  store.setCuisines(['african']);
  store.setDietaryReqs(['halal']);
  store.setMeasurements({
    age: 30, sex: 'other', height_cm: 180.34, weight_kg: 80, target_weight_kg: 75,
    height_unit: 'ftin', weight_unit: 'lb', height_ft_text: '5', height_in_text: '11',
  });
  store.setCalorieTarget(2000);
  store.setBodyType('average');
  store.setLastStep(SAVED_STEP);
  useOnboardingStore.setState({ account: 'user_a' });
  const answers = useOnboardingStore.getState();
  const saved = (await SecureStore.getItemAsync(KEY)) as string;
  useOnboardingStore.setState(useOnboardingStore.getInitialState(), true);
  await SecureStore.setItemAsync(KEY, saved);

  expect(await launch()).toBe(SAVED_STEP);
  expect(useOnboardingStore.getState()).toEqual(answers);
});

test('a valid completed value opens the tabs', async () => {
  mockSignedIn = true;
  await SecureStore.setItemAsync(KEY, record({ ...SAVED, completed: true }));
  expect(await launch()).toBe('/(tabs)');
});
