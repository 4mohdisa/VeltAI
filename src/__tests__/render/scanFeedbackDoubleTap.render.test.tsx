// ScanFeedbackPrompt (src/components/food/scan/ScanFeedbackPrompt.tsx): the prompt takes one
// rating. Two chips tapped before it leaves used to send two ratings for one scan.
import { ScanFeedbackPrompt } from '@/components/food/scan/ScanFeedbackPrompt';
import en from '@/lib/i18n/locales/en.json';
import { act, findAll, renderScreen } from './helpers';

test('two quick taps on the rating chips rate the scan once, with the first', () => {
  const onRate = jest.fn();
  const tree = renderScreen(<ScanFeedbackPrompt onRate={onRate} onDismiss={jest.fn()} />);
  const tap = (label: string) =>
    findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onPress === 'function')[0].props.onPress as () => void;
  const wayOff = tap(en.scanCards.wayOff);
  const spotOn = tap(en.scanCards.spotOn);
  act(() => {
    wayOff();
    spotOn();
  });

  expect(onRate.mock.calls).toEqual([['way_off']]);
  act(() => tree.unmount());
});
