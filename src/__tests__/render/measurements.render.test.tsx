// The "A few more details" screen — the one where Continue did nothing.
// These EXECUTE the screen; they are not source-text greps.
import MeasurementsScreen from '@/app/onboarding/measurements';
import i18n from '@/lib/i18n';
import en from '@/lib/i18n/locales/en.json';
import es from '@/lib/i18n/locales/es.json';
import fr from '@/lib/i18n/locales/fr.json';
import { useOnboardingStore } from '@/lib/stores/onboarding';
import { router } from 'expo-router';
import { act, renderScreen, buttonWithTitle, allText, findAll } from './helpers';

beforeEach(() => {
  useOnboardingStore.getState().reset();
});

afterEach(async () => {
  await act(async () => {
    await i18n.changeLanguage('en');
  });
});

test('SYMPTOM 2: a disabled Continue on an empty form states its reason', () => {
  const tree = renderScreen(<MeasurementsScreen />);
  const cont = buttonWithTitle(tree, 'Continue');
  expect(cont).toBeDefined();
  // Row 42 (2026-12-07): Continue waits for age, height and weight. A disabled button
  // with no stated reason was the bug, so the line above it names what is missing.
  expect(cont!.props.disabled).toBe(true);
  expect(allText(tree)).toContain('To continue, add: Age, Height, Current weight');
});

test('SYMPTOM 2: pressing Continue, then clearing the age, states the specific reason per field', () => {
  const tree = renderScreen(<MeasurementsScreen />);
  // Nothing is shouted at an untouched form.
  expect(allText(tree)).not.toContain('Enter your age');

  // Continue opens once age, height and weight are valid; sex is still unanswered.
  typeIn(tree, 'Age', '30');
  typeIn(tree, 'Height in centimetres', '180');
  typeIn(tree, 'Current weight in kilograms', '70');
  TestPress(buttonWithTitle(tree, 'Continue')!);
  typeIn(tree, 'Age', '');

  // The exact messages, next to the offending fields — not a generic toast,
  // and emphatically not silence.
  const text = allText(tree);
  expect(text).toContain('Enter your age');
  expect(text).toContain('Choose one so your targets are accurate');
});

test('ITEM 6: the age band matches the server exactly (13..120)', () => {
  const tree = renderScreen(<MeasurementsScreen />);
  const age = findAll(tree, (p) => p.label === 'Age')[0];
  const setAge = age.props.onChangeText as (t: string) => void;

  act(() => setAge('12'));
  expect(allText(tree)).toContain('Enter an age between 13 and 120');

  act(() => setAge('121'));
  expect(allText(tree)).toContain('Enter an age between 13 and 120');

  // 100 was the old client ceiling — the server accepts it, so the client
  // must not invent a stricter rule and refuse input the API would take.
  act(() => setAge('105'));
  expect(allText(tree)).not.toContain('Enter an age between 13 and 120');
});

test('ITEM 3: sex starts unselected — no value is chosen for the user', () => {
  const tree = renderScreen(<MeasurementsScreen />);
  // The segmented control marks its chosen option accessibilityState.selected.
  const selected = findAll(tree, (p) => {
    const st = p.accessibilityState as { selected?: boolean } | undefined;
    const label = p.accessibilityLabel;
    return st?.selected === true && (label === 'Male' || label === 'Female' || label === 'Prefer not to say');
  });
  expect(selected).toHaveLength(0);
});

test('ITEM 4: the target-weight field follows the weight unit toggle', () => {
  useOnboardingStore.getState().setGoal('lose'); // target weight only shows for lose/muscle
  const tree = renderScreen(<MeasurementsScreen />);
  expect(allText(tree)).toContain('Target weight (kg)');

  const lb = findAll(tree, (p) => p.accessibilityLabel === 'lb')[0];
  expect(lb).toBeDefined();
  TestPress(lb);
  expect(allText(tree)).toContain('Target weight (lb)');
});

test('ITEM 4: flipping kg<->lb CONVERTS the typed value instead of reinterpreting it', () => {
  const tree = renderScreen(<MeasurementsScreen />);
  const weight = findAll(tree, (p) => p.accessibilityLabel === 'Current weight in kilograms')[0];
  act(() => (weight.props.onChangeText as (t: string) => void)('70'));

  // Flip to lb: 70 kg is 154.3 lb, NOT "70 lb" (which would silently restate
  // the user's weight as 31.8 kg and feed that into BMR).
  TestPress(findAll(tree, (p) => p.accessibilityLabel === 'lb')[0]);
  const lbField = findAll(tree, (p) => p.accessibilityLabel === 'Current weight in pounds')[0];
  expect(parseFloat(lbField.props.value as string)).toBeCloseTo(154.3, 1);

  // And back again — the round trip returns the original.
  TestPress(findAll(tree, (p) => p.accessibilityLabel === 'kg')[0]);
  const kgField = findAll(tree, (p) => p.accessibilityLabel === 'Current weight in kilograms')[0];
  expect(parseFloat(kgField.props.value as string)).toBeCloseTo(70, 1);
});

// Row 31, round 1080: digits the parser cannot read and a weight too large to convert.
test('Arabic-Indic and Devanagari digits in the weight are refused as invalid, never shown as NaN', () => {
  for (const typed of ['١٢٣', '१२३']) {
    useOnboardingStore.getState().reset();
    const tree = renderScreen(<MeasurementsScreen />);
    const weight = findAll(tree, (p) => p.accessibilityLabel === 'Current weight in kilograms')[0];
    act(() => (weight.props.onChangeText as (t: string) => void)(typed));
    TestPress(findAll(tree, (p) => p.accessibilityLabel === 'lb')[0]);
    expect(buttonWithTitle(tree, 'Continue')!.props.disabled).toBe(true);
    expect(useOnboardingStore.getState().weight_kg ?? null).toBeNull();
    expect(allText(tree)).not.toContain('NaN');
  }
});

test('a weight too large to convert never shows Infinity after flipping to lb', () => {
  const tree = renderScreen(<MeasurementsScreen />);
  const weight = findAll(tree, (p) => p.accessibilityLabel === 'Current weight in kilograms')[0];
  act(() => (weight.props.onChangeText as (t: string) => void)('1' + '0'.repeat(308)));
  TestPress(findAll(tree, (p) => p.accessibilityLabel === 'lb')[0]);
  const lbField = findAll(tree, (p) => p.accessibilityLabel === 'Current weight in pounds')[0];
  expect(lbField.props.value).not.toMatch(/Infinity|∞/);
  expect(allText(tree)).not.toMatch(/Infinity|∞/);
});

test('ITEM 4: flipping cm<->ft/in carries the height across', () => {
  const tree = renderScreen(<MeasurementsScreen />);
  const cm = findAll(tree, (p) => p.accessibilityLabel === 'Height in centimetres')[0];
  act(() => (cm.props.onChangeText as (t: string) => void)('180'));

  TestPress(findAll(tree, (p) => p.accessibilityLabel === 'ft / in')[0]);
  const feet = findAll(tree, (p) => p.accessibilityLabel === 'Height, feet')[0];
  const inches = findAll(tree, (p) => p.accessibilityLabel === 'Height, inches')[0];
  // 180 cm = 70.9 in = 5 ft 11 in — not two empty boxes.
  expect(feet.props.value).toBe('5');
  expect(inches.props.value).toBe('11');
});

// Row 31 decision: unreadable ft/in is no height, so flipping back to cm keeps the last good cm height.
test('switching back to cm after unreadable feet keeps the last good cm height, and Continue saves it', () => {
  const tree = renderScreen(<MeasurementsScreen />);
  const type = (label: string, text: string) =>
    act(() => (findAll(tree, (p) => p.accessibilityLabel === label || p.label === label)[0].props.onChangeText as (t: string) => void)(text));
  type('Age', '30');
  TestPress(findAll(tree, (p) => p.accessibilityLabel === 'Male')[0]);
  type('Current weight in kilograms', '70');
  type('Height in centimetres', '170');

  TestPress(findAll(tree, (p) => p.accessibilityLabel === 'ft / in')[0]);
  type('Height, feet', '5x');
  TestPress(findAll(tree, (p) => p.accessibilityLabel === 'cm')[0]);

  expect(findAll(tree, (p) => p.accessibilityLabel === 'Height in centimetres')[0].props.value).toBe('170');
  jest.mocked(router.push).mockClear();
  TestPress(buttonWithTitle(tree, 'Continue')!);
  expect(useOnboardingStore.getState().height_cm).toBe(170);
  expect(router.push).toHaveBeenCalledTimes(1);
});

test('SYMPTOM 1: what you type is persisted before you press Continue', () => {
  const tree = renderScreen(<MeasurementsScreen />);
  const age = findAll(tree, (p) => p.label === 'Age')[0];
  act(() => (age.props.onChangeText as (t: string) => void)('34'));
  TestPress(findAll(tree, (p) => p.accessibilityLabel === 'Male')[0]);

  // No Continue press. A reload at this instant must not lose the answers,
  // so they have to be in the persisted store already.
  expect(useOnboardingStore.getState().age).toBe(34);
  expect(useOnboardingStore.getState().sex).toBe('male');
});

test('SYMPTOM 1: height, weight and units persist in canonical form as they change, before Continue', () => {
  const tree = renderScreen(<MeasurementsScreen />);
  const type = (label: string, text: string) =>
    act(() => (findAll(tree, (p) => p.accessibilityLabel === label)[0].props.onChangeText as (t: string) => void)(text));

  type('Current weight in kilograms', '70,5');
  expect(useOnboardingStore.getState().weight_kg).toBe(70.5);
  type('Current weight in kilograms', '70');
  expect(useOnboardingStore.getState().weight_kg).toBe(70);

  // The unit flip converts the text, so the stored kilograms hold and the unit is saved.
  TestPress(findAll(tree, (p) => p.accessibilityLabel === 'lb')[0]);
  expect(useOnboardingStore.getState().weight_unit).toBe('lb');
  expect(useOnboardingStore.getState().weight_kg).toBeCloseTo(70, 1);

  // ft/in typing reaches the store as centimetres, with the typed boxes kept.
  TestPress(findAll(tree, (p) => p.accessibilityLabel === 'ft / in')[0]);
  type('Height, feet', '6');
  type('Height, inches', '0');
  expect(useOnboardingStore.getState().height_cm).toBe(183);
  expect(useOnboardingStore.getState().height_ft_text).toBe('6');
});

test('ITEM 7: the screen never routes to a legal or consent screen', () => {
  const tree = renderScreen(<MeasurementsScreen />);
  typeIn(tree, 'Age', '30');
  typeIn(tree, 'Height in centimetres', '180');
  typeIn(tree, 'Current weight in kilograms', '70');
  TestPress(buttonWithTitle(tree, 'Continue')!); // blocked path: sex is unanswered
  const targets = [...(router.push as jest.Mock).mock.calls, ...(router.replace as jest.Mock).mock.calls].flat().map(String);
  expect(targets.some((t) => t.includes('legal'))).toBe(false);
  expect(targets.some((t) => t.includes('consent'))).toBe(false);
});

test('ITEM 1: height and weight are required, each with its own visible reason', () => {
  const tree = renderScreen(<MeasurementsScreen />);
  // Age, height and weight open Continue; sex left unanswered holds the press on this
  // screen. Clearing height and weight after it leaves them as the only blockers named.
  typeIn(tree, 'Age', '30');
  typeIn(tree, 'Height in centimetres', '180');
  typeIn(tree, 'Current weight in kilograms', '70');
  TestPress(buttonWithTitle(tree, 'Continue')!);
  typeIn(tree, 'Height in centimetres', '');
  typeIn(tree, 'Current weight in kilograms', '');
  const text = allText(tree);
  expect(text).toContain('Enter your height');
  expect(text).toContain('Enter your weight');

  // And nothing was written as a stand-in for what the user did not enter.
  expect(useOnboardingStore.getState().height_cm).toBeNull();
  expect(useOnboardingStore.getState().weight_kg).toBeNull();
});

test('ITEM 1: a complete form stores exactly what was typed, no substitution', () => {
  const tree = renderScreen(<MeasurementsScreen />);
  act(() => (findAll(tree, (p) => p.label === 'Age')[0].props.onChangeText as (t: string) => void)('30'));
  TestPress(findAll(tree, (p) => p.accessibilityLabel === 'Male')[0]);
  act(() => (findAll(tree, (p) => p.accessibilityLabel === 'Height in centimetres')[0].props.onChangeText as (t: string) => void)('183'));
  act(() => (findAll(tree, (p) => p.accessibilityLabel === 'Current weight in kilograms')[0].props.onChangeText as (t: string) => void)('88'));

  TestPress(buttonWithTitle(tree, 'Continue')!);
  expect(useOnboardingStore.getState().height_cm).toBe(183);
  expect(useOnboardingStore.getState().weight_kg).toBe(88);
  // 170 / 70 are the deleted medians — they must never appear.
  expect(useOnboardingStore.getState().height_cm).not.toBe(170);
  expect(useOnboardingStore.getState().weight_kg).not.toBe(70);
});

function typeIn(tree: ReturnType<typeof renderScreen>, label: string, text: string): void {
  const box = findAll(tree, (p) => (p.label === label || p.accessibilityLabel === label) && typeof p.onChangeText === 'function')[0];
  act(() => (box.props.onChangeText as (t: string) => void)(text));
}

function TestPress(node: { props: Record<string, unknown> }): void {
  const onPress = node.props.onPress as (() => void) | undefined;
  expect(typeof onPress).toBe('function');
  act(() => onPress!());
}

test('ITEM 5: the ft/in the user typed are restored verbatim, not recomputed from cm', () => {
  // First visit: switch to ft/in and type a height.
  const first = renderScreen(<MeasurementsScreen />);
  const ftin = findAll(first, (p) => p.accessibilityLabel === 'ft / in')[0];
  act(() => (ftin.props.onPress as () => void)());
  act(() => (findAll(first, (p) => p.accessibilityLabel === 'Height, feet')[0].props.onChangeText as (t: string) => void)('5'));
  act(() => (findAll(first, (p) => p.accessibilityLabel === 'Height, inches')[0].props.onChangeText as (t: string) => void)('11'));

  // Remount, as a reload or a back/forward would.
  const second = renderScreen(<MeasurementsScreen />);
  const feet = findAll(second, (p) => p.accessibilityLabel === 'Height, feet')[0];
  const inches = findAll(second, (p) => p.accessibilityLabel === 'Height, inches')[0];
  expect(feet?.props.value).toBe('5');
  expect(inches?.props.value).toBe('11');
});

// Soak round 2: 182 cm is 71.65 in. Rounding the inches left over after the feet
// gave 5 ft 12 in and an inches error the moment the unit changed; it is 6 ft 0 in.
describe.each([
  ['en', en],
  ['es', es],
  ['fr', fr],
])('%s: cm to ft/in never makes 12 inches', (lang, locale) => {
  const m = locale.onboarding.measurements;

  test.each([
    ['182', '6', '0'],
    ['152', '5', '0'],
    ['180', '5', '11'],
  ])('%s cm becomes %s ft %s in, with no height error', async (cm, feet, inches) => {
    await act(async () => {
      await i18n.changeLanguage(lang);
    });
    const tree = renderScreen(<MeasurementsScreen />);
    const field = (label: string) => findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onChangeText === 'function')[0];
    act(() => (field(m.heightCmA11y).props.onChangeText as (t: string) => void)(cm));
    act(() => (findAll(tree, (p) => p.accessibilityLabel === m.unitFtIn)[0].props.onPress as () => void)());

    expect(field(m.heightFeetA11y).props.value).toBe(feet);
    expect(field(m.heightInchesA11y).props.value).toBe(inches);
    expect(field(m.heightFeetA11y).props.error).toBeUndefined();
    expect(field(m.heightInchesA11y).props.error).toBeUndefined();
  });
});

// Soak round 3: parseFloat stopped at the first letter, so "70abc" was saved as
// 70 kg and "180cm" as 180 cm, while the age box refused "30abc".
describe('trailing text after a weight or cm height is refused, as the age box refuses it', () => {
  const fill = (tree: ReturnType<typeof renderScreen>, label: string, text: string) =>
    act(() => (findAll(tree, (p) => p.accessibilityLabel === label || p.label === label)[0].props.onChangeText as (t: string) => void)(text));
  const errorOf = (tree: ReturnType<typeof renderScreen>, label: string) =>
    findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onChangeText === 'function')[0].props.error;
  const complete = (tree: ReturnType<typeof renderScreen>) => {
    fill(tree, 'Age', '30');
    TestPress(findAll(tree, (p) => p.accessibilityLabel === 'Male')[0]);
    fill(tree, 'Current weight in kilograms', '70');
    fill(tree, 'Height in centimetres', '180');
  };

  test.each(['70abc', '70 kg', '7 0', '70.5.5', '1e2'])('weight "%s" shows the range message, saves no weight and blocks Continue', (typed) => {
    const tree = renderScreen(<MeasurementsScreen />);
    complete(tree);
    fill(tree, 'Current weight in kilograms', typed);

    expect(errorOf(tree, 'Current weight in kilograms')).toBe('Enter a weight between 30 and 300 kg');
    expect(useOnboardingStore.getState().weight_kg ?? null).toBeNull();
    expect(buttonWithTitle(tree, 'Continue')!.props.disabled).toBe(true);
  });

  test.each(['180cm', '180 cm', '1 80', '18o'])('cm height "%s" shows the range message, saves no height and blocks Continue', (typed) => {
    const tree = renderScreen(<MeasurementsScreen />);
    complete(tree);
    fill(tree, 'Height in centimetres', typed);

    expect(errorOf(tree, 'Height in centimetres')).toBe('Enter a height between 100 and 250 cm');
    expect(useOnboardingStore.getState().height_cm ?? null).toBeNull();
    expect(buttonWithTitle(tree, 'Continue')!.props.disabled).toBe(true);
  });

  test.each([
    ['70.5', 70.5],
    ['70,5', 70.5],
    ['70.', 70],
    [' 70 ', 70],
  ])('weight "%s" is still read as %s kg', (typed, kg) => {
    const tree = renderScreen(<MeasurementsScreen />);
    fill(tree, 'Current weight in kilograms', typed);
    expect(errorOf(tree, 'Current weight in kilograms')).toBeUndefined();
    expect(useOnboardingStore.getState().weight_kg).toBe(kg);
  });
});

// Soak round 3: a height stored in cm with the ft/in unit but no saved ft/in text
// reopened as two empty boxes, and the first render then cleared the stored height.
describe('a stored height reopened in ft/in', () => {
  const box = (tree: ReturnType<typeof renderScreen>, label: string) =>
    findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onChangeText === 'function')[0];

  test('fills the feet and inches boxes from the stored height and keeps the stored value', () => {
    useOnboardingStore.getState().setMeasurements({ height_cm: 182, height_unit: 'ftin' });
    const tree = renderScreen(<MeasurementsScreen />);

    expect(box(tree, 'Height, feet').props.value).toBe('6');
    expect(box(tree, 'Height, inches').props.value).toBe('0');
    expect(box(tree, 'Height, feet').props.error).toBeUndefined();
    // 6 ft 0 in is 183 cm; the stored 182 is not rewritten by opening the screen.
    expect(useOnboardingStore.getState().height_cm).toBe(182);
  });

  test('keeps the stored value on a second reopen too', () => {
    useOnboardingStore.getState().setMeasurements({ height_cm: 182, height_unit: 'ftin' });
    renderScreen(<MeasurementsScreen />);
    const second = renderScreen(<MeasurementsScreen />);

    expect(box(second, 'Height, feet').props.value).toBe('6');
    expect(useOnboardingStore.getState().height_cm).toBe(182);
  });

  test('an edit to a box writes the height the boxes now say', () => {
    useOnboardingStore.getState().setMeasurements({ height_cm: 182, height_unit: 'ftin' });
    const tree = renderScreen(<MeasurementsScreen />);
    act(() => (box(tree, 'Height, inches').props.onChangeText as (t: string) => void)('1'));

    expect(useOnboardingStore.getState().height_cm).toBe(185); // 73 in
  });

  test('switching a typed cm height to ft/in does not rewrite it either', () => {
    const tree = renderScreen(<MeasurementsScreen />);
    act(() => (box(tree, 'Height in centimetres').props.onChangeText as (t: string) => void)('182'));
    TestPress(findAll(tree, (p) => p.accessibilityLabel === 'ft / in')[0]);

    expect(box(tree, 'Height, feet').props.value).toBe('6');
    expect(useOnboardingStore.getState().height_cm).toBe(182);
  });

  // Round 529: the boxes were filled from the decimal and checked against the whole cm.
  test.each(['153.5', '151.4'])('a decimal cm height (%s) keeps its saved value across both unit switches', (typed) => {
    const tree = renderScreen(<MeasurementsScreen />);
    act(() => (box(tree, 'Height in centimetres').props.onChangeText as (t: string) => void)(typed));
    const saved = useOnboardingStore.getState().height_cm;
    TestPress(findAll(tree, (p) => p.accessibilityLabel === 'ft / in')[0]);

    expect(useOnboardingStore.getState().height_cm).toBe(saved);
    TestPress(findAll(tree, (p) => p.accessibilityLabel === 'cm')[0]);
    expect(box(tree, 'Height in centimetres').props.value).toBe(String(saved));
    expect(useOnboardingStore.getState().height_cm).toBe(saved);
  });
});

// Soak round 4: with both ft/in boxes blank, "Enter your height" sat under the feet
// box alone. It belongs to the pair, so it shows once under both, as it does for cm.
describe('ft/in height messages', () => {
  const REQUIRED = 'Enter your height';
  const open = () => {
    const tree = renderScreen(<MeasurementsScreen />);
    TestPress(findAll(tree, (p) => p.accessibilityLabel === 'ft / in')[0]);
    return tree;
  };
  const box = (tree: ReturnType<typeof renderScreen>, label: string) =>
    findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onChangeText === 'function')[0];
  const fill = (tree: ReturnType<typeof renderScreen>, label: string, text: string) =>
    act(() => (box(tree, label).props.onChangeText as (t: string) => void)(text));
  const shown = (tree: ReturnType<typeof renderScreen>, message: string) => allText(tree).split(JSON.stringify(message)).length - 1;
  // Age and weight valid, sex unanswered: a press with a valid height stays on this screen.
  const completeExceptSex = (tree: ReturnType<typeof renderScreen>) => {
    typeIn(tree, 'Age', '30');
    typeIn(tree, 'Current weight in kilograms', '70');
  };

  test('both boxes blank: one required message for the pair, nothing saved, Continue blocked', () => {
    const tree = open();
    expect(shown(tree, REQUIRED)).toBe(0);

    jest.mocked(router.push).mockClear();
    completeExceptSex(tree);
    fill(tree, 'Height, feet', '5');
    TestPress(buttonWithTitle(tree, 'Continue')!);
    fill(tree, 'Height, feet', '');

    expect(shown(tree, REQUIRED)).toBe(1);
    expect(box(tree, 'Height, feet').props.error).toBeUndefined();
    expect(box(tree, 'Height, inches').props.error).toBeUndefined();
    expect(useOnboardingStore.getState().height_cm ?? null).toBeNull();
    expect(router.push).not.toHaveBeenCalled();
  });

  test('cm: the required message still shows once, under the cm box', () => {
    const tree = renderScreen(<MeasurementsScreen />);
    completeExceptSex(tree);
    fill(tree, 'Height in centimetres', '180');
    TestPress(buttonWithTitle(tree, 'Continue')!);
    fill(tree, 'Height in centimetres', '');

    expect(shown(tree, REQUIRED)).toBe(1);
    expect(box(tree, 'Height in centimetres').props.error).toBe(REQUIRED);
  });

  test('only feet filled: blank inches count as 0, so there is no message and the height is saved', () => {
    const tree = open();
    completeExceptSex(tree);
    fill(tree, 'Height, feet', '5');
    TestPress(buttonWithTitle(tree, 'Continue')!);

    expect(shown(tree, REQUIRED)).toBe(0);
    expect(box(tree, 'Height, feet').props.error).toBeUndefined();
    expect(box(tree, 'Height, inches').props.error).toBeUndefined();
    expect(useOnboardingStore.getState().height_cm).toBe(152);
  });

  test('only inches filled: the feet box asks for feet, and no height is saved', () => {
    const tree = open();
    fill(tree, 'Height, inches', '6');

    expect(box(tree, 'Height, feet').props.error).toBe('Enter a height between 3 and 8 ft');
    expect(box(tree, 'Height, inches').props.error).toBeUndefined();
    expect(shown(tree, REQUIRED)).toBe(0);
    expect(buttonWithTitle(tree, 'Continue')!.props.disabled).toBe(true);
  });
});
