// Package seedtests drives the real tools/seed command. The guard tests need no
// database. The TestPG test resets its own throwaway lume_test_seed_* database
// on the LUME_TEST_DATABASE_URL server and drops only that one afterwards, so
// lume_test_local itself is never changed.
package seedtests

import (
	"context"
	"fmt"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"lume/backend/internal/ai"
	"lume/backend/internal/entitlement"
	"lume/backend/internal/localdb"
	"lume/backend/internal/subscription"
)

const backendDir = "../.."

// refused names every kind of target the reset must not touch. Port 1 has no
// server, so a missing guard fails to connect instead of dropping anything.
var refused = map[string]string{
	"missing variable":         "",
	"remote host":              "postgres://lume@db.example.test:1/lume_test_local",
	"supabase host":            "postgres://lume@db.abcdefgh.supabase.co:1/lume_test_local",
	"localhost lookalike":      "postgres://lume@localhost.example.test:1/lume_test_local",
	"host query override":      "postgres://lume@localhost:1/lume_test_local?host=db.example.test",
	"multi-host with remote":   "postgres://lume@localhost:1,db.example.test:1/lume_test_local",
	"postgres database":        "postgres://lume@localhost:1/postgres",
	"dev database":             "postgres://lume@127.0.0.1:1/lume",
	"prefix not at the start":  "postgres://lume@localhost:1/prod_lume_test",
	"no database name":         "postgres://lume@localhost:1/",
	"database query override":  "postgres://lume@localhost:1/lume_test_local?dbname=postgres",
	"database name upper case": "postgres://lume@localhost:1/LUME_TEST_LOCAL",
}

func TestResettableConfigRefuses(t *testing.T) {
	for name, dsn := range refused {
		t.Run(name, func(t *testing.T) {
			if _, err := localdb.ResettableConfig(dsn); err == nil {
				t.Fatalf("%q: want refused, got accepted", dsn)
			}
		})
	}
}

func TestResettableConfigAccepts(t *testing.T) {
	for _, dsn := range []string{
		"postgres://lume@localhost:5432/lume_test_local",
		"postgres://lume@127.0.0.1:5432/lume_local?sslmode=disable",
	} {
		if _, err := localdb.ResettableConfig(dsn); err != nil {
			t.Errorf("%s: want accepted, got %v", dsn, err)
		}
	}
}

func TestResetCommandRefusesBeforeConnecting(t *testing.T) {
	bin := buildSeed(t)
	for name, dsn := range refused {
		t.Run(name, func(t *testing.T) {
			out, err := runSeed(bin, dsn, "resetdb")
			if err == nil {
				t.Fatalf("want a refusal, got success: %s", out)
			}
			if !strings.Contains(out, "refusing") && !strings.Contains(out, "DATABASE_URL is not set") {
				t.Errorf("want a clear refusal, got: %s", out)
			}
		})
	}
}

func TestPG_ResetSeedsEveryState(t *testing.T) {
	bin, dsn := buildSeed(t), scratchURL(t)
	ctx := context.Background()
	for range 2 { // the second run replaces a populated database
		if out, err := runSeed(bin, dsn, "resetdb"); err != nil {
			t.Fatalf("resetdb: %v\n%s", err, out)
		}
	}
	pool, err := pgxpool.New(ctx, dsn)
	if err != nil {
		t.Fatal(err)
	}
	defer pool.Close()

	t.Run("migrations", func(t *testing.T) {
		files, err := filepath.Glob(filepath.Join(backendDir, "../supabase/migrations/*.sql"))
		if err != nil || len(files) == 0 {
			t.Fatalf("no migrations found: %v", err)
		}
		var applied int
		if err := pool.QueryRow(ctx, `SELECT count(*) FROM schema_migrations`).Scan(&applied); err != nil {
			t.Fatal(err)
		}
		if applied != len(files) {
			t.Errorf("%d migrations applied, want %d", applied, len(files))
		}
	})

	t.Run("subscriptions", func(t *testing.T) {
		store := subscription.NewPGStore(pool)
		for id, want := range map[string]struct {
			state  string
			grants bool
		}{
			"seed_sub_trial":     {entitlement.StateTrial, true},
			"seed_sub_active":    {entitlement.StateActive, true},
			"seed_sub_billing":   {entitlement.StateBillingIssue, true},
			"seed_sub_expired":   {entitlement.StateExpired, false},
			"seed_sub_cancelled": {entitlement.StateCancelledActive, true},
			"seed_sub_refunded":  {entitlement.StateRefunded, false},
		} {
			state, expires, err := store.Entitlement(ctx, id)
			if err != nil {
				t.Fatalf("%s: %v", id, err)
			}
			if grants := entitlement.Grants(state, expires, time.Now()); state != want.state || grants != want.grants {
				t.Errorf("%s: state %q grants %v, want %q %v", id, state, grants, want.state, want.grants)
			}
		}
	})

	t.Run("consent", func(t *testing.T) {
		store := ai.NewPGStore(pool)
		for id, want := range map[string]struct{ granted, answered bool }{
			"seed_sub_trial":     {true, true},
			"seed_sub_active":    {true, true},
			"seed_sub_billing":   {false, true},
			"seed_sub_expired":   {false, true},
			"seed_sub_cancelled": {false, false},
			"seed_sub_refunded":  {false, false},
		} {
			at, err := store.AIConsentAt(ctx, id)
			if err != nil {
				t.Fatalf("%s: %v", id, err)
			}
			var answered bool
			if err := pool.QueryRow(ctx, `SELECT updated_at > created_at FROM profiles WHERE id = $1`, id).Scan(&answered); err != nil {
				t.Fatalf("%s: %v", id, err)
			}
			if granted := at != nil; granted != want.granted || answered != want.answered {
				t.Errorf("%s: granted %v answered %v, want %v %v", id, granted, answered, want.granted, want.answered)
			}
		}
	})

	t.Run("emails", func(t *testing.T) {
		rows, err := pool.Query(ctx, `SELECT coalesce(email, '') FROM profiles`)
		if err != nil {
			t.Fatal(err)
		}
		emails, err := pgx.CollectRows(rows, pgx.RowTo[string])
		if err != nil {
			t.Fatal(err)
		}
		if len(emails) != 12 {
			t.Errorf("%d seeded users, want 12", len(emails))
		}
		for _, e := range emails {
			if !strings.HasSuffix(e, "@example.test") {
				t.Errorf("seeded email %q does not end in @example.test", e)
			}
		}
	})

	t.Run("workouts link to the exercise library", func(t *testing.T) {
		var total, unlinked int
		if err := pool.QueryRow(ctx, `SELECT count(*), count(*) FILTER (WHERE exercise_library_id IS NULL)
			FROM gym_exercises`).Scan(&total, &unlinked); err != nil {
			t.Fatal(err)
		}
		if total == 0 || unlinked != 0 {
			t.Errorf("%d of %d seeded exercises have no library entry", unlinked, total)
		}
	})
}

// buildSeed compiles tools/seed into a temporary directory.
func buildSeed(t *testing.T) string {
	t.Helper()
	bin := filepath.Join(t.TempDir(), "seed")
	c := exec.Command("go", "build", "-o", bin, "./tools/seed")
	c.Dir = backendDir
	if out, err := c.CombinedOutput(); err != nil {
		t.Fatalf("build tools/seed: %v\n%s", err, out)
	}
	return bin
}

func runSeed(bin, dsn, cmd string) (string, error) {
	c := exec.Command(bin, cmd)
	c.Dir = backendDir
	c.Env = append(os.Environ(), "DATABASE_URL="+dsn)
	out, err := c.CombinedOutput()
	return string(out), err
}

// scratchURL returns a lume_test_seed_* URL on the LUME_TEST_DATABASE_URL
// server and drops that database when the test ends.
func scratchURL(t *testing.T) string {
	t.Helper()
	dsn := os.Getenv("LUME_TEST_DATABASE_URL")
	if dsn == "" {
		t.Skip("LUME_TEST_DATABASE_URL not set — skipping the reset against a real database")
	}
	cfg, err := localdb.ResettableConfig(dsn)
	if err != nil {
		t.Fatal(err)
	}
	u, err := url.Parse(dsn)
	if err != nil {
		t.Fatal("LUME_TEST_DATABASE_URL does not parse")
	}
	scratch := fmt.Sprintf("lume_test_seed_%d", time.Now().UnixNano())
	u.Path = "/" + scratch
	t.Cleanup(func() {
		ctx := context.Background()
		admin, err := pgx.ConnectConfig(ctx, cfg)
		if err != nil {
			t.Errorf("connect to drop %s: %v", scratch, err)
			return
		}
		defer admin.Close(ctx)
		if _, err := admin.Exec(ctx, "DROP DATABASE IF EXISTS "+scratch+" WITH (FORCE)"); err != nil {
			t.Errorf("drop %s: %v", scratch, err)
		}
	})
	return u.String()
}
