// ParameterForm (src/components/gym/ParameterForm.tsx) pushes its params to the
// parent from one effect on params: on mount, after the last-logged pre-fill and
// after each edit. Network mocked.
import { ParameterForm } from '@/components/gym/ParameterForm';
import type { ParameterSchema } from '@/lib/api';
import { act, findAll, renderScreen } from './helpers';

const mockLastLogged = jest.fn();
jest.mock('@/lib/api', () => ({
  api: {
    gym: {
      lastLogged: (...args: unknown[]) => mockLastLogged(...args),
      previewCalories: () => new Promise(() => {}),
    },
  },
}));

const schema: ParameterSchema = {
  fields: [
    { key: 'minutes', label: 'Minutes', type: 'number', required: true, default: 30 },
    { key: 'incline', label: 'Incline', type: 'number', required: false },
  ],
  calorie_formula: 'met',
};

async function flush() {
  for (let i = 0; i < 3; i++) {
    await act(async () => {
      await Promise.resolve();
    });
  }
}

test('sends the defaults on mount, then the last-logged pre-fill, then each edit', async () => {
  mockLastLogged.mockResolvedValue({ parameters: { incline: 4 } });
  const onParamsChange = jest.fn();
  const tree = renderScreen(<ParameterForm exerciseId="ex1" schema={schema} onParamsChange={onParamsChange} />);
  expect(onParamsChange).toHaveBeenNthCalledWith(1, { minutes: 30 });

  await flush();
  expect(onParamsChange).toHaveBeenLastCalledWith({ minutes: 30, incline: 4 });

  const minutes = findAll(tree, (p) => p.value === '30' && typeof p.onChangeText === 'function')[0];
  expect(minutes).toBeDefined();
  await act(async () => {
    (minutes.props.onChangeText as (v: string) => void)('45');
  });
  expect(onParamsChange).toHaveBeenLastCalledWith({ minutes: 45, incline: 4 });
});

test('reads a comma decimal as a point and still drops malformed input', async () => {
  mockLastLogged.mockResolvedValue({ parameters: { incline: 4 } });
  const onParamsChange = jest.fn();
  const tree = renderScreen(<ParameterForm exerciseId="ex1" schema={schema} onParamsChange={onParamsChange} />);
  await flush();

  const type = async (from: string, to: string) => {
    const field = findAll(tree, (p) => p.value === from && typeof p.onChangeText === 'function')[0];
    await act(async () => {
      (field.props.onChangeText as (v: string) => void)(to);
    });
  };

  await type('4', '2,5');
  expect(onParamsChange).toHaveBeenLastCalledWith({ minutes: 30, incline: 2.5 });
  await type('2,5', '10,25');
  expect(onParamsChange).toHaveBeenLastCalledWith({ minutes: 30, incline: 10.25 });
  await type('10,25', '1,2,3');
  expect(onParamsChange).toHaveBeenLastCalledWith({ minutes: 30 });
});

// The backend refuses a number outside the field's min and max with a 400, and a
// refused exercise loses the whole queued session, so the form drops such a value
// the same way it drops malformed text. Only plain decimals count as numbers: a
// minus, a blank, an exponent or a hex form is dropped too.
test.each(['-5', '30', ' ', '1e1', '0x10', 'Infinity'])('drops %p for a field bounded 1 to 25', async (typed) => {
  mockLastLogged.mockResolvedValue({});
  const bounded: ParameterSchema = {
    fields: [{ key: 'speed', label: 'Speed', type: 'number', required: false, default: 8, min: 1, max: 25 }],
    calorie_formula: 'met',
  };
  const onParamsChange = jest.fn();
  const tree = renderScreen(<ParameterForm exerciseId="ex1" schema={bounded} onParamsChange={onParamsChange} />);
  await flush();
  const field = findAll(tree, (p) => p.value === '8' && typeof p.onChangeText === 'function')[0];
  await act(async () => {
    (field.props.onChangeText as (v: string) => void)(typed);
  });
  expect(onParamsChange).toHaveBeenLastCalledWith({});
});

test.each<[string, number]>([
  ['1', 1],
  ['25', 25],
  [' 12.5 ', 12.5],
  ['12.', 12],
  ['.5', 0.5],
])('keeps %p in range as %p', async (typed, expected) => {
  mockLastLogged.mockResolvedValue({});
  const bounded: ParameterSchema = {
    fields: [{ key: 'speed', label: 'Speed', type: 'number', required: false, default: 8, min: 0.5, max: 25 }],
    calorie_formula: 'met',
  };
  const onParamsChange = jest.fn();
  const tree = renderScreen(<ParameterForm exerciseId="ex1" schema={bounded} onParamsChange={onParamsChange} />);
  await flush();
  const field = findAll(tree, (p) => p.value === '8' && typeof p.onChangeText === 'function')[0];
  await act(async () => {
    (field.props.onChangeText as (v: string) => void)(typed);
  });
  expect(onParamsChange).toHaveBeenLastCalledWith({ speed: expected });
});
