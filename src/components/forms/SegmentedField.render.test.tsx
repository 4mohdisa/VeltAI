// SegmentedField calls onChange only for a tap that changes the value: a tap on the
// option already selected used to reach the caller, which on Goals saved the plan again.
import { SegmentedField } from '@/components/forms/SegmentedField';
import { act, findAll, renderScreen } from '../../__tests__/render/helpers';

const OPTIONS = [
  { label: 'Grams', value: 'grams' },
  { label: 'Percent', value: 'percent' },
] as const;

test('a tap on the selected option does not call onChange; a tap on another calls it once with that value', async () => {
  const onChange = jest.fn();
  const tree = renderScreen(<SegmentedField options={[...OPTIONS]} value="grams" onChange={onChange} />);
  const tap = (label: string) =>
    act(() => (findAll(tree, (p) => p.accessibilityLabel === label && typeof p.onPress === 'function')[0].props.onPress as () => void)());

  await tap('Grams');
  expect(onChange).not.toHaveBeenCalled();

  await tap('Percent');
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange).toHaveBeenCalledWith('percent');
});
