// Package db provides the Postgres pool and the query interface stores depend on.
package db

import (
	"context"
	"errors"
	"math"
	"os"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"

	"lume/backend/internal/config"
)

// Querier is the subset of *pgxpool.Pool the stores use; satisfied by the pool
// and mockable in tests. Begin is included so stores can run multi-statement
// transactions; pgx.Tx itself satisfies Querier (same Query/QueryRow/Exec
// signatures), so a store can use a tx as a Querier within its scope.
type Querier interface {
	Query(ctx context.Context, sql string, args ...any) (pgx.Rows, error)
	QueryRow(ctx context.Context, sql string, args ...any) pgx.Row
	Exec(ctx context.Context, sql string, args ...any) (pgconn.CommandTag, error)
	Begin(ctx context.Context) (pgx.Tx, error)
}

// Connect opens a pool from DATABASE_URL (the Supabase Postgres connection string).
func Connect(ctx context.Context) (*pgxpool.Pool, error) {
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		return nil, errors.New("DATABASE_URL not set")
	}
	cfg, err := PoolConfig(dsn)
	if err != nil {
		return nil, err
	}
	return pgxpool.NewWithConfig(ctx, cfg)
}

// Pool defaults. Ten connections is what DEPLOY.md gives the hosted pooler, so
// one server cannot take the database's whole connection allowance. The idle
// and lifetime limits return quiet connections and retire old ones.
const (
	DefaultMaxConns        = 10
	DefaultMaxConnIdleTime = 5 * time.Minute
	DefaultMaxConnLifetime = 30 * time.Minute
)

// PoolConfig parses dsn and sets the pool limits. For each limit LUME_DB_*
// wins, then the pool_* parameter in dsn, then the default. A LUME_DB_*
// value that is not a whole number of 1 or more is ignored.
func PoolConfig(dsn string) (*pgxpool.Config, error) {
	cfg, err := pgxpool.ParseConfig(dsn)
	if err != nil {
		return nil, err
	}
	// pgxpool drops the pool_* parameters it has read; pgx keeps them.
	raw, err := pgx.ParseConfig(dsn)
	if err != nil {
		return nil, err
	}
	if _, inDSN := raw.RuntimeParams["pool_max_conns"]; !inDSN {
		cfg.MaxConns = DefaultMaxConns
	}
	if _, inDSN := raw.RuntimeParams["pool_max_conn_idle_time"]; !inDSN {
		cfg.MaxConnIdleTime = DefaultMaxConnIdleTime
	}
	if _, inDSN := raw.RuntimeParams["pool_max_conn_lifetime"]; !inDSN {
		cfg.MaxConnLifetime = DefaultMaxConnLifetime
	}
	if n := config.EnvInt("LUME_DB_MAX_CONNS", 0); n >= 1 && n <= math.MaxInt32 {
		cfg.MaxConns = int32(n)
	}
	if n := config.EnvInt("LUME_DB_MAX_CONN_IDLE_SECONDS", 0); n >= 1 {
		cfg.MaxConnIdleTime = time.Duration(n) * time.Second
	}
	if n := config.EnvInt("LUME_DB_MAX_CONN_LIFETIME_SECONDS", 0); n >= 1 {
		cfg.MaxConnLifetime = time.Duration(n) * time.Second
	}
	return cfg, nil
}
