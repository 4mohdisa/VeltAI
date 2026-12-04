// closeOrFallback (src/lib/nav.ts): a sheet's close goes back to the screen behind
// it, or to the fallback route when nothing is behind it.
import { closeOrFallback } from '@/lib/nav';

jest.mock('expo-router', () => ({ router: {} }));

const fakeRouter = (canGoBack: boolean) => ({ canGoBack: () => canGoBack, back: jest.fn(), replace: jest.fn() });

test('goes back when there is a screen behind', () => {
  const nav = fakeRouter(true);
  closeOrFallback(nav, '/(tabs)/gym');
  expect(nav.back).toHaveBeenCalledTimes(1);
  expect(nav.replace).not.toHaveBeenCalled();
});

test('replaces to the fallback when nothing is behind', () => {
  const nav = fakeRouter(false);
  closeOrFallback(nav, '/(tabs)/gym');
  expect(nav.back).not.toHaveBeenCalled();
  expect(nav.replace).toHaveBeenCalledWith('/(tabs)/gym');
});
