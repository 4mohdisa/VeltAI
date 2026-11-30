// PHASE4_ROWS.md row 31: the AI hooks (src/lib/data/aiBrain.ts) give only an answer to the
// account signed in, in the shape the screens read. Another shape is a failed read, never an
// empty one; a change of account drops what is shown and reads again. Mounts the real hooks and API client through the shared harness; fetch and the consent
// check are mocked, so every body here is what the server sends.
import { useLayoutEffect } from 'react';
import TestRenderer from 'react-test-renderer';

import { useToastStore } from '@/components/display/toastStore';
import { useAIQuery, useBrainProfile, useInsights, useMorningBrief } from '@/lib/data/aiBrain';
import { useFeatureUse } from '@/lib/feedback/featureUse';
import i18n from '@/lib/i18n';
import { __resetForTests, closeQueueSession, setQueueAccount } from '@/lib/offline/queue';

import { mountHook } from './helpers/useApiHarness';

const mockHasAiConsent = jest.fn();
jest.mock('@/lib/ai/consent', () => ({ hasAiConsent: () => mockHasAiConsent() }));

const mockNavigate = jest.fn();
jest.mock('@/lib/nav', () => ({ navigate: (...args: unknown[]) => mockNavigate(...args) }));

type Reply = { status?: number; data?: unknown; error?: unknown };
const NOT_ENOUGH = { state: 'not_enough_data' };
const INSIGHT = { id: 'i1', type: 'nutrition', title: 'Protein is up', body: 'Four days running.', created_at: '2026-12-01T00:00:00Z' };
const ANOMALY = { id: 'a1', title: 'Low intake', body: 'Less than usual.', dismissed: false, created_at: '2026-12-01T00:00:00Z' };
const BRAIN = {
  eating_patterns: {},
  gym_patterns: { preferred_weekdays: ['monday'] },
  typical_daily_calories: 2100,
  typical_macros: { protein: 140 },
  goal_adherence_score: 80,
  last_rebuilt: '2026-12-01T00:00:00Z',
  scan_accuracy_profile: { overall_accuracy_pct: 90 },
};

/** What each path answers; a path not listed answers as an endpoint the server lacks. */
let replies: Record<string, Reply | Promise<Reply>>;
let asked: string[];
/** Answer what a test still holds: a request left open keeps its 15s timeout running. */
let release: (() => void)[] = [];
let unmount: () => void = () => undefined;

const settle = () => TestRenderer.act(async () => void (await new Promise((r) => setImmediate(r))));

function hold(path: string) {
  let answer: (reply: Reply) => void = () => undefined;
  replies[path] = new Promise((resolve) => (answer = resolve));
  release.push(() => answer({ status: 404 }));
  return (reply: Reply) => {
    answer(reply);
    return settle();
  };
}

beforeEach(async () => {
  replies = {};
  asked = [];
  mockNavigate.mockReset();
  mockHasAiConsent.mockReset().mockResolvedValue(true);
  useToastStore.setState({ current: null });
  useFeatureUse.getState().reset();
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn(async (url: string) => {
    const path = new URL(url).pathname.replace('/api/ai/', '');
    asked.push(path);
    const { status = 200, data = null, error = null } = await (replies[path] ?? { status: 404, error: 'not found' });
    return { ok: status < 400, status, json: async () => ({ data, error }) };
  });
  await __resetForTests();
  await setQueueAccount('user-a');
});

afterEach(async () => {
  unmount();
  release.forEach((answer) => answer());
  release = [];
  await settle();
});

const switchToB = () => setQueueAccount('user-b');
const LEAVING: [string, () => Promise<void>][] = [
  ['sign out', closeQueueSession],
  ['account switch', switchToB],
];

type Read = { shown: unknown; isEmpty: boolean; isError: boolean; loading: boolean };
const useBriefRead = (): Read => {
  const { brief, ...read } = useMorningBrief();
  return { shown: brief?.brief ?? null, isEmpty: brief === null && !read.isError, ...read };
};
const useInsightsRead = (): Read => {
  const { insights, anomalies, loading, isError } = useInsights();
  const shown = [...insights, ...anomalies].map((item) => item.id);
  return { shown, isEmpty: shown.length === 0 && !isError, loading, isError };
};
const useProfileRead = (): Read => {
  const { profile, notEnoughData, loading, isError } = useBrainProfile();
  return { shown: profile?.typical_daily_calories ?? null, isEmpty: notEnoughData && !isError, loading, isError };
};

describe.each<{
  name: string;
  path: string;
  useRead: () => Read;
  nothing: unknown;
  good: [label: string, body: unknown, shown: unknown][];
  ofB: [body: unknown, shown: unknown];
  empty: [label: string, body: unknown][];
  bad: [label: string, body: unknown][];
}>([
  {
    name: 'useMorningBrief',
    path: 'morning-brief',
    useRead: useBriefRead,
    nothing: null,
    good: [['a brief', { brief: 'Eat more protein.' }, 'Eat more protein.']],
    ofB: [{ brief: 'Take a rest day.' }, 'Take a rest day.'],
    empty: [
      ['not enough data', NOT_ENOUGH],
      ['an empty brief', { brief: '' }],
    ],
    bad: [
      ['null', null],
      ['a list', []],
      ['an empty object', {}],
      ['a brief that is null', { brief: null }],
      ['a brief that is an object', { brief: { text: 'Eat more protein.' } }],
    ],
  },
  {
    name: 'useInsights, insights',
    path: 'insights',
    useRead: useInsightsRead,
    nothing: [],
    good: [['an insight', [INSIGHT], ['i1']]],
    ofB: [[{ ...INSIGHT, id: 'i2' }], ['i2']],
    empty: [['no insights', []]],
    bad: [
      ['null', null],
      ['an object', { insights: [INSIGHT] }],
      ['a null row', [INSIGHT, null]],
      ['a text row', [INSIGHT, 'i2']],
      ['an insight with no id', [{ ...INSIGHT, id: undefined }]],
      ['an insight with no title', [{ ...INSIGHT, title: undefined }]],
      ['an insight with no body', [{ ...INSIGHT, body: undefined }]],
      ['an insight with no date', [{ ...INSIGHT, created_at: undefined }]],
      ['a type that is a number', [{ ...INSIGHT, type: 3 }]],
    ],
  },
  {
    name: 'useInsights, anomalies',
    path: 'anomalies',
    useRead: () => {
      replies.insights = { data: [] };
      return useInsightsRead();
    },
    nothing: [],
    good: [
      ['an anomaly', [ANOMALY], ['a1']],
      ['an anomaly with no text', [{ ...ANOMALY, title: null, body: undefined }], ['a1']],
    ],
    ofB: [[{ ...ANOMALY, id: 'a2' }], ['a2']],
    empty: [['no anomalies', []]],
    bad: [
      ['null', null],
      ['an object', { anomalies: [ANOMALY] }],
      ['a null row', [ANOMALY, null]],
      ['an anomaly with no id', [{ ...ANOMALY, id: undefined }]],
      ['an anomaly with no date', [{ ...ANOMALY, created_at: undefined }]],
      ['a title that is an object', [{ ...ANOMALY, title: {} }]],
      ['a body that is a number', [{ ...ANOMALY, body: 3 }]],
    ],
  },
  {
    name: 'useBrainProfile',
    path: 'brain',
    useRead: useProfileRead,
    nothing: null,
    good: [
      ['a learned profile', BRAIN, 2100],
      ['a profile with no scans', { ...BRAIN, scan_accuracy_profile: undefined }, 2100],
    ],
    ofB: [{ ...BRAIN, typical_daily_calories: 1800 }, 1800],
    empty: [['not enough data', NOT_ENOUGH]],
    bad: [
      ['null', null],
      ['a list', [BRAIN]],
      ['an empty object', {}],
      ['calories that are text', { ...BRAIN, typical_daily_calories: '2100' }],
      ['no adherence', { ...BRAIN, goal_adherence_score: undefined }],
      ['gym patterns that are a list', { ...BRAIN, gym_patterns: [] }],
      ['no rebuild time', { ...BRAIN, last_rebuilt: undefined }],
    ],
  },
])('$name', ({ path, useRead, nothing, good, ofB, empty, bad }) => {
  const FAILED = { shown: nothing, isEmpty: false, isError: true, loading: false };
  const READING_AGAIN = { shown: nothing, isError: false, loading: true };

  async function read(reply: Reply) {
    replies[path] = reply;
    const hook = await mountHook(useRead, undefined);
    hook.unmount();
    return hook.latest();
  }

  test.each(good)('shows %s', async (_label, data, shown) => {
    expect(await read({ data })).toEqual({ shown, isEmpty: false, isError: false, loading: false });
  });

  test.each(empty)('%s is empty, not failed', async (_label, data) => {
    expect(await read({ data })).toEqual({ shown: nothing, isEmpty: true, isError: false, loading: false });
  });

  test.each(bad)('rejects %s: a failed read, not an empty one', async (_label, data) => {
    expect(await read({ data })).toEqual(FAILED);
  });

  test.each(LEAVING)('drops an answer that comes after a %s', async (_label, leave) => {
    const answerA = hold(path);
    const hook = await mountHook(useRead, undefined);
    unmount = hook.unmount;
    const answerNext = hold(path);
    await TestRenderer.act(leave);
    await answerA({ data: good[0][1] });
    expect(hook.latest()).toMatchObject(READING_AGAIN);

    await answerNext({ data: ofB[0] });
    expect(hook.latest()).toMatchObject({ shown: ofB[1], isError: false, loading: false });
  });

  test.each(LEAVING)('clears what it shows after a %s', async (_label, leave) => {
    replies[path] = { data: good[0][1] };
    const hook = await mountHook(useRead, undefined);
    unmount = hook.unmount;
    expect(hook.latest()).toMatchObject({ shown: good[0][2], loading: false });
    hold(path);
    await TestRenderer.act(leave);
    expect(hook.latest()).toMatchObject(READING_AGAIN);
  });

  test.each(LEAVING)('clears its error after a %s', async (_label, leave) => {
    replies[path] = { data: bad[0][1] };
    const hook = await mountHook(useRead, undefined);
    unmount = hook.unmount;
    expect(hook.latest()).toEqual(FAILED);
    hold(path);
    await TestRenderer.act(leave);
    expect(hook.latest()).toMatchObject(READING_AGAIN);
  });

  test("shows B its own answer and never A's", async () => {
    const seen: unknown[] = [];
    replies[path] = { data: good[0][1] };
    const hook = await mountHook(() => {
      const read = useRead();
      useLayoutEffect(() => void seen.push(read.shown));
      return read;
    }, undefined);
    unmount = hook.unmount;
    const answerB = hold(path);
    seen.length = 0;
    await TestRenderer.act(switchToB);
    await answerB({ data: ofB[0] });
    expect(seen).not.toContainEqual(good[0][2]);
    expect(hook.latest()).toMatchObject({ shown: ofB[1], isError: false, loading: false });
  });

  test('shows an answer that comes later in the same account', async () => {
    const answer = hold(path);
    const hook = await mountHook(useRead, undefined);
    unmount = hook.unmount;
    await setQueueAccount('user-a');
    await answer({ data: good[0][1] });
    expect(hook.latest()).toMatchObject({ shown: good[0][2], isError: false });
  });
});

test.each(LEAVING)('useInsights: after a %s a refetch leaves neither list on screen', async (_label, leave) => {
  Object.assign(replies, { insights: { data: [INSIGHT] }, anomalies: { data: [ANOMALY] } });
  const hook = await mountHook(() => useInsights(), undefined);
  unmount = hook.unmount;
  expect(hook.latest()).toMatchObject({ insights: [{ id: 'i1' }], anomalies: [{ id: 'a1' }] });

  const answer = hold('insights');
  TestRenderer.act(() => hook.latest()?.refetch());
  hold('insights');
  await TestRenderer.act(leave);
  await answer({ data: [INSIGHT] });
  expect(hook.latest()).toMatchObject({ insights: [], anomalies: [], isError: false, loading: true });
});

function holdConsent() {
  let consent: (ok: boolean) => void = () => undefined;
  mockHasAiConsent.mockReturnValueOnce(new Promise((resolve) => (consent = resolve)));
  release.push(() => consent(false));
  return (ok: boolean) => {
    consent(ok);
    return settle();
  };
}

test.each(LEAVING)('useMorningBrief: a consent read before a %s fetches no brief after it', async (_label, leave) => {
  const consentOfA = holdConsent();
  const hook = await mountHook(() => useMorningBrief(), undefined);
  unmount = hook.unmount;
  holdConsent();
  await TestRenderer.act(leave);
  await consentOfA(true);
  expect(asked).toEqual([]);
  expect(hook.latest()).toEqual({ brief: null, isError: false, loading: true });
});

test.each([
  ['given', true, ['morning-brief'], 'Take a rest day.'],
  ['not given', false, [], null],
])("useMorningBrief: B's consent is read before B's brief, %s", async (_label, isGiven, askedForB, shown) => {
  replies['morning-brief'] = { data: { brief: 'Eat more protein.' } };
  const hook = await mountHook(() => useMorningBrief(), undefined);
  unmount = hook.unmount;
  expect(hook.latest()?.brief?.brief).toBe('Eat more protein.');

  const consentOfB = holdConsent();
  replies['morning-brief'] = { data: { brief: 'Take a rest day.' } };
  asked = [];
  await TestRenderer.act(switchToB);
  await settle();
  expect(mockHasAiConsent).toHaveBeenCalledTimes(2);
  expect(asked).toEqual([]);

  await consentOfB(isGiven);
  expect(asked).toEqual(askedForB);
  expect(hook.latest()).toMatchObject({ isError: false, loading: false });
  expect(hook.latest()?.brief?.brief ?? null).toBe(shown);
});

describe('useAIQuery', () => {
  async function ask() {
    const hook = await mountHook(() => useAIQuery(), undefined);
    unmount = hook.unmount;
    let answer: string | null | undefined;
    await TestRenderer.act(async () => {
      answer = await hook.latest()?.ask('How is my protein?');
    });
    return { answer, unavailable: hook.latest()?.unavailable };
  }

  test.each([
    ['an answer', { answer: 'Good.' }, 'Good.'],
    ['an empty answer', { answer: '' }, ''],
    ['not enough data', NOT_ENOUGH, i18n.t('aiQuery.notEnoughData')],
  ])('gives %s', async (_label, data, answer) => {
    replies.query = { data };
    expect(await ask()).toEqual({ answer, unavailable: false });
  });

  test.each([
    ['null', null],
    ['a list', []],
    ['an empty object', {}],
    ['an answer that is an object', { answer: { text: 'Good.' } }],
  ])('rejects %s: unavailable, not an empty answer', async (_label, data) => {
    replies.query = { data };
    expect(await ask()).toEqual({ answer: '', unavailable: true });
  });

  describe.each(LEAVING)('after a %s', (_label, leave) => {
    test.each<[string, Reply]>([
      ['an answer', { data: { answer: 'Good.' } }],
      ['a consent refusal', { status: 403, error: 'ai_consent_required' }],
      ['a daily limit', { status: 429, error: { code: 'ai_daily_limit_reached', message: 'No more today.' } }],
      ['an outage message', { status: 503, error: 'Try again shortly.' }],
    ])('%s is dropped: no text, no toast, no screen opened', async (_kind, reply) => {
      const answer = hold('query');
      const hook = await mountHook(() => useAIQuery(), undefined);
      unmount = hook.unmount;
      let result: Promise<string | null> | undefined;
      TestRenderer.act(() => {
        result = hook.latest()?.ask('How is my protein?');
      });
      await settle();
      await leave();
      await answer(reply);
      expect(await result).toBe('');
      expect(hook.latest()).toMatchObject({ loading: false, unavailable: true });
      expect(mockNavigate).not.toHaveBeenCalled();
      expect(useToastStore.getState().current).toBeNull();
      expect(useFeatureUse.getState().last).toBeNull();
    });
  });
});
