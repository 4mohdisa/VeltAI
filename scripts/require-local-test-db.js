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

/** Why `url` may not be used as the test database, or null when it may. */
function testDbProblem(url) {
  if (!url) return 'needs LUME_TEST_DATABASE_URL: set it to the local lume_test_local database on localhost or 127.0.0.1.';
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return 'refuses LUME_TEST_DATABASE_URL: it is not a URL.';
  }
  if (!LOCAL_HOSTS.includes(parsed.hostname)) return 'refuses LUME_TEST_DATABASE_URL: its host must be localhost or 127.0.0.1.';
  const name = decodeURIComponent(parsed.pathname.slice(1));
  if (!DB_PREFIXES.some((p) => name.startsWith(p))) {
    return 'refuses LUME_TEST_DATABASE_URL: its database name must start with lume_test or lume_local.';
  }
  return null;
}

module.exports = { testDbProblem };

if (require.main === module) {
  const problem = testDbProblem(process.env.LUME_TEST_DATABASE_URL);
  if (problem) {
    console.error(`${process.argv[2] ?? 'this step'} ${problem}`);
    process.exit(1);
  }
}
