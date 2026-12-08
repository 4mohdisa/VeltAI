// GET /api/export behind the same middleware chain main.go mounts it in:
// auth first (401 without a token), then the shared rate limiter (429 past the
// read limit). The ownership and token checks run against a real Postgres,
// because a fake querier filters nothing and cannot catch a missing user_id.
package auth_test

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"

	"lume/backend/internal/account"
	"lume/backend/internal/auth"
	"lume/backend/internal/db"
	"lume/backend/internal/ratelimit"
)

// tokenIsUser accepts any bearer token and treats it as the user ID.
type tokenIsUser struct{}

func (tokenIsUser) Verify(_ context.Context, token string) (string, error) { return token, nil }

type emptyRow struct{}

func (emptyRow) Scan(dest ...any) error {
	*(dest[0].(*[]byte)) = []byte(`[]`)
	return nil
}

// emptyQuerier answers every export section with no rows.
type emptyQuerier struct{}

func (emptyQuerier) QueryRow(context.Context, string, ...any) pgx.Row { return emptyRow{} }
func (emptyQuerier) Query(context.Context, string, ...any) (pgx.Rows, error) {
	return nil, errors.New("unused")
}
func (emptyQuerier) Exec(context.Context, string, ...any) (pgconn.CommandTag, error) {
	return pgconn.CommandTag{}, errors.New("unused")
}
func (emptyQuerier) Begin(context.Context) (pgx.Tx, error) { return nil, errors.New("unused") }

func exportServer(q db.Querier, readPerMin int) http.Handler {
	mux := http.NewServeMux()
	auth.RegisterExport(mux, q)
	now := time.Date(2026, 1, 1, 12, 0, 0, 0, time.UTC)
	limiter := ratelimit.New(ratelimit.Limits{ratelimit.ClassRead: readPerMin}, func() time.Time { return now })
	return auth.Middleware(tokenIsUser{})(limiter.Middleware(mux))
}

func getExport(h http.Handler, user string) *httptest.ResponseRecorder {
	r := httptest.NewRequest(http.MethodGet, "/api/export", nil)
	if user != "" {
		r.Header.Set("Authorization", "Bearer "+user)
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, r)
	return rec
}

// TestExportCoversEveryAccountUserTable keeps the export in step with account
// deletion: every table deletion clears must also be exported. The live schema
// subtest starts from the database instead, so a table the migration parsers
// miss still fails: every table with a user_id column, or that references
// profiles through any chain of foreign keys, must be in the export and in the
// tables the deletion test counts.
func TestExportCoversEveryAccountUserTable(t *testing.T) {
	exported, deleted := map[string]bool{}, map[string]bool{}
	for _, name := range auth.ExportTableNames() {
		exported[name] = true
	}
	for _, ut := range account.UserTables {
		deleted[ut.Table] = true
		if !exported[ut.Table] {
			t.Errorf("%s is in account.UserTables but missing from the export", ut.Table)
		}
	}
	for _, c := range childTables {
		deleted[c.table] = true
	}
	t.Run("live schema", func(t *testing.T) {
		pool := exportPool(t)
		rows, err := pool.Query(context.Background(), `
			WITH RECURSIVE owned(rel) AS (
				SELECT 'public.profiles'::regclass::oid
				UNION
				SELECT c.attrelid FROM pg_attribute c JOIN pg_class r ON r.oid = c.attrelid
				WHERE c.attname = 'user_id' AND NOT c.attisdropped AND r.relkind = 'r' AND r.relnamespace = 'public'::regnamespace
				UNION
				SELECT f.conrelid FROM pg_constraint f JOIN owned ON f.confrelid = owned.rel
				WHERE f.contype = 'f' AND f.connamespace = 'public'::regnamespace
			)
			SELECT relname::text FROM owned JOIN pg_class ON pg_class.oid = owned.rel`)
		if err != nil {
			t.Fatalf("read schema: %v", err)
		}
		inDatabase, err := pgx.CollectRows(rows, pgx.RowTo[string])
		if err != nil {
			t.Fatalf("read schema: %v", err)
		}
		if len(inDatabase) < 30 {
			t.Fatalf("only %d user tables found, are the migrations applied?", len(inDatabase))
		}
		for _, table := range inDatabase {
			if !exported[table] {
				t.Errorf("%s holds user rows but is missing from GET /api/export", table)
			}
			if !deleted[table] {
				t.Errorf("%s holds user rows but the account deletion test does not count it", table)
			}
		}
	})
}

func TestExportWithoutTokenIs401(t *testing.T) {
	if rec := getExport(exportServer(emptyQuerier{}, 10), ""); rec.Code != http.StatusUnauthorized {
		t.Fatalf("no token: GET /api/export = %d, want 401", rec.Code)
	}
}

func TestExportPastReadLimitIs429(t *testing.T) {
	h := exportServer(emptyQuerier{}, 1)
	if rec := getExport(h, "user_1"); rec.Code != http.StatusOK {
		t.Fatalf("first call = %d, want 200", rec.Code)
	}
	if rec := getExport(h, "user_1"); rec.Code != http.StatusTooManyRequests {
		t.Fatalf("second call = %d, want 429", rec.Code)
	}
}

func exportPool(t *testing.T) *pgxpool.Pool {
	t.Helper()
	dsn := os.Getenv("LUME_TEST_DATABASE_URL")
	if dsn == "" {
		t.Skip("LUME_TEST_DATABASE_URL not set — skipping real-SQL integration test")
	}
	pool, err := pgxpool.New(context.Background(), dsn)
	if err != nil {
		t.Fatalf("connect: %v", err)
	}
	if err := pool.Ping(context.Background()); err != nil {
		pool.Close()
		t.Fatalf("ping: %v", err)
	}
	t.Cleanup(pool.Close)
	return pool
}

// seedUser gives a user a food row, a body-weight row and an integration whose
// tokens carry the user ID, so a leak of either shows up in the export body.
func seedUser(t *testing.T, pool *pgxpool.Pool, id string) {
	t.Helper()
	ctx := context.Background()
	for _, s := range []struct {
		sql  string
		args []any
	}{
		{`INSERT INTO profiles (id) VALUES ($1) ON CONFLICT DO NOTHING`, []any{id}},
		{`INSERT INTO food_logs (user_id, date, food_name, calories) VALUES ($1, '2026-01-01', $1 || '_food', 100)`, []any{id}},
		{`INSERT INTO body_weight (user_id, date, weight) VALUES ($1, '2026-01-01', 70)`, []any{id}},
		{`INSERT INTO integration_connections (user_id, provider, access_token, refresh_token)
		  VALUES ($1, 'strava', $1 || '_access_secret', $1 || '_refresh_secret') ON CONFLICT DO NOTHING`, []any{id}},
	} {
		if _, err := pool.Exec(ctx, s.sql, s.args...); err != nil {
			t.Fatalf("seed %s: %v", id, err)
		}
	}
	t.Cleanup(func() { _, _ = pool.Exec(context.Background(), `DELETE FROM profiles WHERE id = $1`, id) })
}

// The caller has a row in every table, so a section that is empty, short or
// missing fails against the database's own counts.
func TestPG_ExportHasOnlyCallerRowsAndNoTokens(t *testing.T) {
	pool := exportPool(t)
	a := fmt.Sprintf("export_a_%d", os.Getpid())
	b := fmt.Sprintf("export_b_%d", os.Getpid())
	seedUser(t, pool, a)
	seedUser(t, pool, b)
	seedOAuthState(t, pool, a)
	seedRestOfUserTables(t, pool, a)
	seedChildRows(t, pool, a)
	if _, err := pool.Exec(context.Background(),
		`INSERT INTO push_tokens (user_id, token, platform) VALUES ($1, $1 || '_push_secret', 'android')`, a); err != nil {
		t.Fatalf("seed push token: %v", err)
	}

	rec := getExport(exportServer(pool, 10), a)
	if rec.Code != http.StatusOK {
		t.Fatalf("GET /api/export = %d, body %s", rec.Code, rec.Body)
	}
	body := rec.Body.String()
	if !strings.Contains(body, a+"_food") {
		t.Errorf("export is missing the caller's own food row")
	}
	if strings.Contains(body, b) {
		t.Errorf("user A's export contains user B data")
	}
	if !strings.Contains(body, `"platform":"android"`) {
		t.Errorf("export is missing the caller's push token row")
	}
	if !strings.Contains(body, `"kind":"feature_rating"`) || !strings.Contains(body, `"rating":"down"`) || !strings.Contains(body, a+"_rating_note") {
		t.Errorf("export is missing the caller's feature rating or its note")
	}
	for _, secret := range []string{"access_token", "refresh_token", "_access_secret", "_refresh_secret", a + "_state", a + "_push_secret", a + "_device"} {
		if strings.Contains(body, secret) {
			t.Errorf("export contains token material %q", secret)
		}
	}

	var doc struct {
		Data map[string]json.RawMessage `json:"data"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &doc); err != nil {
		t.Fatalf("decode export: %v", err)
	}
	for table, want := range rowCounts(t, pool, a, parentIDs(t, pool, a)) {
		section := table
		if table == "profiles" {
			section = "profile"
		}
		var got []json.RawMessage
		if err := json.Unmarshal(doc.Data[section], &got); err != nil {
			t.Errorf("%s: no list in the export: %v", section, err)
		} else if len(got) != want || want == 0 {
			t.Errorf("%s: export has %d rows, the database %d", section, len(got), want)
		}
	}
}
