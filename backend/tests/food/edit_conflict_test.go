package foodtests

// PHASE4_ROWS.md row 25: PATCH /api/food/logs/{id} refuses an edit based on a
// version the row has moved on from, and writes nothing. Runs on Postgres when
// LUME_TEST_DATABASE_URL is set, else on the fake store.

import (
	"context"
	"fmt"
	"net/http"
	"os"
	"reflect"
	"testing"

	"lume/backend/internal/food"
)

func TestPatchLogVersion(t *testing.T) {
	ctx := context.Background()
	user := fmt.Sprintf("edit_conflict_%d", os.Getpid())
	var store food.Store = &fakeStore{}
	if os.Getenv("LUME_TEST_DATABASE_URL") != "" {
		pg, pool := daysPGStore(t)
		seedOwner(t, pool, user)
		store = pg
	}
	mux := newMux(store, nil)

	cases := []struct {
		name string
		body func(first, current string) map[string]any
		want int
	}{
		{"stale version", func(first, _ string) map[string]any {
			return map[string]any{"version": first, "calories": 300}
		}, http.StatusConflict},
		{"stale version moving the row to another meal", func(first, _ string) map[string]any {
			return map[string]any{"version": first, "meal_type": "dinner", "food_name": "Big oats"}
		}, http.StatusConflict},
		{"a version the row never had", func(_, _ string) map[string]any {
			return map[string]any{"version": "never", "calories": 300}
		}, http.StatusConflict},
		{"current version", func(_, current string) map[string]any {
			return map[string]any{"version": current, "calories": 300}
		}, http.StatusOK},
		{"no version", func(_, _ string) map[string]any {
			return map[string]any{"calories": 300}
		}, http.StatusOK},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			lunch := "lunch"
			created, err := store.CreateLog(ctx, food.Log{UserID: user, Date: "2026-11-30", MealType: &lunch, FoodName: "Oats", Calories: 200})
			if err != nil {
				t.Fatalf("create: %v", err)
			}
			protein := 20.0
			before, err := store.UpdateLog(ctx, created.ID, food.LogPatch{Protein: &protein})
			if err != nil {
				t.Fatalf("edit elsewhere: %v", err)
			}
			if created.Version == "" || before.Version == created.Version {
				t.Fatalf("version %q then %q, want a new one after a write", created.Version, before.Version)
			}

			rec := do(t, mux, http.MethodPatch, "/api/food/logs/"+created.ID, user, c.body(created.Version, before.Version))
			if rec.Code != c.want {
				t.Fatalf("PATCH = %d, want %d (body %s)", rec.Code, c.want, rec.Body.String())
			}
			after, err := store.GetLog(ctx, created.ID)
			if err != nil {
				t.Fatalf("read back: %v", err)
			}
			if c.want == http.StatusConflict {
				if !reflect.DeepEqual(after, before) {
					t.Fatalf("row changed by a refused edit: %+v, want %+v", after, before)
				}
				return
			}
			if after.Calories != 300 || after.Protein != protein || after.Version == before.Version {
				t.Fatalf("row after the edit = %+v", after)
			}
		})
	}
}
