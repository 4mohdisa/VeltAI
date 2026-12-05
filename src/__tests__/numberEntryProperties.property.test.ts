// Row 31, round 1467: property tests on the shared number pad parser (keptEntry and
// entryNumber in src/lib/numberEntry.ts) in both modes and at any length cap.
// gymSetEntry.property.test.ts covers it only as the gym set entry (five characters,
// 200 inputs); this covers idempotence, whole-number commas and the single decimal
// group. 600 seeded strings per property of ASCII and non-ASCII digits, minus signs,
// commas, dots, spaces, letters, blanks and very long figures. Pure logic, no render.
//
// Open questions for Isa, not pinned here: a minus is refused rather than read, and a
// non-ASCII digit is dropped without warning. These properties only require that what
// is kept is never negative and never anything but ASCII digits and a point.
import { entryNumber, keptEntry, type NumberEntryMode } from '@/lib/numberEntry';
import { pickFrom, type Pick } from './helpers/seededPick';

const RUNS = 600;
const MODES: readonly NumberEntryMode[] = ['numeric', 'decimal'];
const CAPS = [1, 3, 5, 8, 12, Number.MAX_SAFE_INTEGER];
const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
const TOKENS = [...DIGITS, ...DIGITS, '-', ',', '.', ' ', '', '٣', '۵', '０', '१', 'e', 'kg'];
// Half the entries have no minus: a minus refuses the whole entry, so without these
// a long figure would never reach the parser.
const NO_MINUS = TOKENS.filter((t) => t !== '-');
const LENGTHS = [0, 1, 2, 3, 4, 6, 9, 15, 40, 400, 1200];

const text = (pick: Pick, from: readonly string[] = TOKENS) =>
  Array.from({ length: pick(LENGTHS) }, () => pick(from)).join('');

/** RUNS seeded (raw, mode, cap) triples, the same ones on every run. */
function cases(seed: number): { raw: string; mode: NumberEntryMode; cap: number }[] {
  const pick = pickFrom(seed);
  return Array.from({ length: RUNS }, () => ({ raw: text(pick, pick([TOKENS, NO_MINUS])), mode: pick(MODES), cap: pick(CAPS) }));
}

describe('keptEntry and entryNumber', () => {
  it('never read a kept entry as NaN, Infinity or a negative number', () => {
    for (const { raw, mode, cap } of cases(1467)) {
      const kept = keptEntry(raw, mode, cap);
      const n = kept === null ? undefined : entryNumber(kept);
      if (n !== undefined) expect({ raw, n, finite: Number.isFinite(n), negative: n < 0 }).toEqual({ raw, n, finite: true, negative: false });
    }
  });

  it('keep nothing from a blank or spaces-only entry, which reads as unset', () => {
    const pick = pickFrom(1468);
    for (let i = 0; i < RUNS; i++) {
      const raw = ' '.repeat(pick(LENGTHS));
      const mode = pick(MODES);
      expect(keptEntry(raw, mode, pick(CAPS))).toBe('');
      expect(entryNumber(keptEntry(raw, mode, Number.MAX_SAFE_INTEGER) ?? '')).toBeUndefined();
    }
  });

  it('treat a comma in a whole-number entry as a thousands separator', () => {
    const pick = pickFrom(1469);
    for (let i = 0; i < RUNS; i++) {
      const raw = text(pick, [...DIGITS, ',']);
      const digits = raw.replace(/,/g, '').replace(/^0+(?=\d)/, '');
      expect({ raw, kept: keptEntry(raw, 'numeric', Number.MAX_SAFE_INTEGER) }).toEqual({ raw, kept: digits });
    }
  });

  it('keep the same entry when it is passed through again', () => {
    for (const { raw, mode, cap } of cases(1470)) {
      const kept = keptEntry(raw, mode, cap);
      if (kept !== null) expect({ raw, again: keptEntry(kept, mode, cap) }).toEqual({ raw, again: kept });
    }
  });

  it('keep whole numbers in whole-number mode and at most one decimal group within the cap', () => {
    for (const { raw, mode, cap } of cases(1471)) {
      const kept = keptEntry(raw, mode, cap);
      if (kept === null) continue;
      expect(kept.length).toBeLessThanOrEqual(cap);
      expect({ raw, mode, kept, shape: (mode === 'numeric' ? /^\d*$/ : /^\d*(\.\d*)?$/).test(kept) }).toEqual({
        raw,
        mode,
        kept,
        shape: true,
      });
      const n = entryNumber(kept);
      if (mode === 'numeric' && n !== undefined) expect(Number.isInteger(n)).toBe(true);
    }
  });

  it('generate every kind of input the properties claim to cover', () => {
    const raws = cases(1467).map((c) => c.raw);
    const kinds = {
      blank: raws.some((r) => r === ''),
      minus: raws.some((r) => r.includes('-')),
      comma: raws.some((r) => r.includes(',')),
      nonAsciiDigit: raws.some((r) => /[٣۵０१]/.test(r)),
      veryLong: raws.some((r) => r.length >= 400),
      keptAtLargeCap: cases(1467).some((c) => c.cap === Number.MAX_SAFE_INTEGER && (keptEntry(c.raw, c.mode, c.cap)?.length ?? 0) > 12),
    };
    expect(kinds).toEqual({ blank: true, minus: true, comma: true, nonAsciiDigit: true, veryLong: true, keptAtLargeCap: true });
  });
});

describe('whole-number rounding of a long pasted decimal', () => {
  // Found by the idempotence property: Math.round(parseFloat) wrote 21 or more digits in
  // exponent notation, and "1e+21" fits a five-character pad, so it saved as 10^21.
  it('keeps digits only, never exponent notation', () => {
    expect(keptEntry('999999999999999999999.5', 'numeric', 5)).toBeNull();
    expect(keptEntry('12345678901234567890123.4', 'numeric', 30)).toBe('12345678901234567890123');
    expect(keptEntry('12345678901234567890123.5', 'numeric', 30)).toBe('12345678901234567890124');
  });

  it('still rounds an ordinary decimal half up', () => {
    expect(keptEntry('12.5', 'numeric', 5)).toBe('13');
    expect(keptEntry('12.4', 'numeric', 5)).toBe('12');
    expect(keptEntry('.5', 'numeric', 5)).toBe('1');
    expect(keptEntry('7.', 'numeric', 5)).toBe('7');
    expect(keptEntry('.', 'numeric', 5)).toBe('');
  });
});

describe('decimal entries at the pad caps', () => {
  // The pads cap an entry at 5 characters (gym, planned values, Quick add) or 6
  // (NumberEntryBar's default, food detail).
  const PAD_CAPS = [5, 6];

  it('read every entry a pad allows as a finite number, or unset when it has no digit', () => {
    const pick = pickFrom(1472);
    let read = 0;
    for (let i = 0; i < RUNS; i++) {
      const raw = text(pick, pick([TOKENS, NO_MINUS]));
      const kept = keptEntry(raw, 'decimal', pick(PAD_CAPS));
      if (kept === null) continue;
      const n = entryNumber(kept);
      // A kept "." is an unfinished entry (NumberEntryBar shows it as one): unset, not NaN.
      const expected = /\d/.test(kept) ? 'finite' : 'unset';
      const got = n === undefined ? 'unset' : Number.isFinite(n) ? 'finite' : String(n);
      expect({ raw, kept, got }).toEqual({ raw, kept, got: expected });
      if (got === 'finite') read++;
    }
    expect(read).toBeGreaterThan(100);
  });

  it('read an uncapped decimal entry of 400 or more digits as unset', () => {
    // Open question for Isa, not fixed: parseFloat overflows to Infinity past about
    // 309 digits, so the entry reads as unset without a warning. The pad caps above
    // make this unreachable through any pad; only an uncapped call can get here.
    const kept = keptEntry(`${'9'.repeat(400)}.5`, 'decimal', Number.MAX_SAFE_INTEGER);
    expect(kept).toBe(`${'9'.repeat(400)}.5`);
    expect(entryNumber(kept ?? '')).toBeUndefined();
  });
});

describe.each([1484, 2484])('seed %i, 300 cases', (seed) => {
  const SEEDED_RUNS = 300;
  const seeded = () => {
    const pick = pickFrom(seed);
    return Array.from({ length: SEEDED_RUNS }, () => ({ raw: text(pick, pick([TOKENS, NO_MINUS])), mode: pick(MODES), cap: pick(CAPS) }));
  };

  it('reads every kept entry as a finite number of 0 or more, or unset', () => {
    for (const { raw, mode, cap } of seeded()) {
      const kept = keptEntry(raw, mode, cap);
      const n = kept === null ? undefined : entryNumber(kept);
      if (n !== undefined) expect({ raw, finite: Number.isFinite(n), atLeastZero: n >= 0 }).toEqual({ raw, finite: true, atLeastZero: true });
    }
  });

  it('gives the same kept entry and number for the same input every time', () => {
    for (const { raw, mode, cap } of seeded()) {
      const kept = keptEntry(raw, mode, cap);
      expect(keptEntry(raw, mode, cap)).toBe(kept);
      if (kept !== null) expect(entryNumber(kept)).toBe(entryNumber(kept));
    }
  });

  it('refuses any entry with a typed minus, never reading it as 0', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < SEEDED_RUNS; i++) {
      const raw = `${text(pick, NO_MINUS)}-${text(pick, NO_MINUS)}`;
      expect({ raw, kept: keptEntry(raw, pick(MODES), pick(CAPS)) }).toEqual({ raw, kept: null });
    }
  });

  it('reads a comma in a whole-number entry as a thousands separator', () => {
    const pick = pickFrom(seed);
    for (let i = 0; i < SEEDED_RUNS; i++) {
      const groups = Array.from({ length: pick([1, 2, 3]) }, () => Array.from({ length: 3 }, () => pick(DIGITS)).join(''));
      const raw = [pick(['1', '12', '123']), ...groups].join(',');
      expect({ raw, kept: keptEntry(raw, 'numeric', Number.MAX_SAFE_INTEGER) }).toEqual({ raw, kept: raw.replace(/,/g, '') });
    }
  });

  it('rounds a short pasted decimal half up to the whole number Math.round gives, never NaN', () => {
    const pick = pickFrom(seed);
    const digits = (max: number) => Array.from({ length: pick([...Array(max + 1).keys()]) }, () => pick(DIGITS)).join('');
    for (let i = 0; i < SEEDED_RUNS; i++) {
      const raw = `${digits(6)}.${digits(3)}`;
      const kept = keptEntry(raw, 'numeric', Number.MAX_SAFE_INTEGER);
      const expected = /\d/.test(raw) ? String(Math.round(Number(raw))) : '';
      expect({ raw, kept }).toEqual({ raw, kept: expected });
      const n = entryNumber(kept ?? '');
      expect(n === undefined || Number.isInteger(n)).toBe(true);
    }
  });
});
