// useInsights (src/lib/data/aiBrain.ts) handles api.ai.getInsights rejecting,
// so a failed read is reported through isError instead of escaping as an
// unhandled rejection. Mounts the real hook through the shared harness and
// mocks @/lib/api at the module boundary. Round 715: dismiss sends once per id.
import TestRenderer from 'react-test-renderer';

import { useInsights } from '@/lib/data/aiBrain';

import { mountHook, readHook } from './helpers/useApiHarness';

const mockGetInsights = jest.fn();
const mockDismissInsight = jest.fn();
const mockDismissAnomaly = jest.fn();
jest.mock('@/lib/api', () => ({
  api: {
    ai: {
      getInsights: (...args: unknown[]) => mockGetInsights(...args),
      getAnomalies: () => Promise.resolve([]),
      dismissInsight: (...args: unknown[]) => mockDismissInsight(...args),
      dismissAnomaly: (...args: unknown[]) => mockDismissAnomaly(...args),
    },
  },
}));

const INSIGHTS = [
  {
    id: 'i1',
    type: null,
    title: 'Protein is up',
    body: 'You hit your protein goal four days running.',
    data: null,
    shown_at: null,
    dismissed: false,
    created_at: '2026-11-01T00:00:00Z',
  },
];

beforeEach(() => {
  mockGetInsights.mockReset().mockResolvedValue(INSIGHTS);
  mockDismissInsight.mockReset().mockReturnValue(new Promise(() => undefined));
  mockDismissAnomaly.mockReset().mockReturnValue(new Promise(() => undefined));
});

test('useInsights reports isError when getInsights fails', async () => {
  mockGetInsights.mockRejectedValueOnce(new TypeError('Network request failed'));
  expect(await readHook(useInsights)).toMatchObject({ insights: [], loading: false, isError: true });
});

test('useInsights reports no error when getInsights succeeds', async () => {
  mockGetInsights.mockResolvedValueOnce(INSIGHTS);
  expect(await readHook(useInsights)).toMatchObject({ insights: INSIGHTS, loading: false, isError: false });
});

describe('dismiss', () => {
  type Frame = (dismiss: ReturnType<typeof useInsights>['dismiss']) => void;
  /** Mount the hook, run each frame against its dismiss in its own act, and unmount. */
  const dismissWith = async (...frames: Frame[]) => {
    const mounted = await mountHook(useInsights, undefined);
    frames.forEach((frame) => TestRenderer.act(() => frame(mounted.latest()!.dismiss)));
    mounted.unmount();
  };

  test('a second dismiss of one id, in the same frame or while the first is in flight, sends nothing', async () => {
    await dismissWith(
      (dismiss) => {
        dismiss('i1', 'insight');
        dismiss('i1', 'insight');
      },
      (dismiss) => dismiss('i1', 'insight'),
    );

    expect(mockDismissInsight).toHaveBeenCalledTimes(1);
    expect(mockDismissInsight).toHaveBeenCalledWith('i1');
  });

  test('two ids send two requests, even with the first still in flight', async () => {
    await dismissWith((dismiss) => {
      dismiss('i1', 'insight');
      dismiss('i2', 'insight');
      dismiss('i1', 'insight');
    });

    expect(mockDismissInsight).toHaveBeenCalledTimes(2);
    expect(mockDismissInsight.mock.calls.map(([id]) => id)).toStrictEqual(['i1', 'i2']);
  });

  test('an insight and an anomaly with the same id each send', async () => {
    await dismissWith((dismiss) => {
      dismiss('x1', 'insight');
      dismiss('x1', 'anomaly');
    });

    expect(mockDismissInsight).toHaveBeenCalledTimes(1);
    expect(mockDismissAnomaly).toHaveBeenCalledTimes(1);
  });
});
