// Local load test: 50 concurrent signed-in users against the real middleware
// chain, stores and Postgres, on a loopback port. The AI and scan routes are
// not mounted, so no Gemini or Anthropic call can happen.
//
//	DATABASE_URL=<lume_test_local URL> go run ./tools/seed load
//	LUME_TEST_DATABASE_URL=<lume_test_local URL> go run ./cmd/loadtest
//
// Refuses to run unless LUME_TEST_DATABASE_URL names lume_test_local on
// localhost or 127.0.0.1. Prints the PERF_BASELINE.md tables, and exits 1 when
// a request fails. A missed budget is reported, not an error.
package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"os"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"lume/backend/internal/db"
	"lume/backend/internal/localdb"
)

const (
	testDatabase = "lume_test_local"
	// idempotencyPrefix marks the food logs this tool creates, so cleanUp
	// removes those rows and no others.
	idempotencyPrefix = "loadtest-"
)

func main() {
	users := flag.Int("users", 50, "concurrent users")
	rounds := flag.Int("rounds", 40, "times each user calls every route, after one unmeasured round")
	flag.Parse()
	if err := run(context.Background(), *users, *rounds); err != nil {
		fmt.Fprintln(os.Stderr, "loadtest:", err)
		os.Exit(1)
	}
}

// testDSN returns LUME_TEST_DATABASE_URL only if it names the local test database.
func testDSN() (string, error) {
	dsn, err := localdb.DSN(os.Getenv("LUME_TEST_DATABASE_URL"))
	if err != nil {
		return "", fmt.Errorf("LUME_TEST_DATABASE_URL: %w", err)
	}
	cfg, err := pgx.ParseConfig(dsn)
	if err != nil {
		return "", err
	}
	if cfg.Database != testDatabase {
		return "", fmt.Errorf("refusing database %q: the load test runs on %s only", cfg.Database, testDatabase)
	}
	return dsn, nil
}

func run(ctx context.Context, users, rounds int) error {
	if users < 1 || rounds < 1 {
		return errors.New("users and rounds must be 1 or more")
	}
	dsn, err := testDSN()
	if err != nil {
		return err
	}
	cfg, err := db.PoolConfig(dsn)
	if err != nil {
		return err
	}
	timer := &queryTimer{}
	cfg.ConnConfig.Tracer = timer
	pool, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		return err
	}
	defer pool.Close()

	ids, err := loadUserIDs(ctx, pool, users)
	if err != nil {
		return err
	}
	if err := cleanUp(ctx, pool, ids); err != nil {
		return err
	}
	// Fresh seed rows have no planner statistics until autovacuum gets to them.
	if _, err := pool.Exec(ctx, "ANALYZE"); err != nil {
		return err
	}

	srv, err := startServer(pool)
	if err != nil {
		return err
	}
	defer srv.close()
	if _, err := drive(srv, ids, 1); err != nil {
		return err
	}
	timer.reset()
	res, err := drive(srv, ids, rounds)
	if err != nil {
		return err
	}
	fmt.Printf("%d users, %d rounds, pool of %d connections\n\n", users, rounds, cfg.MaxConns)
	failed := res.print(os.Stdout)
	fmt.Println()
	if err := timer.explain(ctx, pool, os.Stdout); err != nil {
		return err
	}
	if err := cleanUp(ctx, pool, ids); err != nil {
		return err
	}
	if failed > 0 {
		return fmt.Errorf("%d requests failed", failed)
	}
	return nil
}

// loadUserIDs returns the first n load users written by tools/seed load.
func loadUserIDs(ctx context.Context, pool *pgxpool.Pool, n int) ([]string, error) {
	rows, err := pool.Query(ctx, `SELECT id FROM profiles
		WHERE starts_with(id, 'seed_load_') AND email LIKE '%@example.test' ORDER BY id LIMIT $1`, n)
	if err != nil {
		return nil, err
	}
	ids, err := pgx.CollectRows(rows, pgx.RowTo[string])
	if err != nil {
		return nil, err
	}
	if len(ids) < n {
		return nil, fmt.Errorf("found %d load users, need %d: run go run ./tools/seed load", len(ids), n)
	}
	return ids, nil
}

// cleanUp removes the rows earlier runs wrote for the load users.
func cleanUp(ctx context.Context, pool *pgxpool.Pool, ids []string) error {
	if _, err := pool.Exec(ctx,
		`DELETE FROM food_logs WHERE user_id = ANY($1) AND starts_with(idempotency_key, $2)`, ids, idempotencyPrefix); err != nil {
		return err
	}
	if _, err := pool.Exec(ctx, `DELETE FROM user_portion_prefs WHERE user_id = ANY($1)`, ids); err != nil {
		return err
	}
	_, err := pool.Exec(ctx, `DELETE FROM rate_limit_counters WHERE split_part(key, 'u:', 2) = ANY($1)`, ids)
	return err
}
