#!/usr/bin/env node
/**
 * `node scripts/require-local-test-db.js <step>` exits 1 unless
 * LUME_TEST_DATABASE_URL is set, its host is localhost or 127.0.0.1, and its
 * database name starts with lume_test or lume_local (backend/internal/localdb),
 * so the backend's real-database tests in that step cannot skip silently or
 * reach another database. The URL itself is never printed.
 */
const LOCAL_HOSTS = ['localhost', '127.0.0.1'];
const DB_PREFIXES = ['lume_test', 'lume_local'];

/** Why `url` is not a database on this machine, or null when it is. Never names the URL. */
function localHostProblem(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return 'it is not a URL.';
  }
  return LOCAL_HOSTS.includes(parsed.hostname) ? null : 'its host must be localhost or 127.0.0.1.';
}

/** Why `url` may not be used as the test database, or null when it may. */
function testDbProblem(url) {
  if (!url) return 'needs LUME_TEST_DATABASE_URL: set it to the local lume_test_local database on localhost or 127.0.0.1.';
  const hostProblem = localHostProblem(url);
  if (hostProblem) return `refuses LUME_TEST_DATABASE_URL: ${hostProblem}`;
  const name = decodeURIComponent(new URL(url).pathname.slice(1));
  if (!DB_PREFIXES.some((p) => name.startsWith(p))) {
    return 'refuses LUME_TEST_DATABASE_URL: its database name must start with lume_test or lume_local.';
  }
  return null;
}

module.exports = { localHostProblem, testDbProblem };

if (require.main === module) {
  const problem = testDbProblem(process.env.LUME_TEST_DATABASE_URL);
  if (problem) {
    console.error(`${process.argv[2] ?? 'this step'} ${problem}`);
    process.exit(1);
  }
}
