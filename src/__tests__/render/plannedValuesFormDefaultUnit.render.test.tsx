// Soak row 31, hunt round 1464: PlannedValuesForm (src/components/gym/PlannedValuesForm.tsx)
// opened with no planned unit, as the exercise picker always opens it, started on kg
// whatever the user's weight unit. An lb user who typed 135 saved a 135 kg plan. With no
// unit given, the form now starts on the user's weight unit, as the session screen does.
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import { NumberEntryBar } from '@/components/common/NumberEntryBar';
import { PlannedValuesForm } from '@/components/gym/PlannedValuesForm';
import en from '@/lib/i18n/locales/en.json';
import { useSettingsStore } from '@/lib/settings/store';
import type { ExerciseLibraryItem } from '@/lib/types';
import type { WeightUnit } from '@/lib/units';
import { act, findAll, renderScreen, tapHost } from './helpers';

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 393, height: 852 },
  insets: { top: 59, left: 0, right: 0, bottom: 34 },
};

const BENCH: ExerciseLibraryItem = {
  id: 'ex1',
  name: 'Bench press',
  muscle_group_primary: 'chest',
  muscle_groups_secondary: [],
  category: 'compound',
  exercise_type: 'strength',
  equipment: '',
  difficulty: '',
  description: '',
  met_value: 5,
};

const units = useSettingsStore.getState().units;
afterEach(() => useSettingsStore.setState({ units }));

test.each<[WeightUnit]>([['lb'], ['kg']])('a %s user who types a weight saves it in that unit', (userUnit) => {
  useSettingsStore.setState({ units: { ...units, weight: userUnit } });
  const onSubmit = jest.fn();
  const tree = renderScreen(
    <SafeAreaProvider initialMetrics={METRICS}>
      <PlannedValuesForm exercise={BENCH} onSubmit={onSubmit} />
    </SafeAreaProvider>,
  );

  const weightBox = en.food.tileEditLabel.replace('{{label}}', en.exercisePicker.targetWeight);
  const [box] = findAll(tree, (p) => p.accessibilityLabel === weightBox && typeof p.onPress === 'function');
  act(() => (box.props.onPress as () => void)());
  const bar = tree.root.findByType(NumberEntryBar);
  expect(bar.props.label).toBe(`${en.exercisePicker.targetWeight} · ${userUnit}`);
  act(() => (bar.props.onChange as (text: string, value: number) => void)('135', 135));
  act(() => (bar.props.onDone as () => void)());

  tapHost(tree, en.exercisePicker.addExercise);
  expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ weight: 135, weight_unit: userUnit }));
});
