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

test('assets/brand holds at least the Strava file', () => {
  expect(FILES).toContain('assets/brand/strava/api_logo_cptblWith_strava_stack_orange.svg');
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
