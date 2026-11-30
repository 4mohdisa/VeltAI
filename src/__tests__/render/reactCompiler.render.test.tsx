// Render tests run app code through the React Compiler exactly when app.json turns it on
// (scripts/jest-transform.js), so a value it keeps from the first render shows up here too.
import { useEnergyWeek } from '@/lib/data/energy';
import app from '../../../app.json';

test('app hooks are compiled as the app compiles them', () => {
  expect(String(useEnergyWeek).includes('compilerRuntime')).toBe(app.expo.experiments.reactCompiler);
});
