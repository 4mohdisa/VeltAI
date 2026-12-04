// PHASE4_ROWS.md row 31, hunt round 880: property tests on what NumberEntryBar
// (src/components/common/NumberEntryBar.tsx) keeps from any typed or pasted text.
// 600 seeded strings of digits, comma, point, minus, space and letters, through
// the rendered bar. Round 1315: a pasted thousands comma (1,234) is kept as
// 1234, not read as 1.234. Round 897: text with a minus, or longer than
// the cap once kept, is refused whole, and a lone point cannot be done. Pure
// render, no network.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import { NumberEntryBar, type NumberEntryMode } from '@/components/common/NumberEntryBar';
import i18n from '@/lib/i18n';
import { pickFrom } from '../helpers/seededPick';
import { act, allText, findAll, renderScreen } from './helpers';

// The bar reads the safe-area insets, which a test renderer never measures.
const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const RUNS = 600;
const MAX_LENGTH = 6;
const CHARS = ['0', '1', '2', '5', '9', ',', '.', '-', ' ', 'a', 'e', 'Z'] as const;
const LENGTHS = [0, 1, 2, 3, 4, 5, 6, 8, 10, 14] as const;

/** The same 600 strings every run, the empty string first. */
function typedStrings(seed: number): string[] {
  const pick = pickFrom(seed);
  return [
    '',
    ...Array.from({ length: RUNS - 1 }, () =>
      Array.from({ length: pick(LENGTHS) }, () => pick(CHARS)).join(''),
    ),
  ];
}

/** The Done pill: the outermost pressable holding the Done text. */
const donePill = (tree: ReturnType<typeof renderScreen>) =>
  findAll(tree, (p) => typeof p.onPress === 'function' && p.minTapTarget === false)[0];

function renderBar(mode: NumberEntryMode, value = '', maxLength = MAX_LENGTH) {
  const onChange = jest.fn();
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <NumberEntryBar label="Amount" value={value} mode={mode} maxLength={maxLength} onChange={onChange} onDone={jest.fn()} />
    </SafeAreaProvider>,
  );
  const input = tree.root.findByProps({ accessibilityLabel: 'Amount', autoFocus: true });
  const type = (text: string) => act(() => (input.props.onChangeText as (v: string) => void)(text));
  return { tree, onChange, type };
}

/** Types each string into a fresh bar of the mode; returns what the bar kept and parsed, or null when it refused the string. */
function keptOrRefused(mode: NumberEntryMode, typed: readonly string[]): ([string, number] | null)[] {
  const { onChange, type } = renderBar(mode);
  return typed.map((text) => {
    const before = onChange.mock.calls.length;
    type(text);
    return onChange.mock.calls.length > before ? (onChange.mock.calls[before] as [string, number]) : null;
  });
}

function keptFrom(mode: NumberEntryMode, typed: readonly string[]): [string, number][] {
  return keptOrRefused(mode, typed).filter((call): call is [string, number] => call !== null);
}

describe.each([880, 1880, 2880])('seed %i', (seed) => {
  const typed = typedStrings(seed);

  test.each<[NumberEntryMode]>([['decimal'], ['numeric']])('%s mode refuses exactly the strings with a minus', (mode) => {
    keptOrRefused(mode, typed).forEach((call, i) => {
      if (typed[i].includes('-')) expect(call).toBeNull();
      else if (call === null) expect(typed[i].replace(/[^0-9.,]/g, '').length).toBeGreaterThan(MAX_LENGTH);
    });
  });

  test('decimal mode keeps digits and at most one point, never a minus or a comma', () => {
    const kept = keptFrom('decimal', typed);
    for (const [text, value] of kept) {
      expect(text).toMatch(/^\d*\.?\d*$/);
      expect(text.split('.').length).toBeLessThanOrEqual(2);
      expect(text).not.toMatch(/[-,]/);
      expect(text.length).toBeLessThanOrEqual(MAX_LENGTH);
      expect(value).toBe(Number(text) || 0);
    }
  });

  test('whole-number mode keeps digits only, no separator and no minus', () => {
    const kept = keptFrom('numeric', typed);
    for (const [text, value] of kept) {
      expect(text).toMatch(/^\d*$/);
      expect(text.length).toBeLessThanOrEqual(MAX_LENGTH);
      expect(value).toBe(Number(text) || 0);
    }
  });

  test.each<[NumberEntryMode]>([['decimal'], ['numeric']])('%s mode keeps the same text when its kept text is typed again', (mode) => {
    const once = keptFrom(mode, typed).map(([text]) => text);
    const twice = keptFrom(mode, once).map(([text]) => text);
    expect(twice).toEqual(once);
  });
});

describe('round 897: nothing is dropped silently', () => {
  test('a minus is refused whole, so the field keeps what it had', () => {
    const { onChange, type } = renderBar('decimal', '12');
    type('-12');
    type('12-');
    expect(onChange).not.toHaveBeenCalled();
  });

  test('a key past the cap is refused, not cut', () => {
    const { onChange, type } = renderBar('numeric', '123456');
    type('1234567');
    expect(onChange).not.toHaveBeenCalled();
  });

  test.each(['.', ','])('a lone %s cannot be done', (typedPoint) => {
    const { tree, onChange, type } = renderBar('decimal', '.');
    type(typedPoint);
    expect(onChange).toHaveBeenCalledWith('.', 0);
    expect(donePill(tree).props.disabled).toBe(true);
  });

  test.each(['', '0.', '12.5'])('%p can be done', (value) => {
    const { tree } = renderBar('decimal', value);
    expect(donePill(tree).props.disabled).toBe(false);
  });

  test('a real number, with a decimal comma, is kept', () => {
    const { onChange, type } = renderBar('decimal', '');
    type('12,5');
    expect(onChange).toHaveBeenCalledWith('12.5', 12.5);
  });
});

describe('round 1286: whole-number mode never scales a decimal', () => {
  test.each([
    ['12.5', '13'],
    ['12.4', '12'],
    ['12.', '12'],
  ])('%p is kept as %p, never with the point dropped', (typed, shown) => {
    const { onChange, type } = renderBar('numeric');
    type(typed);
    expect(onChange).toHaveBeenCalledWith(shown, Number(shown));
    expect(onChange).not.toHaveBeenCalledWith('125', 125);
  });
});

describe('round 1287: the Done pill speaks the app language', () => {
  afterEach(async () => {
    await act(async () => {
      await i18n.changeLanguage('en');
    });
  });

  test.each([
    ['es', 'Listo'],
    ['fr', 'Terminé'],
  ])('%s shows %p, not the English Done', async (lng, done) => {
    await act(async () => {
      await i18n.changeLanguage(lng);
    });
    const { tree } = renderBar('decimal');
    expect(allText(tree)).toContain(done);
    expect(allText(tree)).not.toContain('Done');
  });
});

describe('round 1315: a pasted thousands comma in decimal mode', () => {
  test.each([
    ['1,234', '1234', 1234],
    ['1,234.5', '1234.5', 1234.5],
    ['12,5', '12.5', 12.5],
    ['1.5', '1.5', 1.5],
    ['0,500', '0.500', 0.5],
    ['', '', 0],
  ])('%p is kept as %p', (typed, shown, value) => {
    const { onChange, type } = renderBar('decimal');
    type(typed);
    expect(onChange).toHaveBeenCalledWith(shown, value);
  });
});

describe('round 1317: a pasted es-style number in decimal mode', () => {
  test.each([
    ['1.234,5', '1234.5', 1234.5],
    ['12.345,678', '12345.678', 12345.678],
    ['1.234', '1.234', 1.234],
    ['1,234.5', '1234.5', 1234.5],
    ['0,500', '0.500', 0.5],
    ['', '', 0],
  ])('%p is kept as %p', (typed, shown, value) => {
    const { onChange, type } = renderBar('decimal', '', 10);
    type(typed);
    expect(onChange).toHaveBeenCalledWith(shown, value);
  });
});
