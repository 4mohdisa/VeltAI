// PHASE4_ROWS.md row 40: the streak flame is Lume's vector FlameGlyph on the
// streak screen and in the Settings streak card header, never the SF Symbol
// flame, and the streak count still shows.
import type { ReactElement } from 'react';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import type { ReactTestInstance } from 'react-test-renderer';

import StreakDetailScreen from '@/app/gym/streak';
import ProfileScreen from '@/app/profile/index';
import en from '@/lib/i18n/locales/en.json';
import { act, allText, findAll, renderScreen } from './helpers';

// Loaded profile and a 5 day streak, with no network, auth or billing (the
// same set up as settingsPrivacyLink.render.test.tsx).
jest.mock('@/lib/api', () => ({
  api: { profile: { export: jest.fn() } },
}));

jest.mock('@/lib/data', () => ({
  useUserProfile: () => ({ name: 'Sam' }),
  useGym: () => ({
    data: { streak: { current: 5, longest: 9, totalGymDays: 23, freezesAvailable: 1 } },
    isLoading: false,
    error: null,
    refetch: jest.fn(),
  }),
}));

jest.mock('@/lib/auth/appState', () => ({
  useAppState: () => ({ dispatch: jest.fn() }),
}));

jest.mock('@/lib/billing/purchases', () => ({
  hasProEntitlement: () => false,
  isBillingEnabled: () => false,
  restorePurchases: jest.fn(),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

async function render(screen: ReactElement) {
  const tree = renderScreen(<SafeAreaProvider initialMetrics={METRICS}>{screen}</SafeAreaProvider>);
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  return tree;
}

const vectorFlames = (node: ReactTestInstance) => node.findAll((n) => n.props.testID === 'streak-flame');
const sfFlames = (node: ReactTestInstance) =>
  node.findAll((n) => n.props.name === 'flame' || n.props.name === 'flame.fill');

test('the streak screen header shows the vector flame and the count', async () => {
  const tree = await render(<StreakDetailScreen />);
  expect(vectorFlames(tree.root).length).toBeGreaterThan(0);
  expect(sfFlames(tree.root)).toHaveLength(0);
  expect(allText(tree)).toContain('5');
});

test('the Settings streak card header shows the vector flame, not the SF Symbol, and the count', async () => {
  const tree = await render(<ProfileScreen />);
  const header = findAll(tree, (p) => p.title === en.profile.streak && 'glyph' in p)[0];
  expect(header).toBeDefined();
  expect(vectorFlames(header).length).toBeGreaterThan(0);
  expect(sfFlames(header)).toHaveLength(0);
  expect(allText(tree)).toContain('5');
});
