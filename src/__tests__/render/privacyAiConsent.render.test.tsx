// PHASE4_ROWS.md row 5b: the AI processing switch on the Privacy screen
// (src/app/profile/privacy.tsx). On shows when consent was given; turning it
// off withdraws through revokeAiConsent; turning it on opens /ai-consent. Row 31: an answer
// counts only for the account that asked, and consent is read again when the account changes.
// The consent helper and the API client are mocked, the queue is real; no network.
import { router } from 'expo-router';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import PrivacyScreen from '@/app/profile/privacy';
import { useToastStore } from '@/components/display/toastStore';
import { hasAiConsent, revokeAiConsent, WithdrawalNotSavedError } from '@/lib/ai/consent';
import { formatLongDate } from '@/lib/formatting';
import en from '@/lib/i18n/locales/en.json';
import { setQueueAccount } from '@/lib/offline/queue';
import { act, allText, findAll, renderScreen, unmountAll } from './helpers';

const mockGetConsent = jest.fn();
const mockRevokeConsent = jest.fn();
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  api: {
    ai: { getConsent: () => mockGetConsent(), revokeConsent: () => mockRevokeConsent() },
    profile: { export: jest.fn() },
  },
}));

jest.mock('@/lib/ai/consent', () => ({
  ...jest.requireActual('@/lib/ai/consent'),
  hasAiConsent: jest.fn(),
  revokeAiConsent: jest.fn(),
}));

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const CONSENTED_AT = '2026-11-20T10:00:00Z';
const copy = en.settings.privacyDetails;
const consent = hasAiConsent as jest.Mock;
const revoke = revokeAiConsent as jest.Mock;

const settle = () =>
  act(async () => {
    await new Promise((r) => setImmediate(r));
  });

const changeTo = async (account: string | null) => {
  await act(() => setQueueAccount(account));
  await settle();
};

/** Answers not given yet, so that none is left open by a test. */
let held: (() => void)[] = [];

function hold<T>(mock: jest.Mock, unanswered: T) {
  let answer: (value: T) => void = () => undefined;
  let fail: (e: Error) => void = () => undefined;
  mock.mockReturnValueOnce(
    new Promise<T>((resolve, reject) => {
      answer = resolve;
      fail = reject;
    }),
  );
  held.push(() => answer(unanswered));
  return {
    answer: (value: T) => {
      answer(value);
      return settle();
    },
    fail: () => {
      fail(new Error('offline'));
      return settle();
    },
  };
}

beforeEach(async () => {
  await setQueueAccount('user-a');
  mockRevokeConsent.mockReset();
  consent.mockReset();
  revoke.mockReset();
  mockGetConsent.mockReset();
  useToastStore.getState().dismiss();
});

afterEach(async () => {
  unmountAll();
  held.forEach((answer) => answer());
  held = [];
  await settle();
  await setQueueAccount(null);
});

async function render() {
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <PrivacyScreen />
    </SafeAreaProvider>,
  );
  await settle();
  return tree;
}

type Tree = Awaited<ReturnType<typeof render>>;
const aiSwitch = (tree: Tree) =>
  findAll(tree, (p) => p.accessibilityRole === 'switch' && p.accessibilityLabel === copy.aiAllow)[0];

const toggle = async (tree: Tree, on: boolean) => {
  await act(async () => {
    (aiSwitch(tree).props.onValueChange as (v: boolean) => void)(on);
    await new Promise((r) => setImmediate(r));
  });
};

const givenText = copy.aiConsentedOn.replace('{{date}}', formatLongDate(new Date(CONSENTED_AT)));

test('consent on: the switch is on and shows when consent was given', async () => {
  consent.mockResolvedValue(true);
  mockGetConsent.mockResolvedValue({ consented: true, consented_at: CONSENTED_AT });
  const tree = await render();

  expect(aiSwitch(tree).props.value).toBe(true);
  expect(allText(tree)).toContain(givenText);
});

test('consent off: the switch is off, shows no date, and turning it on opens /ai-consent', async () => {
  consent.mockResolvedValue(false);
  mockGetConsent.mockResolvedValue({ consented: false, consented_at: null });
  const tree = await render();

  expect(aiSwitch(tree).props.value).toBe(false);
  expect(allText(tree)).not.toContain(givenText);

  await toggle(tree, true);
  expect(router.push).toHaveBeenCalledWith('/ai-consent');
  expect(revoke).not.toHaveBeenCalled();
});

test('while the withdraw request is in flight, the row says so and a second toggle sends nothing', async () => {
  consent.mockResolvedValue(true);
  mockGetConsent.mockResolvedValue({ consented: true, consented_at: CONSENTED_AT });
  hold(revoke, false);
  const tree = await render();

  await toggle(tree, false);
  expect(allText(tree)).toContain(copy.aiTurningOff);
  await toggle(tree, false);
  expect(revoke).toHaveBeenCalledTimes(1);
});

test.each([
  ['off again', false],
  ['back on', true],
])('a second flip %s before the screen draws again withdraws once and opens nothing', async (_name, second) => {
  consent.mockResolvedValue(true);
  mockGetConsent.mockResolvedValue({ consented: true, consented_at: CONSENTED_AT });
  hold(revoke, false);
  const tree = await render();
  (router.push as jest.Mock).mockClear();

  const flip = aiSwitch(tree).props.onValueChange as (v: boolean) => void;
  await act(async () => {
    flip(false);
    flip(second);
    await new Promise((r) => setImmediate(r));
  });

  // Was 2 withdrawals for "off again", and the consent screen over a withdrawal for "back on".
  expect(revoke).toHaveBeenCalledTimes(1);
  expect(router.push).not.toHaveBeenCalled();
});

test('a withdraw the server has but the device did not save says the change was not saved and turns the switch off', async () => {
  consent.mockResolvedValueOnce(true).mockResolvedValue(false);
  mockGetConsent.mockResolvedValue({ consented: true, consented_at: CONSENTED_AT });
  revoke.mockRejectedValue(new WithdrawalNotSavedError());
  const tree = await render();
  expect(aiSwitch(tree).props.value).toBe(true);

  await toggle(tree, false);
  expect(useToastStore.getState().current).toMatchObject({ message: en.settings.privacyDetails.aiTurnOffNotSaved, tone: 'error' });
  expect(aiSwitch(tree).props.value).toBe(false);
  expect(allText(tree)).not.toContain(givenText);
});

test('a withdraw the server did not answer says so and leaves the switch on', async () => {
  consent.mockResolvedValue(true);
  mockGetConsent.mockResolvedValue({ consented: true, consented_at: CONSENTED_AT });
  revoke.mockRejectedValue(new Error('offline'));
  const tree = await render();

  await toggle(tree, false);
  expect(useToastStore.getState().current).toMatchObject({ message: copy.aiTurnOffFailed, tone: 'error' });
  expect(aiSwitch(tree).props.value).toBe(true);
  expect(allText(tree)).toContain(givenText);
});

test('a successful withdraw turns the switch off and clears the date', async () => {
  consent.mockResolvedValue(true);
  mockGetConsent.mockResolvedValue({ consented: true, consented_at: CONSENTED_AT });
  revoke.mockResolvedValue(true);
  const tree = await render();

  await toggle(tree, false);
  expect(revoke).toHaveBeenCalledTimes(1);
  expect(aiSwitch(tree).props.value).toBe(false);
  expect(allText(tree)).not.toContain(givenText);
  expect(useToastStore.getState().current).toMatchObject({ message: copy.aiTurnedOff, tone: 'success' });
});

describe('the account changes while the screen is open', () => {
  const consentOfA = { consented: true, consented_at: CONSENTED_AT };

  beforeEach(() => {
    const actual = jest.requireActual<typeof import('@/lib/ai/consent')>('@/lib/ai/consent');
    revoke.mockImplementation(actual.revokeAiConsent);
    consent.mockResolvedValue(true);
    mockGetConsent.mockResolvedValue(consentOfA);
  });

  test("the last account's answer goes, and consent is read again for the new one", async () => {
    const tree = await render();
    expect(aiSwitch(tree).props.value).toBe(true);
    expect(allText(tree)).toContain(givenText);

    const ofB = hold(consent, false);
    await changeTo('user-b');
    expect(consent).toHaveBeenCalledTimes(2);
    expect(mockGetConsent).toHaveBeenCalledTimes(2);
    expect(aiSwitch(tree).props.value).toBe(false);
    expect(allText(tree)).not.toContain(givenText);

    await ofB.answer(true);
    expect(aiSwitch(tree).props.value).toBe(true);
    expect(allText(tree)).toContain(givenText);
  });

  test('a read of A that comes late counts for nothing', async () => {
    const ofA = hold(consent, false);
    const dateOfA = hold(mockGetConsent, consentOfA);
    mockGetConsent.mockResolvedValue({ consented: true, consented_at: null });
    const tree = await render();
    consent.mockResolvedValue(false);
    await changeTo('user-b');

    await ofA.answer(true);
    expect(aiSwitch(tree).props.value).toBe(false);

    consent.mockResolvedValue(true);
    await changeTo('user-c');
    await dateOfA.answer(consentOfA);
    expect(aiSwitch(tree).props.value).toBe(true);
    expect(allText(tree)).not.toContain(givenText);
  });

  test('a sign-out empties the row, reads nothing and opens nothing', async () => {
    const tree = await render();
    await changeTo(null);
    expect(aiSwitch(tree).props.value).toBe(false);
    expect(allText(tree)).not.toContain(givenText);
    expect(consent).toHaveBeenCalledTimes(1);
    expect(mockGetConsent).toHaveBeenCalledTimes(1);
    expect(router.push).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  test.each([
    ['lands', 'user-b'],
    ['lands', null],
    ['fails', 'user-b'],
    ['fails', null],
  ])("A's withdrawal that %s after the change to %s says nothing", async (outcome, account) => {
    const request = hold(mockRevokeConsent, { consented: false });
    const tree = await render();
    await toggle(tree, false);
    expect(allText(tree)).toContain(copy.aiTurningOff);

    await changeTo(account);
    expect(allText(tree)).not.toContain(copy.aiTurningOff);
    await (outcome === 'lands' ? request.answer({ consented: false }) : request.fail());
    expect(useToastStore.getState().current).toBeNull();
    expect(aiSwitch(tree).props.value).toBe(account !== null);
  });

  test('the read after a failed withdrawal of A does not set the switch of B', async () => {
    const tree = await render();
    revoke.mockRejectedValueOnce(new WithdrawalNotSavedError());
    const ofA = hold(consent, false);
    await toggle(tree, false);
    await changeTo('user-b');
    await ofA.answer(false);
    expect(aiSwitch(tree).props.value).toBe(true);
  });

  test("A's withdrawal that ends late does not end B's, which is stored and told", async () => {
    const ofA = hold(mockRevokeConsent, { consented: false });
    const tree = await render();
    await toggle(tree, false);
    await changeTo('user-b');
    const ofB = hold(mockRevokeConsent, { consented: false });
    await toggle(tree, false);

    await ofA.answer({ consented: false });
    expect(allText(tree)).toContain(copy.aiTurningOff);
    expect(useToastStore.getState().current).toBeNull();

    await ofB.answer({ consented: false });
    expect(aiSwitch(tree).props.value).toBe(false);
    expect(allText(tree)).not.toContain(copy.aiTurningOff);
    expect(useToastStore.getState().current).toMatchObject({ message: copy.aiTurnedOff, tone: 'success' });
  });
});
