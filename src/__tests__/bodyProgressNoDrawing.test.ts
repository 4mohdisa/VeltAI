/// <reference types="jest" />
/// <reference types="node" />
// PHASE4_ROWS.md row 39, item 4: the row is data only. bodyProgressInputs gives the numbers
// a body figure would be drawn from, and nothing in the app draws from them: only the data
// layer may use it, and its own file imports no React or drawing code.
import { readdirSync, readFileSync } from 'fs';
import { join, relative, sep } from 'path';

const SRC = join(__dirname, '..');
const PROGRESS = join('lib', 'body', 'progress.ts');
const DATA_LAYER = join('lib', 'data') + sep;

const sourceFiles = (readdirSync(SRC, { recursive: true }) as string[]).filter(
  (file) => /\.tsx?$/.test(file) && !/(^|[\\/])__tests__[\\/]|\.test\.tsx?$/.test(file),
);
const read = (file: string) => readFileSync(join(SRC, file), 'utf8');

test('only the data layer uses bodyProgressInputs', () => {
  const users = sourceFiles.filter((file) => file !== PROGRESS && /\bbodyProgressInputs\b/.test(read(file)));

  expect(sourceFiles).toContain(PROGRESS);
  expect(users.filter((file) => !file.startsWith(DATA_LAYER))).toEqual([]);
});

test('src/lib/body/progress.ts imports no React or drawing code', () => {
  const imports = [...read(PROGRESS).matchAll(/\bfrom\s+['"]([^'"]+)['"]|\brequire\(\s*['"]([^'"]+)['"]/g)].map((m) => m[1] ?? m[2]);
  const drawing = imports.filter(
    (name) =>
      /^(react|react-native|react-native-svg)(\/|$)/.test(name) ||
      name.startsWith('@/components/body') ||
      relative(SRC, join(SRC, 'lib', 'body', name)).startsWith(join('components', 'body')),
  );

  expect(imports.length).toBeGreaterThan(0);
  expect(drawing).toEqual([]);
});
