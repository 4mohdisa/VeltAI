package foodtests

// Row 31, round 1399: the server's per-entry bounds match the app's, through the
// numbers both sides read from tests/fixtures/entry_limits.json (the Jest twin is
// src/__tests__/entryLimitsFixture.test.ts).

import (
	"encoding/json"
	"os"
	"testing"

	"lume/backend/internal/food"
)

func TestEntryLimitsMatchFixture(t *testing.T) {
	b, err := os.ReadFile("../fixtures/entry_limits.json")
	if err != nil {
		t.Fatal(err)
	}
	var want struct {
		Min      float64 `json:"min"`
		Calories float64 `json:"calories"`
		MacroG   float64 `json:"macro_g"`
		Grams    float64 `json:"grams"`
	}
	if err := json.Unmarshal(b, &want); err != nil {
		t.Fatal(err)
	}
	if food.MaxItemCalories != want.Calories || food.MaxItemMacroG != want.MacroG || food.MaxItemGrams != want.Grams {
		t.Errorf("caps = %v kcal, %v g macro, %v g; fixture %+v", food.MaxItemCalories, food.MaxItemMacroG, food.MaxItemGrams, want)
	}
	m, under := want.Min, want.Min-0.01
	if msg := food.ValidateItemValues(m, m, m, m, m, "quantity", &m); msg != "" {
		t.Errorf("all at the floor refused: %s", msg)
	}
	for i, vals := range [][6]float64{
		{under, m, m, m, m, m}, {m, under, m, m, m, m}, {m, m, under, m, m, m},
		{m, m, m, under, m, m}, {m, m, m, m, under, m}, {m, m, m, m, m, under},
	} {
		if msg := food.ValidateItemValues(vals[0], vals[1], vals[2], vals[3], vals[4], "quantity", &vals[5]); msg == "" {
			t.Errorf("field %d just under the floor was accepted", i)
		}
	}
}
