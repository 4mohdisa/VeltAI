/// <reference types="jest" />
/// <reference types="node" />
// PHASE4_ROWS.md row 41: every file under assets/brand is an official brand file, recorded in
// BRAND_ASSETS.md with its SHA-256, so an edited or unrecorded mark fails here.
import { createHash } from 'crypto';
import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';

const ROOT = join(__dirname, '..', '..');
const RECORD = readFileSync(join(ROOT, 'BRAND_ASSETS.md'), 'utf8');

const filesIn = (dir: string): string[] =>
  readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? filesIn(`${dir}/${entry.name}`) : [`${dir}/${entry.name}`],
  );

const FILES = filesIn('assets/brand');

const SRC = join(ROOT, 'src');
const requiredBySource = (readdirSync(SRC, { recursive: true }) as string[])
  .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
  .flatMap((file) => [...readFileSync(join(SRC, file), 'utf8').matchAll(/require\('(?:\.\.\/)+(assets\/brand\/[^']+)'\)/g)].map((m) => m[1]));

test('the app requires every file under assets/brand, and no brand file that is not there', () => {
  expect(FILES).toHaveLength(3);
  expect([...new Set(requiredBySource)].sort()).toEqual([...FILES].sort());
});

test.each(FILES)('%s is recorded in BRAND_ASSETS.md and unchanged', (file) => {
  expect(RECORD).toContain(`\`${file}\``);
  expect(RECORD).toContain(createHash('sha256').update(readFileSync(join(ROOT, file))).digest('hex'));
});

test.each(['WHOOP', 'Apple Health'])('%s is recorded as parked with no file', (brand) => {
  expect(RECORD).toMatch(new RegExp(`\\| ${brand} \\| Parked[^|]*\\| none \\|`));
});

test('only Strava has files until the owner checks for the others are done', () => {
  expect(FILES.filter((f) => !f.startsWith('assets/brand/strava/'))).toEqual([]);
});

test.each([
  ['WHOOP', 'https://developer.whoop.com/docs/developing/design-guidelines/'],
  ['Apple Health', 'https://developer.apple.com/health-fitness/works-with-apple-health/'],
])('the %s download is parked as an open owner check with its URL', (_brand, url) => {
  const open = readFileSync(join(ROOT, 'OWNER_CHECKS_phase4.md'), 'utf8').split('\n').filter((line) => line.startsWith('- [ ]'));
  expect(open.some((line) => line.includes(url))).toBe(true);
});
