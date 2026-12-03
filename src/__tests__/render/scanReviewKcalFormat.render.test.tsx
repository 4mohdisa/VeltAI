// ScanReviewCard (src/components/food/scan/ScanReviewCard.tsx): the live energy
// figure is formatted for the app language, like every other kcal figure, so a
// scanned dish of 1,250 kcal does not read "1250 kcal". Network mocked.
import { ScanReviewCard, type ReviewItem } from '@/components/food/scan/ScanReviewCard';
import { act, allText, renderScreen } from './helpers';

jest.mock('@/lib/api', () => ({
  api: {
    foodLogs: { portionMemory: () => Promise.resolve({ found: false }) },
    scan: { calibration: () => Promise.resolve({ factors: [] }) },
  },
}));

const item: ReviewItem = {
  id: 'i1',
  name: 'Pizza',
  estimatedWeightG: 500,
  weightG: 500,
  confidence: 90,
  scanSessionId: 's1',
  calories: 1250,
  protein: 50,
  carbs: 150,
  fat: 45,
};

// The card reads portion memory and calibration on mount; let them land inside act.
const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

test('a live energy figure over 999 carries the thousands separator', async () => {
  const tree = renderScreen(
    <ScanReviewCard items={[item]} onWeightChange={() => {}} onDiscard={() => {}} onSaveAll={() => {}} />,
  );
  await settle();
  const text = allText(tree);
  expect(text).toContain('1,250 kcal');
  expect(text).not.toContain('1250 kcal');
});
