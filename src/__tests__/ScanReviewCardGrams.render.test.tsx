// ScanReviewCard (src/components/food/scan/ScanReviewCard.tsx): every gram figure
// (weight slider, top and side view and their labels, typical hint) shows one
// decimal with the app language's separators. Network mocked.
import { ScanReviewCard, type ReviewItem } from '@/components/food/scan/ScanReviewCard';
import i18n from '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import fr from '@/lib/i18n/locales/fr.json';
import { act, allText, findAll, renderScreen } from './render/helpers';

jest.mock('@/lib/api', () => ({
  api: {
    foodLogs: { portionMemory: () => Promise.resolve({ found: true, typical_weight_g: 12.5 }) },
    scan: { calibration: () => Promise.resolve({ factors: [] }) },
  },
}));

const base = { confidence: 90, scanSessionId: 's1', calories: 100, protein: 5, carbs: 10, fat: 2 };
const items: ReviewItem[] = [
  { ...base, id: 'i1', name: 'Roast', estimatedWeightG: 1250.5, weightG: 1250.5, needsConfirmation: true, alternateWeightG: 12.5 },
  { ...base, id: 'i2', name: 'Sauce', estimatedWeightG: 12.5, weightG: 12.5 },
];

async function renderCard() {
  const tree = renderScreen(<ScanReviewCard items={items} onWeightChange={() => {}} onDiscard={() => {}} onSaveAll={() => {}} />);
  await act(async () => {
    await Promise.resolve();
  });
  return tree;
}

afterEach(async () => {
  await act(async () => {
    await i18n.changeLanguage('en');
  });
});

test('gram figures show one decimal and a thousands separator', async () => {
  const tree = await renderCard();
  const text = allText(tree);
  expect(text).toContain('"1,250.5 g"');
  expect(text).toContain('"12.5 g"');
  expect(text).toContain('Top view: 1,250.5 g');
  expect(text).toContain('Side view: 12.5 g');
  expect(text).toContain('Typical for you: 12.5 g');
  const labels = findAll(tree, (p) => typeof p.accessibilityLabel === 'string').map((n) => n.props.accessibilityLabel);
  expect(labels).toContain('Keep 1,250.5 grams');
  expect(labels).toContain('Use 12.5 grams');
});

test('gram figures use the app language decimal mark', async () => {
  await act(async () => {
    await i18n.changeLanguage('fr');
  });
  const text = allText(await renderCard());
  expect(text).toContain(fr.scanCards.sideView.replace('{{grams}}', '12,5'));
  expect(text).toContain('"12,5 g"');
});

test('the slider unit is the shared food.gramsUnit string', async () => {
  // A distinct unit shows the slider reads the key; every locale's value is "g".
  i18n.addResource('en', 'translation', 'food.gramsUnit', 'gm');
  try {
    expect(allText(await renderCard())).toContain('"12.5 gm"');
  } finally {
    i18n.addResource('en', 'translation', 'food.gramsUnit', en.food.gramsUnit);
  }
});
