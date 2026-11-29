package foodtests

// PHASE4_ROWS.md row 25: PATCH /api/food/logs/{id} refuses an edit based on a
// version the row has moved on from, or whose row is gone, and writes nothing. Runs on Postgres when
// LUME_TEST_DATABASE_URL is set, else on the fake store.

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"reflect"
	"strings"
	"testing"

	"lume/backend/internal/food"
)

// deletedMeanwhile deletes the row after the handler has found its owner.
type deletedMeanwhile struct{ food.Store }

func (s deletedMeanwhile) UpdateLog(ctx context.Context, id string, p food.LogPatch) (food.Log, error) {
	if err := s.DeleteLog(ctx, id); err != nil {
		return food.Log{}, err
	}
	return s.Store.UpdateLog(ctx, id, p)
}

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

func TestPatchDeletedLog(t *testing.T) {
	ctx := context.Background()
	owner := fmt.Sprintf("edit_deleted_a_%d", os.Getpid())
	other := fmt.Sprintf("edit_deleted_b_%d", os.Getpid())
	var store food.Store = &fakeStore{}
	if os.Getenv("LUME_TEST_DATABASE_URL") != "" {
		pg, pool := daysPGStore(t)
		seedOwner(t, pool, owner)
		seedOwner(t, pool, other)
		store = pg
	}
	deletedBefore := newMux(store, nil)
	deletedDuring := newMux(deletedMeanwhile{store}, nil)

	versioned := func(version string) map[string]any {
		return map[string]any{"version": version, "food_name": "Big oats", "calories": 300, "quantity": 50}
	}
	unversioned := func(string) map[string]any {
		return map[string]any{"food_name": "Big oats", "calories": 300, "quantity": 50}
	}
	cases := []struct {
		name   string
		user   string
		before bool
		body   func(version string) map[string]any
	}{
		{"deleted before the edit, with a version", owner, true, versioned},
		{"deleted before the edit, no version", owner, true, unversioned},
		{"deleted during the edit, with a version", owner, false, versioned},
		{"deleted during the edit, no version", owner, false, unversioned},
		{"another user's deleted food, with a version", other, true, versioned},
		{"another user's deleted food, no version", other, true, unversioned},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			lunch := "lunch"
			created, err := store.CreateLog(ctx, food.Log{UserID: owner, Date: "2026-11-30", MealType: &lunch, FoodName: "Oats", Calories: 200})
			if err != nil {
				t.Fatalf("create: %v", err)
			}
			mux := deletedDuring
			if c.before {
				mux = deletedBefore
				if err := store.DeleteLog(ctx, created.ID); err != nil {
					t.Fatalf("delete: %v", err)
				}
			}

			rec := do(t, mux, http.MethodPatch, "/api/food/logs/"+created.ID, c.user, c.body(created.Version))
			if rec.Code != http.StatusNotFound {
				t.Fatalf("PATCH = %d, want 404 (body %s)", rec.Code, rec.Body.String())
			}
			if want := `{"data":null,"error":"not found"}`; strings.TrimSpace(rec.Body.String()) != want {
				t.Fatalf("body = %s, want %s", rec.Body.String(), want)
			}
			for _, user := range []string{owner, other} {
				logs, err := store.ListLogs(ctx, user, nil, nil, nil)
				if err != nil || len(logs) != 0 {
					t.Fatalf("logs of %s = %+v, %v, want none", user, logs, err)
				}
			}
		})
	}
}

func TestPatchCreatedLogVersion(t *testing.T) {
	user := fmt.Sprintf("edit_created_%d", os.Getpid())
	var store food.Store = &fakeStore{}
	if os.Getenv("LUME_TEST_DATABASE_URL") != "" {
		pg, pool := daysPGStore(t)
		seedOwner(t, pool, user)
		store = pg
	}
	mux := newMux(store, nil)

	rec := do(t, mux, http.MethodPost, "/api/food/logs", user, map[string]any{
		"date": "2026-11-30", "meal_type": "lunch", "food_name": "Oats", "quantity": 80, "calories": 200,
	})
	var created struct{ Data food.Log }
	if err := json.Unmarshal(rec.Body.Bytes(), &created); err != nil || rec.Code != http.StatusCreated || created.Data.Version == "" {
		t.Fatalf("POST = %d %s (%v), want 201 with a version", rec.Code, rec.Body.String(), err)
	}

	cases := []struct {
		name     string
		calories float64
		want     int
	}{
		{"the version the create answered with", 300, http.StatusOK},
		{"the same version once it is older", 400, http.StatusConflict},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			rec := do(t, mux, http.MethodPatch, "/api/food/logs/"+created.Data.ID, user,
				map[string]any{"version": created.Data.Version, "calories": c.calories})
			if rec.Code != c.want {
				t.Fatalf("PATCH = %d, want %d (body %s)", rec.Code, c.want, rec.Body.String())
			}
			after, err := store.GetLog(context.Background(), created.Data.ID)
			if err != nil || after.Calories != 300 {
				t.Fatalf("row after the edit = %+v, %v, want 300 calories", after, err)
			}
		})
	}
}
