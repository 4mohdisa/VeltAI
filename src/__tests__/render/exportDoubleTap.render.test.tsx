// PHASE4_ROWS.md row 31: the "Export my data" row on the main Settings list
// (src/app/profile/index.tsx). Two taps in the same frame export once; once that export
// has answered, the next tap exports again. Same mocks as settingsExport.render.test.tsx.
import { Share } from 'react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import ProfileScreen from '@/app/profile/index';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, findAll, renderScreen } from './helpers';

const mockExport = jest.fn();
jest.mock('@/lib/api', () => ({
  api: { profile: { export: (...args: unknown[]) => mockExport(...args) } },
}));
jest.mock('@/lib/data', () => ({
  useUserProfile: () => ({ name: 'Sam' }),
  useGym: () => ({
    data: { streak: { current: 0, longest: 0, totalGymDays: 0, freezesAvailable: 0 } },
    error: null,
    refetch: jest.fn(),
  }),
}));
jest.mock('@/components/domain/StreakCounter', () => ({ StreakCounter: () => null }));
jest.mock('@/lib/auth/appState', () => ({ useAppState: () => ({ dispatch: jest.fn() }) }));
jest.mock('@/lib/billing/purchases', () => ({
  hasProEntitlement: () => false,
  isBillingEnabled: () => false,
  restorePurchases: jest.fn(),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const EXPORT = { exported_for: 'user_1', food_logs: [{ food_name: 'Oats' }] };

// Export runs only for a signed in account.
beforeEach(() => setQueueAccount('user-a'));

afterEach(async () => {
  jest.restoreAllMocks();
  await setQueueAccount(null);
});

test('"Export my data" exports once for two taps in the same frame, and again after it answers', async () => {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ProfileScreen />
    </SafeAreaProvider>,
  );
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.dismissedAction });
  let answer: () => void = () => undefined;
  mockExport
    .mockReset()
    .mockResolvedValue(EXPORT)
    .mockReturnValueOnce(new Promise((resolve) => (answer = () => resolve(EXPORT))));
  // The row reads "Preparing…" while an export is open, so find it while it reads its title.
  const exportPress = () =>
    findAll(tree, (p) => p.accessibilityRole === 'button' && p.accessibilityLabel === en.settings.exportTitle)[0].props
      .onPress as () => void;

  const press = exportPress();
  act(() => {
    press();
    press();
  });
  expect(mockExport).toHaveBeenCalledTimes(1);

  await act(async () => answer());
  await act(async () => exportPress()());
  expect(mockExport).toHaveBeenCalledTimes(2);
});
