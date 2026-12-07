/// <reference types="jest" />
/// <reference types="node" />
// PHASE4_ROWS.md row 36: the onboarding clay graphics ship in the app bundle, so
// everything in assets/onboarding must stay under 1.5 MB.
import { readdirSync, statSync } from 'fs';
import { join } from 'path';

const MAX_BYTES = 1_500_000;
const DIR = join(__dirname, '..', '..', 'assets', 'onboarding');

const bytesIn = (dir: string): number =>
  readdirSync(dir).reduce((sum, name) => {
    const path = join(dir, name);
    const stat = statSync(path);
    return sum + (stat.isDirectory() ? bytesIn(path) : stat.size);
  }, 0);

test('assets/onboarding stays under 1.5 MB', () => {
  const total = bytesIn(DIR);
  expect(total).toBeGreaterThan(0);
  expect(total).toBeLessThanOrEqual(MAX_BYTES);
});
