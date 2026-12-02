// PHASE4_ROWS.md row 31, hunt round 976: property tests on the last sync time of Connected apps
// (ago in src/app/profile/integrations.tsx). A readable past date reads as a time ago, one ahead
// of the clock as just now, and one that cannot be read says so instead of showing nothing.
import { ago } from '@/app/profile/integrations';
import i18next from '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import { pickFrom, type Pick } from '../helpers/seededPick';

const RUNS = 200;
const SEEDS = [1, 976, 20261203];
const NOW = Date.parse('2026-12-03T09:30:00Z');
const MINUTE = 60_000;
const copy = en.profile.integrations;
const t = i18next.t.bind(i18next);

/** Up to three years back, spread over every unit the helper uses. */
const MINUTES_BACK = [0, 1, 2, 30, 59, 60, 61, 90, 600, 1439, 1440, 2000, 10_000, 100_000, 1_500_000];
const SECONDS = Array.from({ length: 60 }, (_, i) => i);
const OFFSETS = ['Z', '+00:00', '+02:00', '-05:00', '+09:30'];
const NOT_A_DATE_CHARS = [...'qxzjkw?!# '];
const BROKEN = [
  '2026-13-01',
  '2026-12-32',
  '2026-12-03T25:00:00Z',
  '2026-12-03T12:61:00Z',
  '2026-12-03T',
  'T09:30:00Z',
  '2026-12-03T09:30:00ZZ',
  '2026-12-03 09:30 nope',
  'NaN',
  'null',
  'undefined',
];

/** An ISO date this many minutes and seconds before NOW, in one of the zones a server writes. */
function isoBefore(pick: Pick, minutes: number): string {
  const at = NOW - minutes * MINUTE - pick(SECONDS) * 1000;
  const offset = pick(OFFSETS);
  if (offset === 'Z') return new Date(at).toISOString();
  const sign = offset[0] === '+' ? 1 : -1;
  const [h, m] = offset.slice(1).split(':').map(Number);
  const local = new Date(at + sign * (h * 60 + m) * MINUTE).toISOString().slice(0, 19);
  return `${local}${offset}`;
}

function unreadable(pick: Pick): string {
  const kind = pick(['empty', 'junk', 'broken'] as const);
  if (kind === 'empty') return pick(['', ' ', '\t']);
  if (kind === 'broken') return pick(BROKEN);
  return Array.from({ length: 1 + pick(SECONDS) % 12 }, () => pick(NOT_A_DATE_CHARS)).join('');
}

const RELATIVE = /^(just now|\d+m ago|\d+h ago|\d+d ago)$/;

beforeEach(() => {
  jest.spyOn(Date, 'now').mockReturnValue(NOW);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe.each(SEEDS)('seed %i', (seed) => {
  test('a readable past date reads as a time ago, never empty or NaN', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const iso = isoBefore(pick, pick(MINUTES_BACK));
      const text = ago(iso, t);
      expect({ iso, text }).toEqual({ iso, text: expect.stringMatching(RELATIVE) });
      expect(text).not.toContain('NaN');
      expect(text).not.toContain('-');
    }
  });

  test('a date that cannot be read says so, never empty', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const iso = unreadable(pick);
      expect(Number.isNaN(Date.parse(iso))).toBe(true);
      expect({ iso, text: ago(iso, t) }).toEqual({ iso, text: copy.syncTimeUnknown });
    }
  });

  test('a date ahead of the clock reads as just now, never a negative time', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < RUNS; i++) {
      const iso = isoBefore(pick, -pick(MINUTES_BACK) - 1);
      expect({ iso, text: ago(iso, t) }).toEqual({ iso, text: copy.justNow });
    }
  });
});
