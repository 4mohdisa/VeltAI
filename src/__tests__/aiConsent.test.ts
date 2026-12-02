// PHASE4_ROWS.md row 5: the consent helper behind the AI consent screen
// (src/lib/ai/consent.ts). The server records the answer with POST or DELETE
// /api/ai/consent before the device does, and the device's record counts only for the
// account it names. Real queue, session, sign-out and secure store (in memory); the api and
// the Clerk key are mocked; no network.
import { __resetAiConsentCache, acceptAiConsent, AI_CONSENT_KEY, hasAiConsent, revokeAiConsent, WithdrawalNotSavedError } from '@/lib/ai/consent';
import { api } from '@/lib/api';
import { resetAllStores } from '@/lib/auth/resetRegistry';
import { setQueueAccount } from '@/lib/offline/queue';
import { deleteItem, getItem, setItem } from '@/lib/storage/secureStore';

jest.mock('@/lib/api', () => ({ api: { ai: { setConsent: jest.fn(), revokeConsent: jest.fn() } } }));

jest.mock('@/lib/storage/secureStore', () => {
  const actual = jest.requireActual<typeof import('@/lib/storage/secureStore')>('@/lib/storage/secureStore');
  return { ...actual, setItem: jest.fn(actual.setItem) };
});

let mockClerkKey = 'pk_test_fake';
jest.mock('@/lib/auth/clerkEnv', () => ({
  get CLERK_PUBLISHABLE_KEY() {
    return mockClerkKey;
  },
}));

const setConsent = api.ai.setConsent as jest.Mock;
const revokeConsent = api.ai.revokeConsent as jest.Mock;

const stored = async () => JSON.parse((await getItem(AI_CONSENT_KEY)) ?? 'null');
const store = (value: unknown) => setItem(AI_CONSENT_KEY, JSON.stringify(value));
const GIVEN = { isGiven: true, at: '2026-12-01T00:00:00.000Z', version: 1 };

async function signOut(): Promise<void> {
  await resetAllStores();
  await setQueueAccount(null);
}

beforeEach(async () => {
  mockClerkKey = 'pk_test_fake';
  jest.mocked(setItem).mockClear();
  setConsent.mockReset().mockResolvedValue({ consented: true });
  revokeConsent.mockReset().mockResolvedValue({ consented: false });
  await deleteItem(AI_CONSENT_KEY);
  __resetAiConsentCache();
  await setQueueAccount('user-a');
});

const LEAVING: [string, () => Promise<void>][] = [
  ['signed out', signOut],
  ['been replaced by B', () => setQueueAccount('user-b')],
];

describe('accept', () => {
  test('records the server consent, then the device record: owner, choice, time and version', async () => {
    let land: () => void = () => undefined;
    setConsent.mockReturnValueOnce(new Promise<void>((resolve) => (land = resolve)));
    const accepting = acceptAiConsent();
    expect(await stored()).toBeNull();
    land();
    expect(await accepting).toBe(true);
    expect(setConsent.mock.calls).toEqual([[]]);
    expect(await stored()).toEqual({ owner: 'user-a', isGiven: true, at: expect.any(String), version: 1 });
    expect(Number.isNaN(Date.parse((await stored()).at))).toBe(false);
    expect(await hasAiConsent()).toBe(true);
  });

  test('a failed server call throws and leaves the device record unset', async () => {
    setConsent.mockRejectedValue(new Error('offline'));
    await expect(acceptAiConsent()).rejects.toThrow('offline');
    expect(await stored()).toBeNull();
    expect(await hasAiConsent()).toBe(false);
  });

  test('a device record that is not saved is false, and the consent does not count', async () => {
    jest.mocked(setItem).mockResolvedValueOnce(false);
    expect(await acceptAiConsent()).toBe(false);
    expect(await stored()).toBeNull();
    expect(await hasAiConsent()).toBe(false);
  });

  test.each([true, false])('replaced by B while the device record is saved (%s), it is not reported', async (isSaved) => {
    let save: (isSaved: boolean) => void = () => undefined;
    jest.mocked(setItem).mockReturnValueOnce(new Promise((resolve) => (save = resolve)));
    const accepting = acceptAiConsent();
    await new Promise((r) => setImmediate(r));
    expect(setItem).toHaveBeenCalledWith(AI_CONSENT_KEY, expect.stringContaining('"isGiven":true'));
    await setQueueAccount('user-b');
    save(isSaved);
    expect(await accepting).toBe(false);
    expect(await hasAiConsent()).toBe(false);
  });

  test('one that is not saved undoes no later answer, of B', async () => {
    expect(await hasAiConsent()).toBe(false);
    let save: (isSaved: boolean) => void = () => undefined;
    jest.mocked(setItem).mockReturnValueOnce(new Promise((resolve) => (save = resolve)));
    const acceptingAsA = acceptAiConsent();
    await new Promise((r) => setImmediate(r));
    await setQueueAccount('user-b');
    expect(await acceptAiConsent()).toBe(true);
    save(false);
    expect(await acceptingAsA).toBe(false);
    expect(await hasAiConsent()).toBe(true);
  });

  test.each(LEAVING)('answered after A has %s, it stores nothing', async (_label, leave) => {
    let land: () => void = () => undefined;
    setConsent.mockReturnValueOnce(new Promise<void>((resolve) => (land = resolve)));
    const accepting = acceptAiConsent();
    await leave();
    land();
    expect(await accepting).toBe(false);
    expect(await stored()).toBeNull();
    expect(await hasAiConsent()).toBe(false);
  });
});

describe('withdraw', () => {
  test('clears the consent, in memory and after a restart', async () => {
    await acceptAiConsent();
    expect(await revokeAiConsent()).toBe(true);
    expect(revokeConsent).toHaveBeenCalledTimes(1);
    expect(await stored()).toMatchObject({ owner: 'user-a', isGiven: false });
    expect(await hasAiConsent()).toBe(false);
    __resetAiConsentCache();
    expect(await hasAiConsent()).toBe(false);
  });

  test('a failed server call throws and keeps the consent', async () => {
    await acceptAiConsent();
    revokeConsent.mockRejectedValue(new Error('offline'));
    await expect(revokeAiConsent()).rejects.toThrow('offline');
    expect(await hasAiConsent()).toBe(true);
  });

  test.each(LEAVING)('answered after A has %s, it is not stored', async (_label, leave) => {
    await acceptAiConsent();
    let land: () => void = () => undefined;
    revokeConsent.mockReturnValueOnce(new Promise<void>((resolve) => (land = resolve)));
    const withdrawing = revokeAiConsent();
    await leave();
    land();
    expect(await withdrawing).toBe(false);
    expect((await stored())?.isGiven).not.toBe(false);
  });

  test.each(LEAVING)('failed after A has %s, it is dropped and does not throw', async (_label, leave) => {
    let fail: (e: Error) => void = () => undefined;
    revokeConsent.mockReturnValueOnce(new Promise<void>((_resolve, reject) => (fail = reject)));
    const withdrawing = revokeAiConsent();
    await leave();
    fail(new Error('offline'));
    expect(await withdrawing).toBe(false);
  });

  test('a device record that is not saved throws, and the withdrawal holds for this run', async () => {
    await acceptAiConsent();
    jest.mocked(setItem).mockResolvedValueOnce(false);
    await expect(revokeAiConsent()).rejects.toThrow(WithdrawalNotSavedError);
    expect(await hasAiConsent()).toBe(false);
    expect(await stored()).toMatchObject({ isGiven: true });
  });

  test.each([true, false])('replaced by B while the device record is saved (%s), it is not reported', async (isSaved) => {
    let save: (isSaved: boolean) => void = () => undefined;
    jest.mocked(setItem).mockReturnValueOnce(new Promise((resolve) => (save = resolve)));
    const withdrawing = revokeAiConsent();
    await new Promise((r) => setImmediate(r));
    expect(setItem).toHaveBeenCalledWith(AI_CONSENT_KEY, expect.stringContaining('"isGiven":false'));
    await setQueueAccount('user-b');
    save(isSaved);
    expect(await withdrawing).toBe(false);
  });
});

describe('the stored record', () => {
  test("counts for its own account after a restart, and sets the server's once", async () => {
    await store({ owner: 'user-a', ...GIVEN });
    expect(await hasAiConsent()).toBe(true);
    expect(await hasAiConsent()).toBe(true);
    expect(setConsent).toHaveBeenCalledTimes(1);
  });

  test('after an offline launch, the server is set on the next check, then not again', async () => {
    await store({ owner: 'user-a', ...GIVEN });
    setConsent.mockRejectedValueOnce(new Error('offline'));
    expect(await hasAiConsent()).toBe(true);
    await new Promise((r) => setImmediate(r));
    expect(await hasAiConsent()).toBe(true);
    expect(await hasAiConsent()).toBe(true);
    expect(setConsent).toHaveBeenCalledTimes(2);
  });

  test('counts when the account is set while it is being read, as at launch', async () => {
    await store({ owner: 'user-a', ...GIVEN });
    await setQueueAccount(null);
    const asking = hasAiConsent();
    void setQueueAccount('user-a');
    expect(await asking).toBe(true);
  });

  test.each<[string, string]>([
    ["the old value, '1'", '1'],
    ['a record with no owner', JSON.stringify(GIVEN)],
    ['a record with a null owner', JSON.stringify({ owner: null, ...GIVEN })],
    ["another account's record", JSON.stringify({ owner: 'user-b', ...GIVEN })],
    ['a choice that is text', JSON.stringify({ owner: 'user-a', ...GIVEN, isGiven: 'true' })],
    ['text that is not JSON', 'yes'],
  ])('%s is not given, and sets nothing on the server', async (_label, value) => {
    await setItem(AI_CONSENT_KEY, value);
    expect(await hasAiConsent()).toBe(false);
    expect(setConsent).not.toHaveBeenCalled();
  });
});

describe('two accounts on one device', () => {
  test.each<[string, () => void]>([
    ['in the same run', () => undefined],
    ['after a restart', __resetAiConsentCache],
  ])("a switch without a sign-out does not carry A's yes to B, %s", async (_label, restart) => {
    await acceptAiConsent();
    expect(await hasAiConsent()).toBe(true);
    setConsent.mockClear();

    await setQueueAccount('user-b');
    restart();
    expect(await hasAiConsent()).toBe(false);
    expect(setConsent).not.toHaveBeenCalled();
  });

  test("B's own yes counts for B, and no longer for A", async () => {
    await acceptAiConsent();
    await setQueueAccount('user-b');
    await acceptAiConsent();
    expect(await hasAiConsent()).toBe(true);
    await setQueueAccount('user-a');
    expect(await hasAiConsent()).toBe(false);
  });

  test('a sign-out clears the record, so the same account is asked again', async () => {
    await acceptAiConsent();
    await signOut();
    expect(await stored()).toBeNull();
    expect(await hasAiConsent()).toBe(false);
    await setQueueAccount('user-a');
    expect(await hasAiConsent()).toBe(false);
  });

  test("a record that outlived A's sign-out counts for A again, and never while signed out or for B", async () => {
    await signOut();
    await store({ owner: 'user-a', ...GIVEN });
    __resetAiConsentCache();
    expect(await hasAiConsent()).toBe(false);
    await setQueueAccount('user-b');
    expect(await hasAiConsent()).toBe(false);
    await setQueueAccount(null);
    await setQueueAccount('user-a');
    expect(await hasAiConsent()).toBe(true);
  });
});

describe('with no Clerk key (local dev auth mode)', () => {
  beforeEach(async () => {
    mockClerkKey = '';
    await setQueueAccount(null);
  });

  test('the local user can consent', async () => {
    await acceptAiConsent();
    expect(await stored()).toMatchObject({ owner: 'local', isGiven: true });
    expect(await hasAiConsent()).toBe(true);
  });

  test('its record does not count in a build with a key, signed out or in', async () => {
    await acceptAiConsent();
    mockClerkKey = 'pk_test_fake';
    expect(await hasAiConsent()).toBe(false);
    await setQueueAccount('user-a');
    expect(await hasAiConsent()).toBe(false);
  });
});

test('an answer given while signed out is not stored', async () => {
  await setQueueAccount(null);
  expect(await acceptAiConsent()).toBe(false);
  expect(await stored()).toBeNull();
});
