package gymscheduletests

// A planned exercise's planned_weight_unit picks the lb conversion when the session is
// logged, so an unknown value was read as kg and stored as sent. A sent unit must be
// kg or lb; null or omitted keeps the column default. The database checks the same values.

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"lume/backend/internal/gym"
)

// omitted marks a case that leaves planned_weight_unit out of the body.
const omitted = "<omitted>"

func plannedWithUnit(body map[string]any, unit any) map[string]any {
	if unit != omitted {
		body["planned_weight_unit"] = unit
	}
	return body
}

func wantPlannedUnitAnswer(t *testing.T, w *httptest.ResponseRecorder, ok bool, success int) {
	t.Helper()
	if ok {
		want(t, w, success)
		return
	}
	if w.Code != http.StatusBadRequest || !strings.Contains(w.Body.String(), `"error":"planned_weight_unit must be kg or lb"`) {
		t.Fatalf("got %d %s, want 400 with planned_weight_unit must be kg or lb", w.Code, w.Body.String())
	}
}

func TestTemplateWritesRefuseUnknownWeightUnits(t *testing.T) {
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
		planned := func() map[string]any {
			return plannedWithUnit(map[string]any{"exercise_id": "ex_bench", "planned_weight": 60}, c.unit)
		}
		t.Run("create/"+c.name, func(t *testing.T) {
			mux := serve(newFake())
			w := do(t, mux, "u1", "POST", "/api/gym/templates", map[string]any{"name": "Push", "exercises": []map[string]any{planned()}})
			wantPlannedUnitAnswer(t, w, c.ok, http.StatusCreated)
		})
		t.Run("add/"+c.name, func(t *testing.T) {
			mux := serve(newFake())
			tpl := createTemplate(t, mux, "u1", "Push")
			w := do(t, mux, "u1", "POST", "/api/gym/templates/"+tpl.ID+"/exercises", planned())
			wantPlannedUnitAnswer(t, w, c.ok, http.StatusCreated)
		})
		t.Run("patch/"+c.name, func(t *testing.T) {
			mux := serve(newFake())
			tpl := createTemplate(t, mux, "u1", "Push")
			w := do(t, mux, "u1", "POST", "/api/gym/templates/"+tpl.ID+"/exercises", map[string]any{"exercise_id": "ex_bench"})
			want(t, w, http.StatusCreated)
			te := decode[gym.TemplateExercise](t, w)
			w = do(t, mux, "u1", "PATCH", "/api/gym/template-exercises/"+te.ID, plannedWithUnit(map[string]any{"planned_weight": 62.5}, c.unit))
			wantPlannedUnitAnswer(t, w, c.ok, http.StatusOK)
		})
	}
}
