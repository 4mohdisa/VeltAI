// PHASE4_ROWS.md row 31, item 16: Connected apps (src/app/profile/integrations.tsx) shows and
// changes only the account signed in. Real screen and queue; the api, the browser and analytics
// are mocked.
import * as WebBrowser from 'expo-web-browser';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import IntegrationsScreen from '@/app/profile/integrations';
import { Skeleton } from '@/components/display/LoadingSkeleton';
import { useToastStore } from '@/components/display/toastStore';
import { track } from '@/lib/analytics';
import { APP_SCHEME } from '@/lib/appVersion';
import en from '@/lib/i18n/locales/en.json';
import { closeQueueSession, setQueueAccount } from '@/lib/offline/queue';
import { setItem } from '@/lib/storage/secureStore';
import { pickFrom } from '../helpers/seededPick';
import { act, allText, buttonWithTitle, findAll, renderScreen, unmountAll } from './helpers';

const mockList = jest.fn();
const mockConnect = jest.fn();
const mockSync = jest.fn();
const mockDisconnect = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    integrations: {
      list: () => mockList(),
      connectStrava: () => mockConnect(),
      connectWhoop: jest.fn(),
      syncStrava: () => mockSync(),
      syncWhoop: jest.fn(),
      disconnect: (provider: string) => mockDisconnect(provider),
    },
  },
}));

jest.mock('expo-web-browser', () => ({ openAuthSessionAsync: jest.fn(), dismissAuthSession: jest.fn() }));
jest.mock('@/lib/analytics', () => ({ ...jest.requireActual('@/lib/analytics'), track: jest.fn() }));
jest.mock('@/lib/storage/secureStore', () => ({
  ...jest.requireActual('@/lib/storage/secureStore'),
  setItem: jest.fn().mockResolvedValue(true),
}));
jest.mock('@/components/display/LoadingSkeleton', () => ({
  Skeleton: () => null,
  SkeletonCard: () => null,
  SkeletonList: () => null,
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};
const copy = en.profile.integrations;
const CONNECT = copy.connect.replace('{{name}}', 'Strava');
const CONNECTED = [{ provider: 'strava', connected: true, last_sync_at: null }];
const NONE: typeof CONNECTED = [];
const RETURN_TO = `${APP_SCHEME}://integrations/strava/`;
const browser = jest.mocked(WebBrowser.openAuthSessionAsync);
const closePage = jest.mocked(WebBrowser.dismissAuthSession);

type Tree = ReturnType<typeof renderScreen>;

const settleAfter = (step: () => unknown) =>
  act(async () => {
    await step();
    await new Promise((r) => setImmediate(r));
  });

/** The mock's next request stays on the wire until it is answered or fails. */
function hold(mock: jest.Mock) {
  let answer: (body: unknown) => void = () => undefined;
  let fail: () => void = () => undefined;
  mock.mockReturnValueOnce(
    new Promise((resolve, reject) => {
      answer = resolve;
      fail = () => reject(new Error('offline'));
    }),
  );
  return { answer: (body: unknown) => answer(body), fail: () => fail() };
}

async function render() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <IntegrationsScreen />
    </SafeAreaProvider>,
  );
  await settleAfter(() => undefined);
  return tree;
}

const press = (tree: Tree, title: string) =>
  settleAfter(() => {
    (buttonWithTitle(tree, title)?.props.onPress as () => void)();
  });

const toast = () => useToastStore.getState().current;

function expectLoading(tree: Tree) {
  expect(tree.root.findAllByType(Skeleton)).toHaveLength(2);
  expect(allText(tree)).not.toContain(en.integrationsDetails.loadFailed);
  expect(buttonWithTitle(tree, copy.disconnect)).toBeUndefined();
}

/** B's list is read, and shows B with nothing connected and nothing working. */
async function expectOnlyB(tree: Tree, listOfB: ReturnType<typeof hold>) {
  expectLoading(tree);
  await settleAfter(() => listOfB.answer(NONE));
  expectB(tree);
}

function expectB(tree: Tree) {
  expect(allText(tree)).not.toContain(en.integrationsDetails.loadFailed);
  expect(buttonWithTitle(tree, copy.disconnect)).toBeUndefined();
  expect(buttonWithTitle(tree, CONNECT)?.props.loading).toBe(false);
}

/** The switch to B, with the queue still storing it until `finish`. */
async function startSwitch() {
  let store: (isSaved: boolean) => void = () => undefined;
  jest.mocked(setItem).mockReturnValueOnce(new Promise((resolve) => (store = resolve)));
  let switching: Promise<void> | undefined;
  await settleAfter(() => {
    switching = setQueueAccount('user-b');
  });
  return () =>
    settleAfter(() => {
      store(true);
      return switching;
    });
}

const LEAVING: [string, () => Promise<void>][] = [
  ['a switch to B', () => setQueueAccount('user-b')],
  ['a sign-out', closeQueueSession],
];

beforeEach(async () => {
  mockList.mockReset().mockResolvedValue(CONNECTED);
  mockConnect.mockReset();
  mockSync.mockReset();
  mockDisconnect.mockReset();
  browser.mockReset();
  closePage.mockReset();
  jest.mocked(track).mockClear();
  useToastStore.setState({ current: null });
  await setQueueAccount('user-a');
});

afterEach(async () => {
  unmountAll();
  await setQueueAccount(null);
});

const ACTIONS = [
  { name: 'sync', title: copy.syncNow, list: CONNECTED, mock: mockSync, body: { imported: 1, skipped: 0 } },
  { name: 'disconnect', title: copy.disconnect, list: CONNECTED, mock: mockDisconnect, body: { disconnected: true } },
  { name: 'connect', title: CONNECT, list: NONE, mock: mockConnect, body: { url: 'https://strava.test/a' } },
];

describe.each(LEAVING)('%s', (_label, leave) => {
  test("after A's list: it was shown, and goes", async () => {
    const tree = await render();
    expect(buttonWithTitle(tree, copy.disconnect)).toBeDefined();
    const listOfB = hold(mockList);
    await settleAfter(leave);
    await expectOnlyB(tree, listOfB);
  });

  test("after A's list failed: the notice goes", async () => {
    hold(mockList).fail();
    const tree = await render();
    expect(allText(tree)).toContain(en.integrationsDetails.loadFailed);
    const listOfB = hold(mockList);
    await settleAfter(leave);
    await expectOnlyB(tree, listOfB);
  });

  test.each(['answer', 'fail'] as const)("before A's list is in (%s): it is dropped", async (end) => {
    const listOfA = hold(mockList);
    const tree = await render();
    const listOfB = hold(mockList);
    await settleAfter(leave);
    await settleAfter(() => listOfA[end](CONNECTED));
    await expectOnlyB(tree, listOfB);
  });

  test.each([0, 1, 2, 3, 4, 6, 10])("%i microtasks after A's list, in the same tick: only B is left", async (ticks) => {
    const listOfA = hold(mockList);
    const tree = await render();
    const listOfB = hold(mockList);
    await settleAfter(async () => {
      listOfA.answer(CONNECTED);
      for (let i = 0; i < ticks; i++) await Promise.resolve();
      await leave();
    });
    await expectOnlyB(tree, listOfB);
  });

  describe.each(ACTIONS)("before A's $name is in", ({ title, list, mock, body }) => {
    test.each(['answer', 'fail'] as const)('%s: no toast, browser, event or extra read', async (end) => {
      mockList.mockResolvedValue(list);
      const tree = await render();
      const request = hold(mock);
      await press(tree, title);
      const listOfB = hold(mockList);
      await settleAfter(leave);
      await settleAfter(() => request[end](body));
      expect(toast()).toBeNull();
      expect(browser).not.toHaveBeenCalled();
      expect(track).not.toHaveBeenCalled();
      expect(mockList).toHaveBeenCalledTimes(2);
      await expectOnlyB(tree, listOfB);
    });
  });

  test('before the browser is done: the page closes, with no event and no extra read', async () => {
    mockList.mockResolvedValue(NONE);
    mockConnect.mockResolvedValue({ url: 'https://strava.test/a' });
    const tree = await render();
    const page = hold(browser as unknown as jest.Mock);
    await press(tree, CONNECT);
    expect(browser).toHaveBeenCalledTimes(1);
    expect(closePage).not.toHaveBeenCalled();
    const listOfB = hold(mockList);
    await settleAfter(leave);
    expect(closePage).toHaveBeenCalledTimes(1);
    await settleAfter(() => page.answer({ type: 'success', url: `${RETURN_TO}success` }));
    expect(track).not.toHaveBeenCalled();
    expect(mockList).toHaveBeenCalledTimes(2);
    await expectOnlyB(tree, listOfB);
  });

  test('before the list read again after a disconnect is in: it is dropped', async () => {
    mockDisconnect.mockResolvedValue({ disconnected: true });
    const tree = await render();
    const listAgain = hold(mockList);
    await press(tree, copy.disconnect);
    const listOfB = hold(mockList);
    await settleAfter(leave);
    await settleAfter(() => listAgain.answer(CONNECTED));
    await expectOnlyB(tree, listOfB);
  });
});

describe('while the queue still stores the switch to B', () => {
  test.each(['answer', 'fail'] as const)("A's list (%s) changes nothing", async (end) => {
    const listOfA = hold(mockList);
    const tree = await render();
    const finish = await startSwitch();
    await settleAfter(() => listOfA[end](CONNECTED));
    expectLoading(tree);
    const listOfB = hold(mockList);
    await finish();
    await expectOnlyB(tree, listOfB);
  });

  test.each(ACTIONS.flatMap((action) => (['answer', 'fail'] as const).map((end) => ({ ...action, end }))))(
    "A's $name ($end) changes nothing",
    async ({ title, list, mock, body, end }) => {
      mockList.mockResolvedValue(list);
      const tree = await render();
      const request = hold(mock);
      await press(tree, title);
      const isWorking = () => findAll(tree, (p) => p.loading === true).length > 0;
      const before = isWorking();
      const finish = await startSwitch();
      await settleAfter(() => request[end](body));
      expect(toast()).toBeNull();
      expect(browser).not.toHaveBeenCalled();
      expect(mockList).toHaveBeenCalledTimes(1);
      expect(isWorking()).toBe(before);
      const listOfB = hold(mockList);
      await finish();
      await expectOnlyB(tree, listOfB);
    },
  );
});

describe('in the same account', () => {
  test('a late list is shown', async () => {
    const listOfA = hold(mockList);
    const tree = await render();
    expectLoading(tree);
    await settleAfter(() => setQueueAccount('user-a'));
    await settleAfter(() => listOfA.answer(CONNECTED));
    expect(buttonWithTitle(tree, copy.disconnect)).toBeDefined();
  });

  test('a disconnect is told, and the list read again', async () => {
    mockDisconnect.mockResolvedValue({ disconnected: true });
    const tree = await render();
    mockList.mockResolvedValue(NONE);
    await press(tree, copy.disconnect);
    expect(mockDisconnect).toHaveBeenCalledWith('strava');
    expect(toast()).toMatchObject({ message: copy.disconnected.replace('{{name}}', 'Strava'), tone: 'info' });
    expectB(tree);
  });

  test.each([
    { title: copy.syncNow, list: CONNECTED, mock: mockSync, message: copy.syncFailed },
    { title: copy.disconnect, list: CONNECTED, mock: mockDisconnect, message: copy.disconnectFailed },
    { title: CONNECT, list: NONE, mock: mockConnect, message: copy.connectFailed },
  ])('a failed $title is told, and is no longer working', async ({ title, list, mock, message }) => {
    mockList.mockResolvedValue(list);
    mock.mockRejectedValueOnce(new Error('offline'));
    const tree = await render();
    await press(tree, title);
    expect(toast()).toMatchObject({ message: message.replace('{{name}}', 'Strava'), tone: 'error' });
    expect(findAll(tree, (p) => p.loading === true)).toHaveLength(0);
    expect(mockList).toHaveBeenCalledTimes(1);
  });

  test('a sync is told', async () => {
    mockSync.mockResolvedValueOnce({ imported: 3, skipped: 1 });
    const tree = await render();
    await press(tree, copy.syncNow);
    expect(toast()).toMatchObject({ message: 'Strava: imported 3, skipped 1.', tone: 'success' });
    expect(mockList).toHaveBeenCalledTimes(2);
  });

  test.each([
    { end: 'success', page: { type: 'success', url: `${RETURN_TO}success` }, events: 1, failed: false },
    { end: 'error', page: { type: 'success', url: `${RETURN_TO}error` }, events: 0, failed: true },
    { end: 'cancel', page: { type: 'cancel' }, events: 0, failed: false },
  ])('a connect that ends in $end is counted $events times, and the list read again', async ({ page, events, failed }) => {
    mockList.mockResolvedValue(NONE);
    mockConnect.mockResolvedValue({ url: 'https://strava.test/a' });
    browser.mockResolvedValueOnce(page as never);
    const tree = await render();
    await press(tree, CONNECT);
    expect(browser.mock.calls[0]).toEqual(['https://strava.test/a', RETURN_TO]);
    expect(track).toHaveBeenCalledTimes(events);
    expect(toast()).toEqual(
      failed ? expect.objectContaining({ message: copy.connectFailed.replace('{{name}}', 'Strava'), tone: 'error' }) : null,
    );
    expect(mockList).toHaveBeenCalledTimes(2);
    expectB(tree);
    await settleAfter(() => setQueueAccount('user-b'));
    expect(closePage).not.toHaveBeenCalled();
  });
});

// Round 983: the row 23 Maestro walk (open the page, switch account, come back, tap Connect,
// go back) in a seeded random order, three rounds per seed. The provider's page opens only
// for the account signed in when Connect was tapped, closes when that account leaves, and a
// late answer from it counts for nothing.
describe('a random walk over switches, Connect and leaving the page', () => {
  const STEPS = ['switch', 'connect then back', 'connect then switch', 'leave and return'] as const;

  test.each([1, 983, 20261203])('seed %i', async (seed) => {
    const pick = pickFrom(seed);
    let account = 'user-a';
    const opened: string[] = [];
    let closes = 0;
    mockList.mockResolvedValue(NONE);
    mockConnect.mockImplementation(() => Promise.resolve({ url: `https://strava.test/${account}` }));
    let tree = await render();

    const switchAccount = async () => {
      account = account === 'user-a' ? 'user-b' : 'user-a';
      await settleAfter(() => setQueueAccount(account));
    };

    for (let round = 0; round < 3; round++) {
      for (const step of STEPS.map(() => pick(STEPS))) {
        if (step === 'switch') await switchAccount();
        if (step === 'leave and return') {
          unmountAll();
          tree = await render();
        }
        if (step === 'connect then back') {
          browser.mockResolvedValueOnce({ type: 'cancel' } as never);
          await press(tree, CONNECT);
          opened.push(account);
        }
        if (step === 'connect then switch') {
          const page = hold(browser as unknown as jest.Mock);
          await press(tree, CONNECT);
          opened.push(account);
          await switchAccount();
          closes++;
          await settleAfter(() => page.answer({ type: 'success', url: `${RETURN_TO}success` }));
        }
        expect({ seed, round, step, closes: closePage.mock.calls.length }).toEqual({ seed, round, step, closes });
        expect(browser.mock.calls.map(([url]) => url)).toEqual(opened.map((who) => `https://strava.test/${who}`));
        expect(track).not.toHaveBeenCalled();
        expect(toast()).toBeNull();
        expectB(tree);
      }
    }
    expect(closes).toBeGreaterThan(0);
  });
});
