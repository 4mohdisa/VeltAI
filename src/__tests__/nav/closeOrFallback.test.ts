// closeOrFallback (src/lib/nav.ts): a sheet's close goes back to the screen behind
// it, or to the fallback route when nothing is behind it.
import { router } from 'expo-router';

import { closeOrFallback } from '@/lib/nav';

const mockCanGoBack = jest.fn();
jest.mock('expo-router', () => ({ router: { canGoBack: () => mockCanGoBack(), back: jest.fn(), replace: jest.fn() } }));

beforeEach(() => {
  jest.mocked(router.back).mockClear();
  jest.mocked(router.replace).mockClear();
});

test('goes back when there is a screen behind', () => {
  mockCanGoBack.mockReturnValue(true);
  closeOrFallback('/(tabs)/gym');
  expect(router.back).toHaveBeenCalledTimes(1);
  expect(router.replace).not.toHaveBeenCalled();
});

test('replaces to the fallback when nothing is behind', () => {
  mockCanGoBack.mockReturnValue(false);
  closeOrFallback('/(tabs)/gym');
  expect(router.back).not.toHaveBeenCalled();
  expect(router.replace).toHaveBeenCalledWith('/(tabs)/gym');
});
