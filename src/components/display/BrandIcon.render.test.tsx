// Row 41: BrandIcon draws a service's official brand file, unstretched, with its
// wording as the accessibility label, and nothing for a brand whose file is parked.
import en from '@/lib/i18n/locales/en.json';
import { findAll, renderScreen } from '@/__tests__/render/helpers';
import { BrandIcon, type Brand } from './BrandIcon';

const STRAVA_FILE = require('../../../assets/brand/strava/api_logo_cptblWith_strava_stack_orange.svg');

const marks = (brand: Brand, size = 34) => {
  const tree = renderScreen(<BrandIcon brand={brand} size={size} />);
  return { tree, images: findAll(tree, (p) => p.accessibilityRole === 'image' && p.source !== undefined) };
};
const flat = (style: unknown) => Object.assign({}, ...[style].flat(Infinity)) as { width: number; height: number };

test('Strava: the official Compatible with Strava file, at the height asked for and its own proportions', () => {
  const { images } = marks('strava', 34);
  expect(images.length).toBeGreaterThan(0);
  expect(images[0].props.source).toBe(STRAVA_FILE);
  expect(images[0].props.contentFit).toBe('contain');
  const { width, height } = flat(images[0].props.style);
  expect(height).toBe(34);
  expect(width / height).toBeCloseTo(176 / 60, 10);
});

test('Strava: the size prop sets the height and the width follows', () => {
  const { width, height } = flat(marks('strava', 60).images[0].props.style);
  expect({ width, height }).toEqual({ width: 176, height: 60 });
});

test('Strava: the accessibility label is the wording Strava asks for, from the locale file', () => {
  const { images } = marks('strava');
  expect(en.brand.compatibleWithStrava).toBe('Compatible with Strava');
  expect(images[0].props.accessibilityLabel).toBe(en.brand.compatibleWithStrava);
  expect(images[0].props.accessible).toBe(true);
});

test.each<Brand>(['whoop', 'appleHealth'])('%s is parked: nothing is rendered', (brand) => {
  const { tree, images } = marks(brand);
  expect(images).toHaveLength(0);
  expect(tree.toJSON()).toBeNull();
});
