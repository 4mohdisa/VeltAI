#!/usr/bin/env node
/**
 * `npm run feedback`: thumbs up and down per feature per ISO week from the feature_rating
 * rows in the LOCAL database, with each feature's latest 5 notes. Printed and written to
 * FEEDBACK_SUMMARY.md (git ignored). The connection comes from LUME_TEST_DATABASE_URL, else
 * DATABASE_URL in backend/.env, and is refused unless its host is localhost or 127.0.0.1.
 * The URL is never printed or put on a command line.
 */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const { localHostProblem } = require('./require-local-test-db');

const NOTES_PER_FEATURE = 5;

/** LUME_TEST_DATABASE_URL, else DATABASE_URL from the backend's .env text, else null. */
function databaseUrl(env, backendEnvText) {
  if (env.LUME_TEST_DATABASE_URL) return env.LUME_TEST_DATABASE_URL;
  const line = backendEnvText.split('\n').find((l) => l.startsWith('DATABASE_URL='));
  return line ? line.slice('DATABASE_URL='.length).trim().replace(/^(['"])(.*)\1$/, '$2') : null;
}

/** The ISO 8601 week of a UTC instant, as 2026-W48. */
function isoWeek(iso) {
  const d = new Date(iso);
  const day = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  // The Thursday of this week decides its year.
  day.setUTCDate(day.getUTCDate() + 3 - ((day.getUTCDay() + 6) % 7));
  const yearStart = Date.UTC(day.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((day.getTime() - yearStart) / 86400000 + 1) / 7);
  return `${day.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

/** Markdown summary of feature_rating rows ({ feature, rating, message, created_at }). */
function summarise(rows) {
  const byFeature = new Map();
  for (const row of rows) {
    const feature = byFeature.get(row.feature) ?? { weeks: new Map(), notes: [] };
    const week = isoWeek(row.created_at);
    const counts = feature.weeks.get(week) ?? { up: 0, down: 0 };
    counts[row.rating === 'up' ? 'up' : 'down'] += 1;
    feature.weeks.set(week, counts);
    const note = (row.message ?? '').trim().replace(/\s+/g, ' ');
    if (note) feature.notes.push({ at: row.created_at, rating: row.rating, note });
    byFeature.set(row.feature, feature);
  }
  const lines = ['# Feedback summary', ''];
  if (byFeature.size === 0) return [...lines, 'No feature ratings yet.', ''].join('\n');
  for (const [name, { weeks, notes }] of [...byFeature].sort(([a], [b]) => a.localeCompare(b))) {
    lines.push(`## ${name}`, '', '| Week | Up | Down |', '| --- | --- | --- |');
    for (const [week, { up, down }] of [...weeks].sort(([a], [b]) => b.localeCompare(a))) {
      lines.push(`| ${week} | ${up} | ${down} |`);
    }
    const latest = notes.sort((a, b) => b.at.localeCompare(a.at)).slice(0, NOTES_PER_FEATURE);
    if (latest.length) lines.push('', 'Latest notes:', ...latest.map((n) => `- ${n.at.slice(0, 10)} ${n.rating}: ${n.note}`));
    lines.push('');
  }
  return lines.join('\n');
}

/** Every feature_rating row, oldest first, read through psql with the connection in PG* variables. */
function readRows(url) {
  const u = new URL(url);
  const out = execFileSync(
    'psql',
    [
      '--no-psqlrc',
      '-At',
      '-c',
      `SELECT coalesce(json_agg(json_build_object('feature', feature, 'rating', rating, 'message', message,
         'created_at', to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')) ORDER BY created_at), '[]')
       FROM feedback WHERE kind = 'feature_rating'`,
    ],
    {
      encoding: 'utf8',
      env: {
        ...process.env,
        PGHOST: u.hostname,
        PGPORT: u.port || '5432',
        PGDATABASE: decodeURIComponent(u.pathname.slice(1)),
        PGUSER: decodeURIComponent(u.username) || process.env.USER,
        PGPASSWORD: decodeURIComponent(u.password),
        PGSSLMODE: u.searchParams.get('sslmode') ?? 'prefer',
      },
    },
  );
  return JSON.parse(out);
}

module.exports = { databaseUrl, isoWeek, summarise };

if (require.main === module) {
  const root = path.join(require.main.filename, '..', '..');
  const backendEnv = path.join(root, 'backend', '.env');
  const url = databaseUrl(process.env, fs.existsSync(backendEnv) ? fs.readFileSync(backendEnv, 'utf8') : '');
  const problem = url ? localHostProblem(url) : 'needs LUME_TEST_DATABASE_URL or DATABASE_URL in backend/.env.';
  if (problem) {
    process.stderr.write(`feedback: refuses the database: ${problem}\n`);
    process.exit(1);
  }
  const summary = summarise(readRows(url));
  fs.writeFileSync(path.join(root, 'FEEDBACK_SUMMARY.md'), summary);
  process.stdout.write(summary);
}
