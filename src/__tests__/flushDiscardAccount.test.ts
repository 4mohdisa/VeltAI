// Row 31, round 1537: a flush tells the signed in user how many of their queued writes the
// server refused. When another account signs in while the flush is still running, the
// run carries on for that account, and must not tell it about the last account's
// refused write. fetch is mocked; secure-store is the in-memory jest mock.
import { useToastStore } from '@/components/display/toastStore';
import { enqueue, flush, setQueueAccount, __resetForTests } from '@/lib/offline/queue';

beforeEach(async () => {
  await __resetForTests();
  useToastStore.getState().dismiss();
});

test("A's refused write is not reported to B, who signed in while the flush ran", async () => {
  await setQueueAccount('user-a');
  await enqueue('/api/food/logs', { food_name: 'Refused' });
  await enqueue('/api/food/logs', { food_name: 'On the wire' });

  let answer: () => void = () => undefined;
  (globalThis as unknown as { fetch: unknown }).fetch = jest
    .fn()
    .mockResolvedValueOnce({ ok: false, status: 400, json: async () => ({ data: null, error: 'bad' }) })
    .mockReturnValueOnce(
      new Promise((resolve) => {
        answer = () => resolve({ ok: true, status: 201, json: async () => ({ data: { id: 'srv-2' }, error: null }) });
      }),
    );

  const run = flush();
  await new Promise((r) => setImmediate(r));
  await setQueueAccount('user-b');
  answer();
  await run;

  expect(useToastStore.getState().current).toBeNull();
});
