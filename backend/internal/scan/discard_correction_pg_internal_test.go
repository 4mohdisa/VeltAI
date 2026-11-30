package scan

// A discarded scan is reported to POST /api/scan/correction with no corrected
// name, and is not an estimate that was 100% wrong. The TestPG_ cases are skipped
// unless LUME_TEST_DATABASE_URL points at a disposable database with the
// migrations applied, like the other TestPG_ suites.

import (
	"context"
	"encoding/json"
	"errors"
	"math"
	"net/http"
	"net/http/httptest"
	"os"
	"reflect"
	"strings"
	"testing"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"lume/backend/internal/ai"
	"lume/backend/internal/aiquota"
	"lume/backend/internal/auth"
)

func discardTestStore(t *testing.T) (*PGStore, *pgxpool.Pool) {
	t.Helper()
	dsn := os.Getenv("LUME_TEST_DATABASE_URL")
	if dsn == "" {
		t.Skip("LUME_TEST_DATABASE_URL not set — skipping real-SQL integration test")
	}
	pool, err := pgxpool.New(context.Background(), dsn)
	if err != nil {
		t.Fatalf("connect: %v", err)
	}
	t.Cleanup(pool.Close)
	if err := pool.Ping(context.Background()); err != nil {
		t.Fatalf("ping: %v", err)
	}
	return NewPGStore(pool), pool
}

// discardTestScan makes a fresh user, removed with its rows when the test ends, and
// a pipeline scan of theirs with the given confidence and its food row.
func discardTestScan(t *testing.T, s *PGStore, pool *pgxpool.Pool, user string, confidence int) (session string) {
	t.Helper()
	ctx := context.Background()
	t.Cleanup(func() { _, _ = pool.Exec(context.Background(), `DELETE FROM profiles WHERE id = $1`, user) })
	if _, err := pool.Exec(ctx, `INSERT INTO profiles (id) VALUES ($1) ON CONFLICT DO NOTHING`, user); err != nil {
		t.Fatalf("seed profile: %v", err)
	}
	logID, err := s.CreateAnalyzingLog(ctx, user, "2026-07-14", nil)
	if err != nil {
		t.Fatalf("CreateAnalyzingLog: %v", err)
	}
	session, err = s.CreatePipelineSession(ctx, user, logID)
	if err != nil {
		t.Fatalf("CreatePipelineSession: %v", err)
	}
	if err := s.UpdatePipelineSession(ctx, session, 30, 60, 70, confidence, "card", true, 1200); err != nil {
		t.Fatalf("UpdatePipelineSession: %v", err)
	}
	return session
}

// postCorrection sends a correction as user and returns the status and the error.
func postCorrection(t *testing.T, store Store, user string, c Correction) (status int, errMsg string) {
	t.Helper()
	body, err := json.Marshal(c)
	if err != nil {
		t.Fatalf("encode body: %v", err)
	}
	mux := http.NewServeMux()
	Register(mux, &photoOCR{}, store, aiquota.New(0, nil))
	req := httptest.NewRequest(http.MethodPost, "/api/scan/correction", strings.NewReader(string(body)))
	req = req.WithContext(auth.WithUserID(req.Context(), user))
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	var env struct {
		Error string `json:"error"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &env); err != nil {
		t.Fatalf("decode body: %v (%s)", err, rec.Body)
	}
	return rec.Code, env.Error
}

// correctionStore counts the corrections saved; the handler reaches no other method.
type correctionStore struct {
	Store
	saved int
}

func (s *correctionStore) SaveCorrection(context.Context, Correction) (bool, error) {
	s.saved++
	return false, nil
}

func TestCorrectionNameRules(t *testing.T) {
	const missing = "food_name_original and food_name_corrected are required"
	cases := []struct {
		name                       string
		ctype, original, corrected string
		wantStatus                 int
		wantError                  string
	}{
		{"discard, empty corrected name", CorrectionDiscard, "Rice", "", http.StatusOK, ""},
		{"discard, with a corrected name", CorrectionDiscard, "Rice", "Rice", http.StatusOK, ""},
		{"discard, empty original name", CorrectionDiscard, "", "", http.StatusBadRequest, missing},
		{"portion", CorrectionPortion, "Rice", "", http.StatusBadRequest, missing},
		{"identity", CorrectionIdentity, "Rice", "", http.StatusBadRequest, missing},
		{"macro", CorrectionMacro, "Rice", "", http.StatusBadRequest, missing},
		{"no type", "", "Rice", "", http.StatusBadRequest, missing},
		{"unknown type", "confirm", "Rice", "", http.StatusBadRequest, missing},
		{"discard in other case", "Discard", "Rice", "", http.StatusBadRequest, missing},
		{"edit with a corrected name", CorrectionPortion, "Rice", "Rice", http.StatusOK, ""},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			store := &correctionStore{}
			status, errMsg := postCorrection(t, store, "user_1", Correction{
				CorrectionType: tc.ctype, FoodNameOriginal: tc.original, FoodNameCorrected: tc.corrected, WeightOriginalG: 100,
			})
			wantSaved := 0
			if tc.wantStatus == http.StatusOK {
				wantSaved = 1
			}
			if status != tc.wantStatus || errMsg != tc.wantError || store.saved != wantSaved {
				t.Fatalf("status %d error %q saved %d, want %d %q %d", status, errMsg, store.saved, tc.wantStatus, tc.wantError, wantSaved)
			}
		})
	}
}

func TestConfirmWithEmptyNameIsRefused(t *testing.T) {
	mux := http.NewServeMux()
	Register(mux, &photoOCR{}, &correctionStore{}, aiquota.New(0, nil))
	req := httptest.NewRequest(http.MethodPost, "/api/scan/confirm", strings.NewReader(`{"food_name":"","calories":100}`))
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req.WithContext(auth.WithUserID(req.Context(), "user_1")))
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want 400; body %s", rec.Code, rec.Body)
	}
}

func TestPG_DiscardWithEmptyNameIsStored(t *testing.T) {
	s, pool := discardTestStore(t)
	user := "user_pg_discard_stored"
	session := discardTestScan(t, s, pool, user, 65)

	status, errMsg := postCorrection(t, s, user, Correction{
		ScanSessionID: session, CorrectionType: CorrectionDiscard, FoodNameOriginal: "Laksa", WeightOriginalG: 100, CaloriesOriginal: 200,
	})
	if status != http.StatusOK || errMsg != "" {
		t.Fatalf("status %d error %q, want 200", status, errMsg)
	}
	var ctype, corrected string
	var magnitude *float64
	var discarded bool
	var logs int
	err := pool.QueryRow(context.Background(), `
		SELECT c.correction_type, c.food_name_corrected, c.correction_magnitude, ss.discarded,
			(SELECT count(*) FROM food_logs f WHERE f.id = ss.food_log_id)
		FROM scan_corrections c JOIN scan_sessions ss ON ss.id = c.scan_session_id
		WHERE c.user_id = $1`, user).Scan(&ctype, &corrected, &magnitude, &discarded, &logs)
	if err != nil {
		t.Fatalf("read correction: %v", err)
	}
	if ctype != CorrectionDiscard || corrected != "" || magnitude != nil || !discarded || logs != 1 {
		t.Fatalf("type %q name %q magnitude %v discarded %v food rows %d, want a discard with no name or magnitude on a session that keeps its food", ctype, corrected, magnitude, discarded, logs)
	}
}

func TestPG_DiscardsAreLeftOutOfTheConfidenceBand(t *testing.T) {
	s, pool := discardTestStore(t)
	ctx := context.Background()
	const band = "low"
	cases := []struct {
		name, user, food string
		correction       Correction
		wantSamples      int
	}{
		{"a discard", "user_pg_discard_band", "Congee", Correction{CorrectionType: CorrectionDiscard, WeightOriginalG: 100}, 0},
		{"a portion edit", "user_pg_edit_band", "Porridge", Correction{FoodNameCorrected: "Porridge", WeightOriginalG: 100, WeightCorrectedG: 120}, 1},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			session := discardTestScan(t, s, pool, tc.user, 20)
			read := func() (samples int, mean *float64) {
				err := pool.QueryRow(ctx, `SELECT sample_count, mean_correction_magnitude FROM confidence_calibration WHERE predicted_band = $1`, band).Scan(&samples, &mean)
				if err != nil && !errors.Is(err, pgx.ErrNoRows) {
					t.Fatalf("read band: %v", err)
				}
				return samples, mean
			}
			before, meanBefore := read()
			t.Cleanup(func() {
				_, _ = pool.Exec(context.Background(), `UPDATE confidence_calibration SET sample_count = $2, mean_correction_magnitude = $3 WHERE predicted_band = $1`, band, before, meanBefore)
				_, _ = pool.Exec(context.Background(), `DELETE FROM confidence_calibration WHERE predicted_band = $1 AND sample_count = 0`, band)
			})

			tc.correction.ScanSessionID, tc.correction.FoodNameOriginal = session, tc.food
			if status, errMsg := postCorrection(t, s, tc.user, tc.correction); status != http.StatusOK {
				t.Fatalf("status %d error %q, want 200", status, errMsg)
			}
			after, meanAfter := read()
			if after-before != tc.wantSamples {
				t.Fatalf("band samples went from %d to %d, want %d more", before, after, tc.wantSamples)
			}
			if tc.wantSamples == 0 && !reflect.DeepEqual(meanBefore, meanAfter) {
				t.Fatalf("a discard moved the band mean from %v to %v", meanBefore, meanAfter)
			}
		})
	}
}

func TestPG_DiscardsAreLeftOutOfTheAccuracyFigures(t *testing.T) {
	s, pool := discardTestStore(t)
	ctx := context.Background()
	discard := func(food string) Correction {
		return Correction{CorrectionType: CorrectionDiscard, FoodNameOriginal: food, WeightOriginalG: 100}
	}
	edit := func(food string, weight float64) Correction {
		return Correction{FoodNameOriginal: food, FoodNameCorrected: food, WeightOriginalG: 100, WeightCorrectedG: weight}
	}
	cases := []struct {
		name, user  string
		corrections []Correction
		wantOver    []string
		wantUnder   []string
		wantAvg     float64
	}{
		{"only discards", "user_pg_discard_only", []Correction{discard("Ramen"), discard("Ramen")}, nil, nil, 0},
		{"a discard of another food", "user_pg_discard_other", []Correction{edit("Gnocchi", 80), discard("Udon")}, []string{"Gnocchi"}, nil, 0.2},
		{"a discard of a food edited up", "user_pg_discard_same", []Correction{edit("Risotto", 150), discard("Risotto")}, nil, []string{"Risotto"}, 0.5},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			discardTestScan(t, s, pool, tc.user, 65)
			for _, c := range tc.corrections {
				if status, errMsg := postCorrection(t, s, tc.user, c); status != http.StatusOK {
					t.Fatalf("status %d error %q, want 200", status, errMsg)
				}
			}
			foods := append(append([]string(nil), tc.wantOver...), tc.wantUnder...)
			sum, err := s.AccuracySummary(ctx, tc.user)
			if err != nil {
				t.Fatalf("AccuracySummary: %v", err)
			}
			// The summary ranks every corrected food both ways; only the order differs.
			if !reflect.DeepEqual(sum.MostOverestimated, foods) || !reflect.DeepEqual(sum.MostUnderestimated, foods) {
				t.Fatalf("over %v under %v, want %v in both", sum.MostOverestimated, sum.MostUnderestimated, foods)
			}
			if math.Abs(sum.AvgCorrectionMagnitude-tc.wantAvg) > 1e-9 {
				t.Fatalf("average magnitude = %v, want %v", sum.AvgCorrectionMagnitude, tc.wantAvg)
			}

			rows, err := ai.NewPGStore(pool).ScanCorrections(ctx, tc.user)
			if err != nil {
				t.Fatalf("ScanCorrections: %v", err)
			}
			profile := ai.BuildScanAccuracyProfile(rows)
			if len(foods) == 0 {
				if profile != nil {
					t.Fatalf("profile = %+v, want none", profile)
				}
				return
			}
			lower := func(names []string) (out []string) {
				for _, n := range names {
					out = append(out, strings.ToLower(n))
				}
				return out
			}
			if profile == nil || !reflect.DeepEqual(profile.MostOverestimatedFoods, lower(tc.wantOver)) ||
				!reflect.DeepEqual(profile.MostUnderestimatedFoods, lower(tc.wantUnder)) || math.Abs(profile.AvgCorrectionMagnitude-tc.wantAvg) > 1e-9 {
				t.Fatalf("profile = %+v, want over %v under %v average %v", profile, tc.wantOver, tc.wantUnder, tc.wantAvg)
			}
		})
	}
}
