/// <reference types="jest" />
/// <reference types="node" />
// PHASE4_ROWS.md row 36: the onboarding clay graphics ship in the app bundle, so
// everything shipped from assets/onboarding must stay under 1.5 MB. _raw holds the
// untrimmed originals for scripts/trimOnboardingPng.js; it is git ignored and never shipped.
// Each manifest image ships at @2x and @3x, sized 2 to 3, trimmed to a 2 px transparent margin.
import { existsSync, readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';
import { inflateSync } from 'zlib';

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

type Manifest = { files: { name: string }[] };
type Png = { width: number; height: number; alpha: (x: number, y: number) => number };

const PNG_PATH = (name: string, scale: 2 | 3) => join(DIR, `${name}@${scale}x.png`);
const NAMES = (JSON.parse(readFileSync(join(DIR, 'MANIFEST.json'), 'utf8')) as Manifest).files.map((f) => f.name);
const RGBA = 6;
const BPP = 4;
const MAX_MARGIN = 2;

/** The IHDR width and height, which always sit at bytes 16 to 24 of a PNG. */
const sizeOf = (buf: Buffer) => ({ width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) });

/** PNG filter prediction from the left (a), above (b) and upper left (c) bytes. */
const predict = (filter: number, a: number, b: number, c: number): number => {
  if (filter === 0) return 0;
  if (filter === 1) return a;
  if (filter === 2) return b;
  if (filter === 3) return (a + b) >> 1;
  const p = a + b - c;
  const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
};

/** Decodes an 8 bit, non-interlaced RGBA PNG with Node zlib only. */
const decode = (file: string): Png => {
  const buf = readFileSync(file);
  const { width, height } = sizeOf(buf);
  const colourType = buf[25];
  if (colourType !== RGBA) throw new Error(`${file}: colour type ${colourType}, expected ${RGBA} (RGBA)`);
  const idat: Buffer[] = [];
  for (let o = 8; o < buf.length; ) {
    const len = buf.readUInt32BE(o);
    if (buf.toString('latin1', o + 4, o + 8) === 'IDAT') idat.push(buf.subarray(o + 8, o + 8 + len));
    o += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * BPP;
  const pixels = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    if (filter > 4) throw new Error(`${file}: unknown filter type ${filter} on row ${y}`);
    for (let x = 0; x < stride; x++) {
      const i = y * stride + x;
      const a = x >= BPP ? pixels[i - BPP] : 0;
      const b = y > 0 ? pixels[i - stride] : 0;
      const c = x >= BPP && y > 0 ? pixels[i - stride - BPP] : 0;
      pixels[i] = (raw[y * (stride + 1) + 1 + x] + predict(filter, a, b, c)) & 0xff;
    }
  }
  return { width, height, alpha: (x, y) => pixels[(y * width + x) * BPP + BPP - 1] };
};

/** How many lines, walking in from one edge, have every pixel fully transparent. */
const clearLines = (lines: number, length: number, alphaAt: (line: number, i: number) => number): number => {
  let n = 0;
  while (n < lines && Array.from({ length }, (_, i) => alphaAt(n, i)).every((a) => a === 0)) n++;
  return n;
};

const margins = ({ width, height, alpha }: Png) => ({
  top: clearLines(height, width, (l, i) => alpha(i, l)),
  bottom: clearLines(height, width, (l, i) => alpha(i, height - 1 - l)),
  left: clearLines(width, height, (l, i) => alpha(l, i)),
  right: clearLines(width, height, (l, i) => alpha(width - 1 - l, i)),
});

test.each(NAMES)('%s ships @2x and @3x, with @3x 1.5 times the @2x size', (name) => {
  const [two, three] = [PNG_PATH(name, 2), PNG_PATH(name, 3)];
  expect(existsSync(two)).toBe(true);
  expect(existsSync(three)).toBe(true);
  const [small, large] = [sizeOf(readFileSync(two)), sizeOf(readFileSync(three))];
  expect(large).toEqual({ width: small.width * 1.5, height: small.height * 1.5 });
});

// The display size is about 56 pt, so the longer side of each @2x copy is 112 px.
const DISPLAY_PX_AT_2X = 112;

test.each(NAMES)('%s@2x is sized for a 56 pt display', (name) => {
  const { width, height } = sizeOf(readFileSync(PNG_PATH(name, 2)));
  expect(Math.max(width, height)).toBe(DISPLAY_PX_AT_2X);
});

test.each(NAMES.flatMap((name) => [PNG_PATH(name, 2), PNG_PATH(name, 3)]))(
  '%s is trimmed to a transparent margin of 2 px or less',
  (file) => {
    const edges = margins(decode(file));
    for (const count of Object.values(edges)) expect(count).toBeLessThanOrEqual(MAX_MARGIN);
  },
);

// Round 679: each exported image stays small on its own, not only in total.
const MAX_FILE_BYTES = 60_000;

test.each(NAMES.flatMap((name) => [PNG_PATH(name, 2), PNG_PATH(name, 3)]))('%s is under 60 KB', (file) => {
  expect(statSync(file).size).toBeLessThan(MAX_FILE_BYTES);
});
