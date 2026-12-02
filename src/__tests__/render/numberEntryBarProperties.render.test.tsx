// PHASE4_ROWS.md row 31, hunt round 880: property tests on what NumberEntryBar
// (src/components/common/NumberEntryBar.tsx) keeps from any typed or pasted text.
// 600 seeded strings of digits, comma, point, minus, space and letters, through
// the rendered bar. The thousands separator (1,234 read as 1.234) is a known
// issue and is not asserted here. Pure render, no network.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import { NumberEntryBar, type NumberEntryMode } from '@/components/common/NumberEntryBar';
import { pickFrom } from '../helpers/seededPick';
import { act, renderScreen } from './helpers';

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

/** Types each string into a fresh bar of the mode; returns what the bar kept and parsed. */
function keptFrom(mode: NumberEntryMode, typed: readonly string[]): [string, number][] {
  const onChange = jest.fn();
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <NumberEntryBar label="Amount" value="" mode={mode} onChange={onChange} onDone={jest.fn()} />
    </SafeAreaProvider>,
  );
  const input = tree.root.findByProps({ accessibilityLabel: 'Amount', autoFocus: true });
  act(() => typed.forEach((text) => (input.props.onChangeText as (v: string) => void)(text)));
  return onChange.mock.calls as [string, number][];
}

describe.each([880, 1880, 2880])('seed %i', (seed) => {
  const typed = typedStrings(seed);

  test('decimal mode keeps digits and at most one point, never a minus or a comma', () => {
    const kept = keptFrom('decimal', typed);
    expect(kept).toHaveLength(RUNS);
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
    expect(kept).toHaveLength(RUNS);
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
