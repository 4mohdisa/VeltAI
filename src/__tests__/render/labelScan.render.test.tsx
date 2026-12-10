// Nutrition-label scan screen (PHASE2_ROWS.md row 6 "Scan: barcode, label,
// photo", label part) — no render test executed this screen before
// (apiSurface.test.ts only asserts api.scan.label exists; phase14Regression
// only greps source text for call ordering). This EXECUTES the real screen:
// src/app/food/label-scan.tsx, which calls `api.scan.label` directly — there
// is no `@/lib/data/scan.ts` wrapper for the label path (only the barcode and
// camera-scan paths go through that module) — so the mock here targets
// `@/lib/api`'s `api.scan` the same way recipeLog.render.test.tsx mocks
// `api.recipes`.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import LabelScanScreen from '@/app/food/label-scan';
import { hasAiConsent } from '@/lib/ai/consent';
import { ApiError } from '@/lib/api';
import { useToastStore } from '@/components/display/toastStore';
import { __resetForTests, setQueueAccount } from '@/lib/offline/queue';
import { act, allText, findAll, renderScreen } from './helpers';

// The capture viewfinder renders CaptureGuidanceOverlay, which reads
// useSafeAreaInsets — unlike barcode-scan.tsx (plain SafeAreaView only),
// this needs a real provider in the tree (same pattern as recipeLog.render
// .test.tsx's MealsScreen wrap).
const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const mockScanLabel = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    ...jest.requireActual('@/lib/api').api,
    scan: { label: (...args: unknown[]) => mockScanLabel(...args) },
  },
}));

// The save is checked at the screen's one write call; the body is its third argument.
const mockSaveFoodLog = jest.fn();
jest.mock('@/lib/data', () => ({
  ...jest.requireActual('@/lib/data'),
  saveFoodLog: (...args: unknown[]) => mockSaveFoodLog(...args),
}));

jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonCard: () => null,
  SkeletonList: () => null,
}));

// Consent is granted here unless a test says otherwise, so the capture path
// under test is reached; without it the screen opens /ai-consent instead
// (same stand-in as aiQuery.render.test.tsx / photoScan.render.test.tsx).
jest.mock('@/lib/ai/consent', () => ({
  hasAiConsent: jest.fn(() => Promise.resolve(true)),
}));

// CameraView is a native component with no jest-env implementation. Unlike
// barcodeScan.render.test.tsx (which drives a dev-only "Simulate scan"
// button), this screen's capture button calls `cameraRef.current
// ?.takePictureAsync(...)` directly with no such dev affordance, so the stub
// must actually back the ref: a forwardRef component that exposes
// takePictureAsync via useImperativeHandle, the minimum needed to drive the
// real onPress handler.
const mockTakePicture = jest.fn();
jest.mock('expo-camera', () =>
  jest.requireActual<typeof import('./cameraMock')>('./cameraMock').cameraMock(() => mockTakePicture),
);

const settle = async () => {
  await act(async () => {
    await new Promise((r) => setImmediate(r));
  });
};

const pressCapture = (tree: ReturnType<typeof renderScreen>) => {
  act(() => {
    (findAll(tree, (p) => p.accessibilityLabel === 'Capture label')[0].props.onPress as () => void)();
  });
};

beforeEach(() => {
  mockSaveFoodLog.mockReset().mockResolvedValue({ id: 'row-1' });
  mockScanLabel.mockClear();
  mockTakePicture.mockClear();
  useToastStore.getState().dismiss();
});

test('capturing a label calls api.scan.label and the review screen shows the parsed per-serving nutrition', async () => {
  mockTakePicture.mockResolvedValue({ base64: 'b64-label' });
  mockScanLabel.mockResolvedValue({
    food_name: 'Rolled Oats',
    serving_size_g: 40,
    calories_per_100g: 370,
    protein_per_100g: 13,
    carbs_per_100g: 60,
    fat_per_100g: 7,
    fibre_per_100g: 10,
    confidence: 90,
  });

  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <LabelScanScreen />
    </SafeAreaProvider>,
  );
  pressCapture(tree);
  await settle();
  await settle();

  expect(mockScanLabel).toHaveBeenCalledWith('b64-label');
  expect(allText(tree)).toContain('Nutrition Label Scanned');
  expect(allText(tree)).toContain('High confidence');

  expect(findAll(tree, (p) => p.accessibilityLabel === 'Food name')[0].props.value).toBe('Rolled Oats');
  expect(findAll(tree, (p) => p.accessibilityLabel === 'Serving size')[0].props.value).toBe('40');
  expect(findAll(tree, (p) => p.accessibilityLabel === 'Calories per serving')[0].props.value).toBe('148');
  expect(findAll(tree, (p) => p.accessibilityLabel === 'Protein (g)')[0].props.value).toBe('5.2');
  expect(findAll(tree, (p) => p.accessibilityLabel === 'Carbs (g)')[0].props.value).toBe('24');
  expect(findAll(tree, (p) => p.accessibilityLabel === 'Fat (g)')[0].props.value).toBe('2.8');
  expect(findAll(tree, (p) => p.accessibilityLabel === 'Fibre (g)')[0].props.value).toBe('4');
});

test('a failed label scan shows the empty review with a low-confidence badge and an error toast, without crashing', async () => {
  mockTakePicture.mockResolvedValue({ base64: 'b64-bad' });
  mockScanLabel.mockRejectedValue(new Error('503'));

  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <LabelScanScreen />
    </SafeAreaProvider>,
  );
  pressCapture(tree);
  await settle();
  await settle();

  expect(mockScanLabel).toHaveBeenCalledWith('b64-bad');
  expect(allText(tree)).toContain('Nutrition Label Scanned');
  expect(allText(tree)).toContain('Low confidence');
  expect(findAll(tree, (p) => p.accessibilityLabel === 'Calories per serving')[0].props.value).toBe('');
  expect(useToastStore.getState().current).toMatchObject({
    message: 'Couldn’t read the label — enter values manually',
    tone: 'warn',
  });
});

test('a used-up daily AI allowance shows the server message instead of the read-failed toast, then the empty review', async () => {
  const message = "You've used today's AI allowance. It resets at midnight UTC.";
  mockTakePicture.mockResolvedValue({ base64: 'b64-limit' });
  mockScanLabel.mockRejectedValue(new ApiError(429, message, { code: 'ai_daily_limit_reached' }));

  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <LabelScanScreen />
    </SafeAreaProvider>,
  );
  pressCapture(tree);
  await settle();
  await settle();

  expect(useToastStore.getState().current).toMatchObject({ message, tone: 'info' });
  expect(allText(tree)).toContain('Nutrition Label Scanned');
  expect(findAll(tree, (p) => p.accessibilityLabel === 'Calories per serving')[0].props.value).toBe('');
});

test('without consent, pressing capture opens /ai-consent, takes no photo and sends no scan', async () => {
  (hasAiConsent as jest.Mock).mockResolvedValueOnce(false);
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <LabelScanScreen />
    </SafeAreaProvider>,
  );
  pressCapture(tree);
  await settle();

  expect(router.push).toHaveBeenCalledWith('/ai-consent');
  expect(mockTakePicture).not.toHaveBeenCalled();
  expect(mockScanLabel).not.toHaveBeenCalled();
});

test.each([
  ['an empty fibre field saves no fibre, never 0 g', '', undefined],
  ['a decimal comma in fibre saves as a point', '2,5', 2.5],
])('%s', async (_label, typed, saved) => {
  mockTakePicture.mockResolvedValue({ base64: 'b64-fibre' });
  mockScanLabel.mockResolvedValue({
    food_name: 'Rolled Oats',
    serving_size_g: 100,
    calories_per_100g: 370,
    protein_per_100g: 13,
    carbs_per_100g: 60,
    fat_per_100g: 7,
    fibre_per_100g: 10,
    confidence: 90,
  });
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <LabelScanScreen />
    </SafeAreaProvider>,
  );
  pressCapture(tree);
  await settle();
  await settle();

  act(() => {
    (findAll(tree, (p) => p.accessibilityLabel === 'Fibre (g)' && typeof p.onChangeText === 'function')[0].props.onChangeText as (v: string) => void)(typed);
  });
  await act(async () => {
    (findAll(tree, (p) => p.title === 'Save to food log')[0].props.onPress as () => void)();
    await new Promise((r) => setImmediate(r));
  });

  expect(mockSaveFoodLog).toHaveBeenCalledTimes(1);
  const body = mockSaveFoodLog.mock.calls[0][2] as Record<string, unknown>;
  expect(body.fibre).toBe(saved);
  expect(body.calories).toBe(370);
});

describe('a save still being sent', () => {
  /** Reads a label, then presses Save with the write held; `end` lets it succeed or fail later. */
  async function heldSave() {
    let end = { saved: () => undefined as void, failed: () => undefined as void };
    mockSaveFoodLog.mockReturnValueOnce(
      new Promise((resolve, reject) => {
        end = { saved: () => resolve({ id: 'row-1' }), failed: () => reject(new Error('Bad Request')) };
      }),
    );
    mockTakePicture.mockResolvedValue({ base64: 'b64-held' });
    mockScanLabel.mockResolvedValue({
      food_name: 'Rolled Oats',
      serving_size_g: 100,
      calories_per_100g: 370,
      protein_per_100g: 13,
      carbs_per_100g: 60,
      fat_per_100g: 7,
      confidence: 90,
    });
    const tree = renderScreen(
      <SafeAreaProvider initialMetrics={METRICS}>
        <LabelScanScreen />
      </SafeAreaProvider>,
    );
    pressCapture(tree);
    await settle();
    await settle();
    useToastStore.getState().dismiss();
    jest.mocked(router.replace).mockClear();
    await act(async () => (findAll(tree, (p) => p.title === 'Save to food log')[0].props.onPress as () => void)());
    expect(mockSaveFoodLog).toHaveBeenCalledTimes(1);
    return { tree, end };
  }

  beforeEach(async () => {
    await __resetForTests();
    await setQueueAccount('user-a');
  });
  afterEach(() => act(() => setQueueAccount(null)));

  test('saved after a sign out shows no toast and does not leave', async () => {
    const { end } = await heldSave();
    await act(() => setQueueAccount(null));
    end.saved();
    await settle();
    expect(useToastStore.getState().current).toBeNull();
    expect(router.replace).not.toHaveBeenCalled();
  });

  test('failed after a switch of account shows no failed toast', async () => {
    const { end } = await heldSave();
    await act(() => setQueueAccount('user-b'));
    end.failed();
    await settle();
    expect(useToastStore.getState().current).toBeNull();
  });

  test('saved after a switch of account: the review is gone, so nothing more can be saved', async () => {
    const { tree, end } = await heldSave();
    await act(() => setQueueAccount('user-b'));
    end.saved();
    await settle();
    expect(findAll(tree, (p) => p.title === 'Save to food log').length).toBe(0);
    expect(useToastStore.getState().current).toBeNull();
    expect(router.replace).not.toHaveBeenCalled();
    expect(mockSaveFoodLog).toHaveBeenCalledTimes(1);
  });

  test('two more presses while the save is being sent save nothing more', async () => {
    const { tree, end } = await heldSave();
    const save = () => findAll(tree, (p) => p.title === 'Save to food log')[0].props;
    await act(async () => {
      (save().onPress as () => void)();
      (save().onPress as () => void)();
    });
    end.saved();
    await settle();
    expect(mockSaveFoodLog).toHaveBeenCalledTimes(1);
  });

  test('saved in the same account shows the saved toast and goes to Food once', async () => {
    const { end } = await heldSave();
    end.saved();
    await settle();
    expect(useToastStore.getState().current).toMatchObject({ tone: 'success' });
    expect(router.replace).toHaveBeenCalledTimes(1);
    expect(router.replace).toHaveBeenCalledWith('/(tabs)/food');
  });
});
