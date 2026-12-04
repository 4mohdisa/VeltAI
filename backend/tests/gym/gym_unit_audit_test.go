package gymtests

// A logged set's weight_unit picks the lb conversion in muscle volume, so an unknown
// value was read as kg and stored as sent. A sent unit must be kg or lb; null or
// omitted still means kg. The database checks the same values.

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"lume/backend/internal/gym"
)

// omitted marks a case that leaves weight_unit out of the body.
const omitted = "<omitted>"

func withUnit(body map[string]any, unit any) map[string]any {
	if unit != omitted {
		body["weight_unit"] = unit
	}
	return body
}

func wantUnitAnswer(t *testing.T, w *httptest.ResponseRecorder, ok bool, success int) {
	t.Helper()
	if ok {
		wantStatus(t, w, success)
		return
	}
	if w.Code != http.StatusBadRequest || !strings.Contains(w.Body.String(), `"error":"weight_unit must be kg or lb"`) {
		t.Fatalf("got %d %s, want 400 with weight_unit must be kg or lb", w.Code, w.Body.String())
	}
}

func TestExerciseWritesRefuseUnknownWeightUnits(t *testing.T) {
	for _, c := range []struct {
		name string
		unit any
		ok   bool
	}{
		{"stone", "stone", false},
		{"KG", "KG", false},
		{"ft", "ft", false},
		{"empty", "", false},
		{"kg", "kg", true},
		{"lb", "lb", true},
		{"null", nil, true},
		{"omitted", omitted, true},
	} {
		t.Run("create/"+c.name, func(t *testing.T) {
			mux := serve(newFake())
			s := createSession(t, mux, "user_1", day(0))
			w := do(t, mux, "user_1", "POST", "/api/gym/sessions/"+s.ID+"/exercises",
				withUnit(map[string]any{"name": "Bench press", "sets": 3, "reps": 8, "weight": 60}, c.unit))
			wantUnitAnswer(t, w, c.ok, http.StatusCreated)
		})
		t.Run("patch/"+c.name, func(t *testing.T) {
			mux := serve(newFake())
			s := createSession(t, mux, "user_1", day(0))
			w := do(t, mux, "user_1", "POST", "/api/gym/sessions/"+s.ID+"/exercises",
				map[string]any{"name": "Bench press", "weight": 60, "weight_unit": "kg"})
			wantStatus(t, w, http.StatusCreated)
			e := decode[gym.Exercise](t, w)
			w = do(t, mux, "user_1", "PATCH", "/api/gym/exercises/"+e.ID, withUnit(map[string]any{"weight": 62.5}, c.unit))
			wantUnitAnswer(t, w, c.ok, http.StatusOK)
		})
	}
}
