// BodyFigure (PHASE4_ROWS.md rows 37 and 39): every body type draws its own
// silhouette, the size prop sets the height, the figure is a labelled image, each
// body region is its own shape in the front and back views, and `highlights`
// lays the streak accent over the regions of the muscle groups it names.
import { BodyFigure } from '@/components/body/BodyFigure';
import { BODY_SHAPES, bodyRegions, type BodyView } from '@/components/body/bodyRegions';
import { MUSCLE_GROUPS } from '@/components/gym/MuscleChart';
import { categoryAccent, color } from '@/lib/design/tokens';
import en from '@/lib/i18n/locales/en.json';
import type { BodyType } from '@/lib/types';
import { findAll, renderScreen } from './helpers';

const LABELS: Record<BodyType, string> = {
  skinny: en.onboarding.bodyType.skinny,
  skinny_fat: en.onboarding.bodyType.skinnyFat,
  average: en.onboarding.bodyType.average,
  overweight: en.onboarding.bodyType.overweight,
  muscular: en.onboarding.bodyType.muscular,
};
const TYPES = Object.keys(LABELS) as BodyType[];
const VIEWS: BodyView[] = ['front', 'back'];
const LIMBS = ['left', 'right'].flatMap((side) => ['upper-arm', 'forearm', 'thigh', 'lower-leg'].map((part) => `${part}-${side}`));
const REGION_IDS: Record<BodyView, string[]> = {
  front: ['head', 'shoulders', 'chest', 'core', 'hips', ...LIMBS],
  back: ['head', 'shoulders', 'back', 'glutes', ...LIMBS],
};

type Tree = ReturnType<typeof renderScreen>;
const figure = (tree: Tree) => findAll(tree, (p) => p.testID === 'body-figure')[0];
const shape = (tree: Tree, id: string) => findAll(tree, (p) => p.testID === id)[0];
const highlightIds = (tree: Tree) =>
  new Set(findAll(tree, (p) => String(p.testID).startsWith('body-figure-highlight-')).map((n) => n.props.testID));

test.each(TYPES)('%s: renders an image labelled with its body type', (bodyType) => {
  const props = figure(renderScreen(<BodyFigure bodyType={bodyType} size={64} />)).props;
  expect(props.accessibilityRole).toBe('image');
  expect(props.accessibilityLabel).toBe(`${LABELS[bodyType]} body figure`);
});

test('every body type draws a different silhouette', () => {
  const drawn = TYPES.map((bodyType) => JSON.stringify(bodyRegions(bodyType, 'front')));
  expect(new Set(drawn).size).toBe(TYPES.length);
});

test('the builds differ the way their names say', () => {
  expect(BODY_SHAPES.overweight.waist).toBeGreaterThan(BODY_SHAPES.average.waist);
  expect(BODY_SHAPES.skinny.waist).toBeLessThan(BODY_SHAPES.average.waist);
  expect(BODY_SHAPES.skinny_fat.waist).toBeGreaterThan(BODY_SHAPES.skinny.waist);
  expect(BODY_SHAPES.muscular.shoulder).toBeGreaterThan(BODY_SHAPES.average.shoulder);
});

test('size sets the height, and half of it the width', () => {
  const props = figure(renderScreen(<BodyFigure bodyType="average" size={120} />)).props;
  expect(props.height).toBe(120);
  expect(props.width).toBe(60);
});

test.each(VIEWS)('%s view: each region is its own shape in the base tint', (view) => {
  expect(bodyRegions('average', view).map((r) => r.id)).toEqual(REGION_IDS[view]);
  const tree = renderScreen(<BodyFigure bodyType="average" size={64} view={view} />);
  for (const id of REGION_IDS[view]) {
    const props = shape(tree, `body-figure-${id}`).props;
    expect(props.fill ?? props.stroke).toBe(color.label);
  }
});

test('the regions tile the row 37 front silhouette', () => {
  const byId = Object.fromEntries(bodyRegions('average', 'front').map((r) => [r.id, r]));
  expect(byId.shoulders).toMatchObject({ points: '45,25 29,37 71,37 55,25' });
  expect(byId.chest).toMatchObject({ points: '29,37 32,56 68,56 71,37' });
  expect(byId.core).toMatchObject({ points: '32,56 35,80 65,80 68,56' });
  expect(byId.hips).toMatchObject({ points: '35,80 33,100 33,106 67,106 67,100 65,80' });
  expect(byId['upper-arm-left']).toMatchObject({ x1: 25.5, y1: 42, x2: 23.5, y2: 71, width: 9 });
  expect(byId['forearm-left']).toMatchObject({ x1: 23.5, y1: 71, x2: 21.5, y2: 100, width: 9 });
  expect(byId['thigh-right']).toMatchObject({ points: '51,104 54,150 65,150 68,104' });
  expect(byId['lower-leg-right']).toMatchObject({ points: '54,150 55.1,190 63.9,190 65,150' });
});

test('the back view has its own cuts over the same outline', () => {
  const back = Object.fromEntries(bodyRegions('average', 'back').map((r) => [r.id, r]));
  expect(back.back).toMatchObject({ group: 'back', points: '29,37 32,56 35,80 65,80 68,56 71,37' });
  expect(back.glutes).toMatchObject({ group: 'glutes' });
  expect(back['upper-arm-left']).toMatchObject({ group: 'triceps' });
  expect(back['thigh-left']).toMatchObject({ group: 'hamstrings' });
  expect(back['lower-leg-left']).toMatchObject({ group: 'calves' });
});

test('the two views between them cover exactly the MuscleChart groups', () => {
  const groups = VIEWS.flatMap((view) => bodyRegions('average', view).flatMap((r) => (r.group ? [r.group] : [])));
  expect(new Set(groups)).toEqual(new Set(MUSCLE_GROUPS));
});

test('highlights lay the accent over the named groups only, clamped to 0..1', () => {
  const highlights = { chest: 0.5, quadriceps: 2, core: 0, glutes: 1, shoulders: -1 };
  const front = renderScreen(<BodyFigure bodyType="average" size={64} highlights={highlights} />);
  expect(highlightIds(front)).toEqual(
    new Set(['body-figure-highlight-chest', 'body-figure-highlight-thigh-left', 'body-figure-highlight-thigh-right']),
  );
  expect(shape(front, 'body-figure-highlight-chest').props).toMatchObject({ fill: categoryAccent.streak, opacity: 0.5 });
  expect(shape(front, 'body-figure-highlight-thigh-left').props.opacity).toBe(1);
  expect(shape(front, 'body-figure-chest').props.fill).toBe(color.label);

  const back = renderScreen(<BodyFigure bodyType="average" size={64} view="back" highlights={highlights} />);
  expect(highlightIds(back)).toEqual(new Set(['body-figure-highlight-glutes']));
});

test.each(VIEWS)('%s view: an empty highlights map matches the base look', (view) => {
  const base = renderScreen(<BodyFigure bodyType="average" size={64} view={view} />);
  const empty = renderScreen(<BodyFigure bodyType="average" size={64} view={view} highlights={{}} />);
  expect(highlightIds(empty).size).toBe(0);
  expect(empty.toJSON()).toEqual(base.toJSON());
});

test('the back view says so in its label', () => {
  const props = figure(renderScreen(<BodyFigure bodyType="average" size={64} view="back" />)).props;
  expect(props.accessibilityLabel).toBe(`${LABELS.average} body figure, back view`);
});

test('a decorative figure has no label and is hidden from screen readers', () => {
  const props = figure(renderScreen(<BodyFigure bodyType="average" size={64} decorative />)).props;
  expect(props.accessible).toBe(false);
  expect(props.accessibilityLabel).toBeUndefined();
  expect(props.accessibilityRole).toBeUndefined();
  expect(props.accessibilityElementsHidden).toBe(true);
  expect(props.importantForAccessibility).toBe('no-hide-descendants');
});
