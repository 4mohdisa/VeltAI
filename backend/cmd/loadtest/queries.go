package main

import (
	"cmp"
	"context"
	"fmt"
	"io"
	"regexp"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// explainCount is how many of the slowest queries are explained.
const explainCount = 3

// queryTimer is a pgx tracer that times each SQL text. The time excludes
// waiting for a pool connection, which happens before the query starts.
type queryTimer struct {
	mu      sync.Mutex
	queries map[string]*query
}

// query is one SQL text, its run times and the arguments of its last run.
type query struct {
	sql   string
	args  []any
	times []time.Duration
}

// idList is a long uuid array in a plan, which buries the plan itself.
var idList = regexp.MustCompile(`\{[0-9a-f,-]{80,}\}`)

type traceKey struct{}

type trace struct {
	sql   string
	args  []any
	start time.Time
}

func (t *queryTimer) TraceQueryStart(ctx context.Context, _ *pgx.Conn, d pgx.TraceQueryStartData) context.Context {
	return context.WithValue(ctx, traceKey{}, trace{d.SQL, d.Args, time.Now()})
}

func (t *queryTimer) TraceQueryEnd(ctx context.Context, _ *pgx.Conn, _ pgx.TraceQueryEndData) {
	tr, ok := ctx.Value(traceKey{}).(trace)
	if !ok {
		return
	}
	took := time.Since(tr.start)
	t.mu.Lock()
	defer t.mu.Unlock()
	if t.queries == nil {
		t.queries = map[string]*query{}
	}
	q := t.queries[tr.sql]
	if q == nil {
		q = &query{sql: tr.sql}
		t.queries[tr.sql] = q
	}
	q.args = tr.args
	q.times = append(q.times, took)
}

// reset drops what was timed so far.
func (t *queryTimer) reset() {
	t.mu.Lock()
	defer t.mu.Unlock()
	t.queries = nil
}

// explain prints every timed query, slowest p95 first, then EXPLAIN ANALYZE of
// the slowest ones. Each runs in a transaction that is rolled back.
func (t *queryTimer) explain(ctx context.Context, pool *pgxpool.Pool, w io.Writer) error {
	t.mu.Lock()
	var all []*query
	for _, q := range t.queries {
		slices.Sort(q.times)
		all = append(all, q)
	}
	t.mu.Unlock()
	slices.SortFunc(all, func(a, b *query) int { return cmp.Compare(percentile(b.times, 95), percentile(a.times, 95)) })

	fmt.Fprintln(w, "| Query | Runs | p50 | p95 | p99 |\n|---|---|---|---|---|")
	for _, q := range all {
		fmt.Fprintf(w, "| `%s` | %d | %s | %s | %s |\n", summary(q.sql), len(q.times),
			ms(percentile(q.times, 50)), ms(percentile(q.times, 95)), ms(percentile(q.times, 99)))
	}
	for _, q := range all[:min(explainCount, len(all))] {
		plan, err := explainOne(ctx, pool, q)
		if err != nil {
			return fmt.Errorf("explain %s: %w", summary(q.sql), err)
		}
		fmt.Fprintf(w, "\n`%s`\n\n```\n%s\n```\n", summary(q.sql), idList.ReplaceAllString(strings.Join(plan, "\n"), "{...}"))
	}
	return nil
}

func explainOne(ctx context.Context, pool *pgxpool.Pool, q *query) ([]string, error) {
	tx, err := pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer func() { _ = tx.Rollback(ctx) }()
	rows, err := tx.Query(ctx, "EXPLAIN (ANALYZE, BUFFERS) "+q.sql, q.args...)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowTo[string])
}

// summary is the SQL on one line, cut to fit a table cell.
func summary(sql string) string {
	const limit = 110
	s := strings.Join(strings.Fields(sql), " ")
	if len(s) > limit {
		s = s[:limit] + "..."
	}
	return s
}
