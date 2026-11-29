package main

import (
	"context"
	"fmt"
	"net"
	"net/url"
	"os"
	"os/exec"
	"strconv"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"lume/backend/internal/gym"
	"lume/backend/internal/localdb"
)

// Both paths are relative to backend/, where the command runs.
const (
	shimsFile     = "tests/migrations/supabase_shims.sql"
	migrateScript = "../deploy/migrate.sh"
)

// recreateDatabase drops and creates the database dsn names, then applies the
// Supabase shims, every migration through deploy/migrate.sh, and the exercise
// library the seeded workouts link to. Everything that can be checked is
// checked before the drop.
func recreateDatabase(ctx context.Context, dsn string) error {
	cfg, err := localdb.ResettableConfig(dsn)
	if err != nil {
		return err
	}
	shims, err := os.ReadFile(shimsFile)
	if err != nil {
		return fmt.Errorf("run from backend/: %w", err)
	}
	if _, err := os.Stat(migrateScript); err != nil {
		return fmt.Errorf("run from backend/: %w", err)
	}
	for _, tool := range []string{"bash", "psql"} {
		if _, err := exec.LookPath(tool); err != nil {
			return err
		}
	}

	if err := dropAndCreate(ctx, cfg); err != nil {
		return err
	}
	pool, err := pgxpool.New(ctx, dsn)
	if err != nil {
		return err
	}
	defer pool.Close()
	if _, err := pool.Exec(ctx, string(shims)); err != nil {
		return fmt.Errorf("apply Supabase shims: %w", err)
	}
	if err := migrate(ctx, cfg); err != nil {
		return err
	}
	if err := gym.SeedExerciseLibrary(pool); err != nil {
		return fmt.Errorf("exercise library: %w", err)
	}
	fmt.Printf("recreated %s and applied every migration\n", cfg.Database)
	return nil
}

func dropAndCreate(ctx context.Context, cfg *pgx.ConnConfig) error {
	adminCfg := cfg.Copy()
	adminCfg.Database = "postgres"
	admin, err := pgx.ConnectConfig(ctx, adminCfg)
	if err != nil {
		return fmt.Errorf("connect: %w", err)
	}
	defer admin.Close(ctx)
	name := pgx.Identifier{cfg.Database}.Sanitize()
	if _, err := admin.Exec(ctx, "DROP DATABASE IF EXISTS "+name+" WITH (FORCE)"); err != nil {
		return fmt.Errorf("drop %s: %w", cfg.Database, err)
	}
	if _, err := admin.Exec(ctx, "CREATE DATABASE "+name); err != nil {
		return fmt.Errorf("create %s: %w", cfg.Database, err)
	}
	return nil
}

// migrate runs deploy/migrate.sh. psql gets a URL rebuilt from the checked
// config and none of the PG* variables, so it cannot resolve to another server
// than the one the guard accepted (hostaddr, PGHOSTADDR, PGSERVICE).
func migrate(ctx context.Context, cfg *pgx.ConnConfig) error {
	u := url.URL{
		Scheme:   "postgres",
		User:     url.UserPassword(cfg.User, cfg.Password),
		Host:     net.JoinHostPort(cfg.Host, strconv.Itoa(int(cfg.Port))),
		Path:     "/" + cfg.Database,
		RawQuery: "sslmode=prefer",
	}
	c := exec.CommandContext(ctx, "bash", migrateScript, "apply")
	c.Env = []string{"PATH=" + os.Getenv("PATH"), "HOME=" + os.Getenv("HOME"), "DATABASE_URL=" + u.String()}
	c.Stdin = strings.NewReader("apply\n")
	if out, err := c.CombinedOutput(); err != nil {
		return fmt.Errorf("migrations: %w\n%s", err, out)
	}
	return nil
}
