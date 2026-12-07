// OptionCard (src/components/onboarding/OptionCard.tsx), PHASE4_ROWS.md row 36:
// an optional decorative image above the label. Without it the card renders as
// before; with it the image shows, and the card's label, role and selected
// state are unchanged. The image source is a fixture, so nothing loads.
import { OptionCard } from '@/components/onboarding/OptionCard';
import { findAll, renderScreen } from './helpers';

const CLAY = { uri: 'clay-fixture.png' };

const render = (image?: typeof CLAY) =>
  renderScreen(<OptionCard icon="flame.fill" image={image} label="Build muscle" selected onPress={() => {}} />);

/** The card's accessible element: the one carrying its label. */
const card = (tree: ReturnType<typeof render>) =>
  findAll(tree, (p) => p.accessibilityLabel === 'Build muscle' && typeof p.onPress === 'function')[0];

const images = (tree: ReturnType<typeof render>) => findAll(tree, (p) => p.source === CLAY);
const icons = (tree: ReturnType<typeof render>) => findAll(tree, (p) => p.name === 'flame.fill');

test('without an image prop no image renders and the icon shows as before', () => {
  const tree = render();
  expect(images(tree)).toHaveLength(0);
  expect(icons(tree).length).toBeGreaterThan(0);
});

test('with an image prop the image renders in place of the icon, hidden from accessibility', () => {
  const tree = render(CLAY);
  const shown = images(tree);
  expect(shown.length).toBeGreaterThan(0);
  expect(shown[0].props.accessible).toBe(false);
  expect(icons(tree)).toHaveLength(0);
});

test('the accessible label and selected state are the same with and without the image', () => {
  const plain = card(render()).props;
  const withImage = card(render(CLAY)).props;
  expect(withImage.accessibilityLabel).toBe(plain.accessibilityLabel);
  expect(withImage.accessibilityState).toEqual(plain.accessibilityState);
  expect(withImage.accessibilityState).toEqual({ selected: true });
});
