package scantests

// PHASE4_ROWS.md row 31: a food that came from a photo scan can be deleted. Its scan
// session stays, without the link (20261201000002_scan_sessions_food_log_set_null).
//
// Skipped unless LUME_TEST_DATABASE_URL is set — see confirm_reconcile_pg_test.go.

import (
	"context"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"testing"

	"lume/backend/internal/auth"
	"lume/backend/internal/food"
)

func TestPG_DeletingAScannedFoodKeepsItsSession(t *testing.T) {
	store, pool := pgScanStore(t)
	ctx := context.Background()
	user := freshUser(t, pool, fmt.Sprintf("delete_scanned_%d", os.Getpid()))
	mux := http.NewServeMux()
	food.Register(mux, food.NewPGStore(pool), food.NewSearchClient("test-key"))

	logID, err := store.CreateAnalyzingLog(ctx, user, testDate, nil)
	if err != nil {
		t.Fatalf("CreateAnalyzingLog: %v", err)
	}
	sessionID, err := store.CreatePipelineSession(ctx, user, logID)
	if err != nil {
		t.Fatalf("CreatePipelineSession: %v", err)
	}
	link := func() (linked *string) {
		t.Helper()
		if err := pool.QueryRow(ctx,
			`SELECT food_log_id::text FROM scan_sessions WHERE id::text = $1`, sessionID).Scan(&linked); err != nil {
			t.Fatalf("read session: %v", err)
		}
		return linked
	}
	if got := link(); got == nil || *got != logID {
		t.Fatalf("food_log_id before the delete = %v, want %s", got, logID)
	}

	send := func(method string) int {
		t.Helper()
		req := httptest.NewRequest(method, "/api/food/logs/"+logID, nil)
		rec := httptest.NewRecorder()
		mux.ServeHTTP(rec, req.WithContext(auth.WithUserID(ctx, user)))
		return rec.Code
	}
	if code := send(http.MethodDelete); code != http.StatusOK {
		t.Fatalf("DELETE = %d, want 200", code)
	}
	if code := send(http.MethodGet); code != http.StatusNotFound {
		t.Fatalf("GET after the delete = %d, want 404", code)
	}
	if got := link(); got != nil {
		t.Fatalf("food_log_id after the delete = %s, want NULL", *got)
	}
}
