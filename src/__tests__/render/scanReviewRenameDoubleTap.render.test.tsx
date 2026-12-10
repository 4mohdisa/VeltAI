// ScanReviewCard (src/components/food/scan/ScanReviewCard.tsx), shown on the Food tab: a
// reviewed item's name opens the food detail sheet once. Two quick taps used to push it twice.
import { router } from 'expo-router';

import { ScanReviewCard, type ReviewItem } from '@/components/food/scan/ScanReviewCard';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

// The same mock as scanCards.strings.render.test.tsx.
jest.mock('@/lib/api', () => ({
  api: {
    foodLogs: { portionMemory: () => Promise.resolve({ found: false, typical_weight_g: null }) },
    scan: { calibration: () => Promise.resolve({ factors: [] }) },
  },
}));

const item: ReviewItem = {
  id: 'i1',
  name: 'Rice',
  estimatedWeightG: 200,
  weightG: 200,
  confidence: 90,
  scanSessionId: 's1',
  calories: 260,
  protein: 5,
  carbs: 56,
  fat: 1,
};

test('two quick taps on a reviewed item name open the detail sheet once', async () => {
  const tree = renderScreen(<ScanReviewCard items={[item]} onWeightChange={jest.fn()} onDiscard={jest.fn()} onSaveAll={jest.fn()} />);
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
  (router.push as jest.Mock).mockClear();

  const label = en.scanCards.renameLabel.replace('{{name}}', item.name);
  const rename = findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onPress === 'function')[0].props.onPress as () => void;
  act(() => {
    rename();
    rename();
  });

  // Was 2: the second tap pushed the sheet again.
  expect((router.push as jest.Mock).mock.calls.map(([href]) => href).join(',')).toBe('/food/detail');
  act(() => tree.unmount());
});
