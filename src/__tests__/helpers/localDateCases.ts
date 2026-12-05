// Fixed instants and the local calendar day each falls on in Australia/Adelaide (ACST +9:30,
// ACDT +10:30), for pinning the app's local date builders. The 00:01 cases fall on the previous
// UTC day, so a builder that used UTC would file them under yesterday. DST starts on
// 4 Oct 2026 (02:00 becomes 03:00) and ends on 5 Apr 2026 (03:00 becomes 02:00).
export const LOCAL_DAY_CASES: readonly { name: string; at: string; day: string }[] = [
  { name: 'midday', at: '2026-06-15T02:30:00.000Z', day: '2026-06-15' },
  { name: '23:59', at: '2026-06-15T14:29:00.000Z', day: '2026-06-15' },
  { name: '00:01', at: '2026-06-15T14:31:00.000Z', day: '2026-06-16' },
  { name: 'DST start, 00:01', at: '2026-10-03T14:31:00.000Z', day: '2026-10-04' },
  { name: 'DST start, midday', at: '2026-10-04T01:30:00.000Z', day: '2026-10-04' },
  { name: 'DST start, 23:59', at: '2026-10-04T13:29:00.000Z', day: '2026-10-04' },
  { name: 'DST end, 00:01', at: '2026-04-04T13:31:00.000Z', day: '2026-04-05' },
  { name: 'DST end, midday', at: '2026-04-05T02:30:00.000Z', day: '2026-04-05' },
  { name: 'DST end, 23:59', at: '2026-04-05T14:29:00.000Z', day: '2026-04-05' },
  { name: 'leap day, 00:01', at: '2028-02-28T13:31:00.000Z', day: '2028-02-29' },
  { name: 'leap day, midday', at: '2028-02-29T01:30:00.000Z', day: '2028-02-29' },
  { name: 'leap day, 23:59', at: '2028-02-29T13:29:00.000Z', day: '2028-02-29' },
];

/** The pins only hold in Adelaide; a run in another zone fails here, not on a case. */
export const runZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** Fakes only the clock at `at`, so promises, setImmediate and timers stay real. */
export function setClock(at: string) {
  jest.useFakeTimers({
    now: new Date(at),
    doNotFake: ['nextTick', 'setImmediate', 'clearImmediate', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame', 'requestIdleCallback', 'cancelIdleCallback', 'performance', 'hrtime'],
  });
}
