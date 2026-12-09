/// <reference types="jest" />
/// <reference types="node" />
// PHASE4_ROWS.md row 36: the onboarding clay graphics ship in the app bundle, so
// everything shipped from assets/onboarding must stay under 1.5 MB. _raw holds the
// untrimmed originals for scripts/trimOnboardingPng.js; it is git ignored and never shipped.
import { readdirSync, statSync } from 'fs';
import { join } from 'path';

const MAX_BYTES = 1_500_000;
const DIR = join(__dirname, '..', '..', 'assets', 'onboarding');
const NOT_SHIPPED = '_raw';

const bytesIn = (dir: string): number =>
  readdirSync(dir).reduce((sum, name) => {
    if (name === NOT_SHIPPED) return sum;
    const path = join(dir, name);
    const stat = statSync(path);
    return sum + (stat.isDirectory() ? bytesIn(path) : stat.size);
  }, 0);

test('assets/onboarding stays under 1.5 MB', () => {
  const total = bytesIn(DIR);
  expect(total).toBeGreaterThan(0);
  expect(total).toBeLessThanOrEqual(MAX_BYTES);
});
