// BodyFigure (PHASE4_ROWS.md row 37): every body type draws its own silhouette,
// the size prop sets the height (and half of it the width), and the figure is
// an image labelled from the en body type strings.
import { BodyFigure, BODY_SHAPES } from '@/components/onboarding/BodyFigure';
import en from '@/lib/i18n/locales/en.json';
import type { BodyType } from '@/lib/types';
import { findAll, renderScreen } from '@/__tests__/render/helpers';

const LABELS: Record<BodyType, string> = {
  skinny: en.onboarding.bodyType.skinny,
  skinny_fat: en.onboarding.bodyType.skinnyFat,
  average: en.onboarding.bodyType.average,
  overweight: en.onboarding.bodyType.overweight,
  muscular: en.onboarding.bodyType.muscular,
};
const TYPES = Object.keys(LABELS) as BodyType[];

const render = (bodyType: BodyType, size = 64) => renderScreen(<BodyFigure bodyType={bodyType} size={size} />);
const figure = (tree: ReturnType<typeof render>) => findAll(tree, (p) => p.testID === 'body-figure')[0];
const torso = (tree: ReturnType<typeof render>) =>
  findAll(tree, (p) => p.testID === 'body-figure-torso')[0].props.points as string;

test.each(TYPES)('%s: renders an image labelled with its body type', (bodyType) => {
  const props = figure(render(bodyType)).props;
  expect(props.accessibilityRole).toBe('image');
  expect(props.accessibilityLabel).toBe(`${LABELS[bodyType]} body figure`);
});

test('every body type draws a different torso', () => {
  expect(new Set(TYPES.map((bodyType) => torso(render(bodyType)))).size).toBe(TYPES.length);
});

test('the builds differ the way their names say', () => {
  expect(BODY_SHAPES.overweight.waist).toBeGreaterThan(BODY_SHAPES.average.waist);
  expect(BODY_SHAPES.skinny.waist).toBeLessThan(BODY_SHAPES.average.waist);
  expect(BODY_SHAPES.skinny_fat.waist).toBeGreaterThan(BODY_SHAPES.skinny.waist);
  expect(BODY_SHAPES.muscular.shoulder).toBeGreaterThan(BODY_SHAPES.average.shoulder);
});

test('size sets the height, and half of it the width', () => {
  const props = figure(render('average', 120)).props;
  expect(props.height).toBe(120);
  expect(props.width).toBe(60);
});
