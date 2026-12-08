// scripts/feedback-summary.js (npm run feedback): the summary is built from fixture rows only,
// never a live database; the connection guard refuses any host but this machine.
import { databaseUrl, isoWeek, summarise } from '../../scripts/feedback-summary';
import { localHostProblem } from '../../scripts/require-local-test-db';

type Row = { feature: string; rating: 'up' | 'down'; message: string | null; created_at: string };

const row = (over: Partial<Row>): Row => ({ feature: 'goals', rating: 'up', message: null, created_at: '2026-11-23T09:00:00Z', ...over });

test('no rows says so', () => {
  expect(summarise([])).toBe('# Feedback summary\n\nNo feature ratings yet.\n');
});

test('one feature counts up and down in its week', () => {
  const out = summarise([row({}), row({ rating: 'down' }), row({ created_at: '2026-11-29T22:00:00Z' })]);
  expect(out).toContain('## goals');
  expect(out).toContain('| 2026-W48 | 2 | 1 |');
  expect(out).not.toContain('Latest notes:');
});

test('several weeks are listed newest first, each feature on its own', () => {
  const out = summarise([
    row({ created_at: '2026-11-16T09:00:00Z' }),
    row({ created_at: '2026-11-30T09:00:00Z', rating: 'down' }),
    row({ feature: 'barcode_scan', created_at: '2026-11-17T09:00:00Z' }),
  ]);
  expect(out.indexOf('## barcode_scan')).toBeLessThan(out.indexOf('## goals'));
  const goals = out.slice(out.indexOf('## goals'));
  expect(goals.indexOf('| 2026-W49 | 0 | 1 |')).toBeLessThan(goals.indexOf('| 2026-W47 | 1 | 0 |'));
});

test('a note is trimmed, only the latest 5 are kept, and blank notes are left out', () => {
  const notes = [1, 2, 3, 4, 5, 6].map((d) => row({ message: `note ${d}`, created_at: `2026-11-0${d}T09:00:00Z` }));
  const out = summarise([...notes, row({ message: '  slow to load   \n', created_at: '2026-11-07T09:00:00Z', rating: 'down' }), row({ message: '   ' })]);
  expect(out).toContain('- 2026-11-07 down: slow to load\n');
  expect(out).toContain('- 2026-11-03 up: note 3');
  expect(out).not.toContain('note 2');
  expect(out.match(/^- /gm)).toHaveLength(5);
});

test('ISO weeks follow the Thursday rule at a year boundary', () => {
  expect(isoWeek('2026-12-31T12:00:00Z')).toBe('2026-W53');
  expect(isoWeek('2027-01-01T12:00:00Z')).toBe('2026-W53');
  expect(isoWeek('2027-01-04T12:00:00Z')).toBe('2027-W01');
});

test('the test database URL wins, else DATABASE_URL from backend/.env, else none', () => {
  const backendEnv = 'LUME_ENV=dev\nDATABASE_URL="postgres://localhost:5432/lume"\n';
  expect(databaseUrl({ LUME_TEST_DATABASE_URL: 'postgres://127.0.0.1/lume_test_local' }, backendEnv)).toBe(
    'postgres://127.0.0.1/lume_test_local',
  );
  expect(databaseUrl({}, backendEnv)).toBe('postgres://localhost:5432/lume');
  expect(databaseUrl({}, '')).toBeNull();
});

test.each(['postgres://db.example.com:5432/lume', 'postgres://localhost.example.com/lume', 'not a url'])(
  'refuses a database not on this machine: %s',
  (url) => {
    expect(localHostProblem(url)).not.toBeNull();
  },
);

test('takes localhost and 127.0.0.1', () => {
  expect(localHostProblem('postgres://localhost:5432/lume')).toBeNull();
  expect(localHostProblem('postgres://127.0.0.1/lume')).toBeNull();
});
