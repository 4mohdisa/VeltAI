package scantests

// PHASE4_ROWS.md row 31: POST /api/scan/confirm answers with the saved food row's
// version, the one the food routes return, so the app can version check the first
// edit of a saved scan.
//
// Skipped unless LUME_TEST_DATABASE_URL is set — see confirm_reconcile_pg_test.go.

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"

	"lume/backend/internal/aiquota"
	"lume/backend/internal/auth"
	"lume/backend/internal/food"
	"lume/backend/internal/scan"
)

func TestPG_ConfirmAnswersWithTheRowVersion(t *testing.T) {
	store, pool := pgScanStore(t)
	ctx := context.Background()
	user := freshUser(t, pool, fmt.Sprintf("confirm_version_%d", os.Getpid()))
	mux := http.NewServeMux()
	scan.Register(mux, &fakeOCR{}, store, aiquota.New(0, nil))
	food.Register(mux, food.NewPGStore(pool), food.NewSearchClient("test-key"))

	send := func(t *testing.T, method, path, body string, want int) (row struct{ ID, Version string }) {
		t.Helper()
		req := httptest.NewRequest(method, path, strings.NewReader(body))
		rec := httptest.NewRecorder()
		mux.ServeHTTP(rec, req.WithContext(auth.WithUserID(ctx, user)))
		if rec.Code != want {
			t.Fatalf("%s %s = %d, want %d (body %s)", method, path, rec.Code, want, rec.Body)
		}
		decodeData(t, rec, &row)
		return row
	}
	confirm := func(t *testing.T, sessionID string) struct{ ID, Version string } {
		t.Helper()
		body, err := json.Marshal(map[string]any{
			"date": testDate, "food_name": "Pasta", "calories": 600, "quantity": 250, "unit": "g", "scan_session_id": sessionID,
		})
		if err != nil {
			t.Fatalf("marshal: %v", err)
		}
		return send(t, http.MethodPost, "/api/scan/confirm", string(body), http.StatusCreated)
	}

	logID, err := store.CreateAnalyzingLog(ctx, user, testDate, nil)
	if err != nil {
		t.Fatalf("CreateAnalyzingLog: %v", err)
	}
	sessionID, err := store.CreatePipelineSession(ctx, user, logID)
	if err != nil {
		t.Fatalf("CreatePipelineSession: %v", err)
	}
	if err := store.FinishScanLog(ctx, logID, "ready", "Pasta", 250, 600, 20, 80, 18, 4, []byte(`{}`)); err != nil {
		t.Fatalf("FinishScanLog: %v", err)
	}
	directID, err := store.CreateSession(ctx, scan.Session{UserID: user, ScanType: "photo"})
	if err != nil {
		t.Fatalf("CreateSession: %v", err)
	}

	cases := []struct{ name, session string }{
		{"a pipeline scan's row", sessionID},
		{"the replay of that confirm", sessionID},
		{"a direct scan", directID},
		{"no session", ""},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			saved := confirm(t, c.session)
			got := send(t, http.MethodGet, "/api/food/logs/"+saved.ID, "", http.StatusOK)
			if saved.Version == "" || saved.Version != got.Version {
				t.Fatalf("confirm version = %q, food GET version = %q, want the same", saved.Version, got.Version)
			}
		})
	}
}
