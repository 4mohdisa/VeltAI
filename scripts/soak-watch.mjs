#!/usr/bin/env node
/**
 * Memory watcher for the row 27 soak.
 *
 *   node scripts/soak-watch.mjs --pid <PID> [--minutes N] [--out <file>]
 *   node scripts/soak-watch.mjs --self-test
 *
 * Samples the process's RSS into a JSON lines file outside the repo. Exits 1 if
 * memory grows past the limit after settling, or the process ends early.
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const MEMORY_GROWTH_LIMIT_MB = 100;
const SETTLE_MINUTES = 10;
const SAMPLE_SECONDS = 30;
const RUN_MINUTES = 120;

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url));

/**
 * @typedef {{ minute: number, rssMb: number }} Sample
 * @typedef {{ pass: boolean, baselineMb: number | null, maxGrowthMb: number, failedAtMinute: number | null }} Result
 */

/**
 * Compares every sample after settling with the first settled one. With no
 * settled sample nothing was measured, so the result is a fail.
 * @param {Sample[]} samples in time order
 * @param {{ settleMinutes?: number, limitMb?: number }} [options]
 * @returns {Result}
 */
export function evaluateSamples(samples, options = {}) {
  const { settleMinutes = SETTLE_MINUTES, limitMb = MEMORY_GROWTH_LIMIT_MB } = options;
  const settled = samples.filter((s) => s.minute >= settleMinutes);
  if (settled.length === 0) return { pass: false, baselineMb: null, maxGrowthMb: 0, failedAtMinute: null };
  const baselineMb = settled[0].rssMb;
  const failed = settled.find((s) => s.rssMb > baselineMb + limitMb);
  return {
    pass: !failed,
    baselineMb,
    maxGrowthMb: Math.max(...settled.map((s) => s.rssMb - baselineMb)),
    failedAtMinute: failed?.minute ?? null,
  };
}

/** @param {string} line */
const print = (line) => process.stdout.write(`${line}\n`);

/**
 * @param {string} pid
 * @returns {number | null} RSS in MB, or null once the process is gone
 */
function readRssMb(pid) {
  try {
    const kb = Number(execFileSync('ps', ['-o', 'rss=', '-p', pid], { encoding: 'utf8' }));
    return kb > 0 ? kb / 1024 : null;
  } catch (error) {
    if (error.status === 1) return null;
    throw error;
  }
}

/**
 * @param {string} pid
 * @param {number} minutes
 * @param {string} out
 * @returns {Promise<boolean>} whether the soak passed
 */
async function watch(pid, minutes, out) {
  const startedAt = Date.now();
  /** @type {Sample[]} */
  const samples = [];
  let endedAtMinute = null;
  print(`Watching PID ${pid} for ${minutes} minutes, samples in ${out}`);
  for (;;) {
    const minute = (Date.now() - startedAt) / 60_000;
    const rssMb = readRssMb(pid);
    if (rssMb === null) {
      endedAtMinute = minute;
      break;
    }
    const sample = { minute, rssMb };
    samples.push(sample);
    appendFileSync(out, `${JSON.stringify(sample)}\n`);
    if (minute >= minutes) break;
    await sleep(Math.min(SAMPLE_SECONDS * 1000, (minutes - minute) * 60_000));
  }
  const result = evaluateSamples(samples);
  print(JSON.stringify(result));
  if (endedAtMinute !== null) print(`PID ${pid} disappeared at minute ${endedAtMinute.toFixed(1)} of ${minutes}: crash or exit.`);
  if (result.baselineMb === null) print(`No sample at or after minute ${SETTLE_MINUTES}, so growth was not measured.`);
  const pass = result.pass && endedAtMinute === null;
  print(pass ? 'PASS' : 'FAIL');
  return pass;
}

/** @returns {boolean} whether every case passed */
function selfTest() {
  /** @param {(minute: number) => number} rss */
  const series = (rss) => Array.from({ length: RUN_MINUTES + 1 }, (_, minute) => ({ minute, rssMb: rss(minute) }));
  const cases = [
    { name: 'flat', samples: series(() => 300), pass: true, failedAtMinute: null },
    // 5 MB a minute from minute 10 is first over 100 MB at minute 31 and stops at 150 MB.
    { name: 'grows 150 MB after minute 10', samples: series((m) => 300 + Math.min(150, Math.max(0, m - 10) * 5)), pass: false, failedAtMinute: 31 },
    { name: 'grows only during minutes 0 to 10', samples: series((m) => 200 + Math.min(m, 10) * 20), pass: true, failedAtMinute: null },
    { name: 'starts higher, then flat', samples: series((m) => (m < 5 ? 700 : 450)), pass: true, failedAtMinute: null },
  ];
  const outcomes = cases.map(({ name, samples, pass, failedAtMinute }) => {
    const result = evaluateSamples(samples);
    const ok = result.pass === pass && result.failedAtMinute === failedAtMinute;
    print(`${ok ? 'PASS' : 'FAIL'} ${name} ${JSON.stringify(result)}`);
    return ok;
  });
  return outcomes.every(Boolean);
}

async function main() {
  const { values } = parseArgs({
    options: { pid: { type: 'string' }, minutes: { type: 'string' }, out: { type: 'string' }, 'self-test': { type: 'boolean' } },
  });
  if (values['self-test']) return selfTest();
  const minutes = Number(values.minutes ?? RUN_MINUTES);
  const out = resolve(values.out ?? join(tmpdir(), `lume-soak-${Date.now()}.jsonl`));
  if (!/^[1-9]\d*$/.test(values.pid ?? '')) throw new Error('--pid needs a process id.');
  if (!(minutes > 0 && Number.isFinite(minutes))) throw new Error('--minutes needs a number above 0.');
  if (out.startsWith(REPO_ROOT)) throw new Error('--out must be outside the repo.');
  return watch(values.pid, minutes, out);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = (await main()) ? 0 : 1;
  } catch (error) {
    process.stderr.write(`soak-watch: ${error.message}\n`);
    process.exitCode = 1;
  }
}
