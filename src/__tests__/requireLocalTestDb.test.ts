// scripts/require-local-test-db.js: the guard that runs first in verify:go, verify:migrations
// and db:reset. It names the problem with LUME_TEST_DATABASE_URL, or returns null for a
// local lume_test or lume_local database.
import { testDbProblem } from '../../scripts/require-local-test-db';

test.each([
  ['unset', undefined, /needs LUME_TEST_DATABASE_URL/],
  ['empty', '', /needs LUME_TEST_DATABASE_URL/],
  ['not a URL', 'lume_test_local', /not a URL/],
  ['a remote host', 'postgres://db.example.com:5432/lume_test_local', /host must be localhost or 127\.0\.0\.1/],
  ['a host hidden by a lookalike name', 'postgres://localhost.example.com/lume_test_local', /host must be/],
  ['the wrong database name', 'postgres://localhost:5432/postgres', /must start with lume_test or lume_local/],
  ['no database name', 'postgres://127.0.0.1:5432/', /must start with lume_test or lume_local/],
])('refuses %s', (_label, url, message) => {
  expect(testDbProblem(url)).toMatch(message);
});

test.each([
  'postgres://localhost:5432/lume_test_local?sslmode=disable',
  'postgresql://127.0.0.1/lume_local_dev',
])('takes the local test database %s', (url) => {
  expect(testDbProblem(url)).toBeNull();
});

test('never puts the URL in its message', () => {
  expect(testDbProblem('postgres://user:hunter2@db.example.com/lume_test')).not.toMatch(/hunter2|example/);
});
