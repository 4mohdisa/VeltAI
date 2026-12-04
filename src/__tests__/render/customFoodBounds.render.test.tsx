// Custom food (src/app/food/custom-food.tsx): a macro past the server's per-entry bound
// (ENTRY_LIMITS.macroG, src/lib/food/entryLimits.ts) blocks the save as calories do, and says
// why. Calories over the bound and values within it are covered in customFood.limits.render.test.tsx;
// the saved-food edit ("Save changes" on the detail sheet) in oversizedSecondarySaves.render.test.tsx.
import CustomFoodScreen from '@/app/food/custom-food';
import { useFoodStore } from '@/lib/data/foodStore';
import { ENTRY_LIMITS } from '@/lib/food/entryLimits';
import en from '@/lib/i18n/locales/en.json';
import { act, buttonWithTitle, findAll, renderScreen, unmountAll } from './helpers';

const mockRunOrQueue = jest.fn();
jest.mock('@/lib/offline/queue', () => ({
  ...jest.requireActual('@/lib/offline/queue'),
  runOrQueue: (...args: unknown[]) => mockRunOrQueue(...args),
}));

const mockShowToast = jest.fn();
jest.mock('@/components/display/toastStore', () => ({
  ...jest.requireActual('@/components/display/toastStore'),
  showToast: (...args: unknown[]) => mockShowToast(...args),
}));

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({}),
  usePathname: () => '/food/custom-food',
}));

beforeEach(() => {
  useFoodStore.getState().reset();
  mockRunOrQueue.mockReset().mockReturnValue(new Promise(() => {}));
  mockShowToast.mockClear();
});
afterEach(unmountAll);

test.each([en.labelScan.protein, en.labelScan.carbs, en.labelScan.fat, en.labelScan.fibre])(
  '%s past the bound: no save, nothing queued, and the reason is shown',
  (macroLabel) => {
    const tree = renderScreen(<CustomFoodScreen />);
    const field = (label: string) => findAll(tree, (p) => p.label === label && typeof p.onChangeText === 'function')[0];
    act(() => {
      (field(en.food.nameField).props.onChangeText as (v: string) => void)('Feast');
      (field(en.customFood.caloriesLabel).props.onChangeText as (v: string) => void)('500');
      (field(macroLabel).props.onChangeText as (v: string) => void)(String(ENTRY_LIMITS.macroG + 1));
    });
    const saved = useFoodStore.getState().savedFoods;
    act(() => (buttonWithTitle(tree, en.customFood.saveButton)!.props.onPress as () => void)());

    expect(mockRunOrQueue).not.toHaveBeenCalled();
    expect(useFoodStore.getState().savedFoods).toBe(saved);
    expect(mockShowToast).toHaveBeenCalledWith({ message: en.labelScan.amountTooLarge, tone: 'error' });
  },
);
