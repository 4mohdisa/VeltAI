// The body weight rules shared by onboarding Measurements and Log weight on the
// Goals screen (src/lib/onboarding/bodyWeight.ts).
import { bodyWeightEntry, isBodyWeightKg, parseDecimal, weightTextToKg } from '@/lib/onboarding/bodyWeight';

test('a typed weight reads as a number, with a point or a comma', () => {
  expect(parseDecimal('70')).toBe(70);
  expect(parseDecimal(' 70.5 ')).toBe(70.5);
  expect(parseDecimal('70,5')).toBe(70.5);
});

test.each(['', '70abc', '70 kg', '3e1', '-70', '0', '7.0.5', '.5', '1e400'])('%p is not a weight', (text) => {
  expect(parseDecimal(text)).toBeNull();
  expect(bodyWeightEntry(text, 'kg')).toBeNull();
});

test('pounds convert to kg to one decimal', () => {
  expect(weightTextToKg('154', 'lb')).toBe(69.9);
  expect(weightTextToKg('70.26', 'kg')).toBe(70.3);
});

test('the band is 30 to 300 kg, ends included', () => {
  expect(isBodyWeightKg(30)).toBe(true);
  expect(isBodyWeightKg(300)).toBe(true);
  expect(isBodyWeightKg(29.9)).toBe(false);
  expect(isBodyWeightKg(300.1)).toBe(false);
  expect(isBodyWeightKg(null)).toBe(false);
});

test('an entry keeps the unit it was typed in, to one decimal', () => {
  expect(bodyWeightEntry('82.44', 'kg')).toBe(82.4);
  expect(bodyWeightEntry('154,3', 'lb')).toBe(154.3);
});

test('an entry outside the band is refused in either unit', () => {
  expect(bodyWeightEntry('29', 'kg')).toBeNull();
  expect(bodyWeightEntry('301', 'kg')).toBeNull();
  expect(bodyWeightEntry('66', 'lb')).toBeNull(); // 29.9 kg
  expect(bodyWeightEntry('67', 'lb')).toBe(67);
  expect(bodyWeightEntry('661', 'lb')).toBe(661);
  expect(bodyWeightEntry('662', 'lb')).toBeNull();
});
