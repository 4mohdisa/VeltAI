// Trims the transparent edges of the onboarding clay PNGs (PHASE4_ROWS.md row 36),
// keeping a 2 px margin. Built in modules only. The untouched originals are kept in
// assets/onboarding/_raw/ (git ignored). Run: node scripts/trimOnboardingPng.js
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const DIR = path.join(__dirname, '..', 'assets', 'onboarding');
const RAW = path.join(DIR, '_raw');
const MARGIN = 2;
const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
// Bytes per pixel for the two supported colour types: 6 is RGBA, 4 is greyscale with alpha.
const CHANNELS = { 6: 4, 4: 2 };
const FILTERS = [0, 1, 2, 3, 4];

// The value a PNG filter predicts from the left (a), above (b) and upper left (c) bytes.
function predict(filter, a, b, c) {
  if (filter === 0) return 0;
  if (filter === 1) return a;
  if (filter === 2) return b;
  if (filter === 3) return (a + b) >> 1;
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

function decode(file, buf) {
  if (!buf.subarray(0, 8).equals(SIGNATURE)) throw new Error(`${file}: not a PNG`);
  let header;
  const idat = [];
  for (let o = 8; o < buf.length; ) {
    const len = buf.readUInt32BE(o);
    const type = buf.toString('latin1', o + 4, o + 8);
    const data = buf.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') header = data;
    if (type === 'IDAT') idat.push(data);
    o += 12 + len;
  }
  const width = header.readUInt32BE(0);
  const height = header.readUInt32BE(4);
  const [depth, colourType, , , interlace] = header.subarray(8, 13);
  const bpp = CHANNELS[colourType];
  if (!bpp || depth !== 8 || interlace !== 0) {
    throw new Error(`${file}: only 8 bit, non-interlaced RGBA (6) or greyscale alpha (4) is supported, got colour type ${colourType}, depth ${depth}, interlace ${interlace}`);
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const pixels = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    if (!FILTERS.includes(filter)) throw new Error(`${file}: unknown filter type ${filter} on row ${y}`);
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const out = pixels.subarray(y * stride, (y + 1) * stride);
    const prev = y > 0 ? pixels.subarray((y - 1) * stride, y * stride) : Buffer.alloc(stride);
    for (let x = 0; x < stride; x++) {
      const add = predict(filter, x >= bpp ? out[x - bpp] : 0, prev[x], x >= bpp ? prev[x - bpp] : 0);
      out[x] = (line[x] + add) & 0xff;
    }
  }
  return { width, height, colourType, bpp, pixels };
}

function chunk(type, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, 'latin1');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(Buffer.concat([head.subarray(4), data])) >>> 0, 0);
  return Buffer.concat([head, data, crc]);
}

// One row filtered with the given type, its filter byte first.
function filterRow(filter, pixels, y, stride, bpp) {
  const row = Buffer.alloc(stride + 1);
  row[0] = filter;
  for (let x = 0; x < stride; x++) {
    const i = y * stride + x;
    const a = x >= bpp ? pixels[i - bpp] : 0;
    const b = y > 0 ? pixels[i - stride] : 0;
    const c = x >= bpp && y > 0 ? pixels[i - stride - bpp] : 0;
    row[x + 1] = (pixels[i] - predict(filter, a, b, c)) & 0xff;
  }
  return row;
}

// The smallest deflate stream of: each filter type on every row, and the per row
// pick with the lowest sum of absolute byte values (the usual PNG heuristic).
function smallestIdat(pixels, height, stride, bpp) {
  const rows = FILTERS.map((f) => Array.from({ length: height }, (_, y) => filterRow(f, pixels, y, stride, bpp)));
  const weight = (row) => row.subarray(1).reduce((sum, v) => sum + (v < 128 ? v : 256 - v), 0);
  const mixed = Array.from({ length: height }, (_, y) =>
    rows.map((r) => r[y]).reduce((best, row) => (weight(row) < weight(best) ? row : best)),
  );
  return [...rows, mixed]
    .map((r) => zlib.deflateSync(Buffer.concat(r), { level: 9 }))
    .reduce((best, idat) => (idat.length < best.length ? idat : best));
}

function encode({ width, height, colourType, bpp, pixels }) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, colourType, 0, 0, 0], 8);
  const idat = smallestIdat(pixels, height, width * bpp, bpp);
  return Buffer.concat([SIGNATURE, chunk('IHDR', header), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

// The smallest box holding every pixel with alpha above 0, or null when all are clear.
function alphaBox({ width, height, bpp, pixels }) {
  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (pixels[(y * width + x) * bpp + bpp - 1] === 0) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  return right < 0 ? null : { left, top, right, bottom };
}

function crop(img, box) {
  const left = Math.max(0, box.left - MARGIN);
  const top = Math.max(0, box.top - MARGIN);
  const width = Math.min(img.width - 1, box.right + MARGIN) - left + 1;
  const height = Math.min(img.height - 1, box.bottom + MARGIN) - top + 1;
  const stride = width * img.bpp;
  const pixels = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const from = ((top + y) * img.width + left) * img.bpp;
    img.pixels.copy(pixels, y * stride, from, from + stride);
  }
  return { ...img, width, height, pixels, left, top };
}

fs.mkdirSync(RAW, { recursive: true });
for (const file of fs.readdirSync(DIR).filter((f) => f.endsWith('.png')).sort()) {
  const target = path.join(DIR, file);
  const original = fs.readFileSync(target);
  const img = decode(file, original);
  const box = alphaBox(img);
  if (!box) throw new Error(`${file}: every pixel is transparent`);
  const out = crop(img, box);
  if (out.width === img.width && out.height === img.height) {
    process.stdout.write(`${file}: already cropped, skipped (${original.length} bytes)\n`);
    continue;
  }
  const raw = path.join(RAW, file);
  if (!fs.existsSync(raw)) fs.copyFileSync(target, raw);
  const encoded = encode(out);
  fs.writeFileSync(target, encoded);
  // Read the written file back: it must decode to the trimmed pixels, and its content
  // must still reach the margin on every side (nothing clipped). If not, put the original back.
  const check = decode(file, fs.readFileSync(target));
  const inner = alphaBox(check);
  const expected = { left: box.left - out.left, top: box.top - out.top, right: box.right - out.left, bottom: box.bottom - out.top };
  if (!check.pixels.equals(out.pixels) || JSON.stringify(inner) !== JSON.stringify(expected)) {
    fs.copyFileSync(raw, target);
    throw new Error(`${file}: the trimmed image does not read back the same, original restored`);
  }
  process.stdout.write(`${file}: ${original.length} -> ${encoded.length} bytes, ${img.width}x${img.height} -> ${out.width}x${out.height}\n`);
}
