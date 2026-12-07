package goals

import "testing"

// TestDeriveGoalsMatchesApp cross-checks DeriveGoals against the app's
// src/lib/onboarding/deriveTargets.ts. The inputs are drawn with mulberry32
// seed 1280 (heights and weights rounded to 0.1) and every want row is the
// output of the app's deriveTargets for that input, copied as fixed numbers.
// Only the activity levels the app's ActivityLevel type has are used; Go's
// extra "active" level has no app counterpart.
func TestDeriveGoalsMatchesApp(t *testing.T) {
	cases := []struct {
		in   DeriveInput
		want DerivedGoals
	}{
		{DeriveInput{Age: 20, Sex: "male", Height: 145.3, Weight: 149.1, ActivityLevel: "sedentary", Goal: "eat_healthier"}, DerivedGoals{Calories: 2760, Protein: 268, Carbs: 249, Fat: 77, Fibre: 39}},
		{DeriveInput{Age: 62, Sex: "female", Height: 161.1, Weight: 66.2, ActivityLevel: "light", Goal: "muscle"}, DerivedGoals{Calories: 1900, Protein: 132, Carbs: 224, Fat: 53, Fibre: 27}},
		{DeriveInput{Age: 48, Sex: "other", Height: 141, Weight: 67.2, ActivityLevel: "moderate", Goal: "muscle"}, DerivedGoals{Calories: 2160, Protein: 134, Carbs: 271, Fat: 60, Fibre: 30}},
		{DeriveInput{Age: 67, Sex: "male", Height: 196.2, Weight: 128.3, ActivityLevel: "very_active", Goal: "lose"}, DerivedGoals{Calories: 3740, Protein: 231, Carbs: 470, Fat: 104, Fibre: 52}},
		{DeriveInput{Age: 13, Sex: "female", Height: 161.6, Weight: 133.9, ActivityLevel: "sedentary", Goal: "lose"}, DerivedGoals{Calories: 2150, Protein: 241, Carbs: 162, Fat: 60, Fibre: 30}},
		{DeriveInput{Age: 69, Sex: "other", Height: 145.2, Weight: 108.2, ActivityLevel: "light", Goal: "track"}, DerivedGoals{Calories: 2150, Protein: 195, Carbs: 208, Fat: 60, Fibre: 30}},
		{DeriveInput{Age: 29, Sex: "male", Height: 177.1, Weight: 77.3, ActivityLevel: "moderate", Goal: "eat_healthier"}, DerivedGoals{Calories: 2700, Protein: 139, Carbs: 367, Fat: 75, Fibre: 38}},
		{DeriveInput{Age: 47, Sex: "female", Height: 159.3, Weight: 45.5, ActivityLevel: "very_active", Goal: "lose"}, DerivedGoals{Calories: 1600, Protein: 82, Carbs: 219, Fat: 44, Fibre: 25}},
	}
	for _, tc := range cases {
		if got, err := DeriveGoals(tc.in); err != nil || got != tc.want {
			t.Errorf("DeriveGoals(%+v) = %+v, app deriveTargets gives %+v", tc.in, got, tc.want)
		}
	}
}

// TestDeriveGoalsMatchesAppTable pins six fixed cases (male and female, metric
// and imperial, the shared sedentary, light and moderate levels, and one at the
// calorie floor). src/lib/onboarding/deriveTargetsParity.test.ts holds the same
// cases and outputs for the app's deriveTargets, which takes cm and kg, so its
// imperial rows convert with the same factors this package uses.
func TestDeriveGoalsMatchesAppTable(t *testing.T) {
	cases := []struct {
		name string
		in   DeriveInput
		want DerivedGoals
	}{
		{"male metric sedentary lose", DeriveInput{Age: 35, Sex: "male", Height: 180, HeightUnit: "cm", Weight: 85, WeightUnit: "kg", ActivityLevel: "sedentary", Goal: "lose"}, DerivedGoals{Calories: 1770, Protein: 153, Carbs: 179, Fat: 49, Fibre: 25}},
		{"female metric moderate muscle", DeriveInput{Age: 28, Sex: "female", Height: 165, HeightUnit: "cm", Weight: 60, WeightUnit: "kg", ActivityLevel: "moderate", Goal: "muscle"}, DerivedGoals{Calories: 2310, Protein: 120, Carbs: 314, Fat: 64, Fibre: 32}},
		{"male imperial light eat_healthier", DeriveInput{Age: 40, Sex: "male", Height: 70, HeightUnit: "in", Weight: 180, WeightUnit: "lb", ActivityLevel: "light", Goal: "eat_healthier"}, DerivedGoals{Calories: 2380, Protein: 147, Carbs: 300, Fat: 66, Fibre: 33}},
		{"female imperial moderate track", DeriveInput{Age: 30, Sex: "female", Height: 64, HeightUnit: "in", Weight: 140, WeightUnit: "lb", ActivityLevel: "moderate", Goal: "track"}, DerivedGoals{Calories: 2080, Protein: 114, Carbs: 276, Fat: 58, Fibre: 29}},
		{"male metric light muscle", DeriveInput{Age: 50, Sex: "male", Height: 175, HeightUnit: "cm", Weight: 78, WeightUnit: "kg", ActivityLevel: "light", Goal: "muscle"}, DerivedGoals{Calories: 2490, Protein: 156, Carbs: 311, Fat: 69, Fibre: 35}},
		{"female at the calorie floor", DeriveInput{Age: 60, Sex: "female", Height: 150, HeightUnit: "cm", Weight: 45, WeightUnit: "kg", ActivityLevel: "sedentary", Goal: "lose"}, DerivedGoals{Calories: 1200, Protein: 81, Carbs: 145, Fat: 33, Fibre: 25}},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got, err := DeriveGoals(tc.in); err != nil || got != tc.want {
				t.Errorf("DeriveGoals(%+v) = %+v, want %+v", tc.in, got, tc.want)
			}
		})
	}
}

// TestDeriveGoalsMissingMeasurements: a blank age, height or weight derives no
// targets, never 0 g protein over the calorie floor. deriveTargets.test.ts holds
// the app's side.
func TestDeriveGoalsMissingMeasurements(t *testing.T) {
	full := DeriveInput{Age: 30, Sex: "male", Height: 180, Weight: 80, ActivityLevel: "moderate", Goal: "track"}
	for name, blank := range map[string]func(*DeriveInput){
		"age":    func(in *DeriveInput) { in.Age = 0 },
		"height": func(in *DeriveInput) { in.Height = 0 },
		"weight": func(in *DeriveInput) { in.Weight = 0 },
	} {
		t.Run(name, func(t *testing.T) {
			in := full
			blank(&in)
			if got, err := DeriveGoals(in); err != ErrMissingMeasurements || got != (DerivedGoals{}) {
				t.Errorf("DeriveGoals with blank %s = %+v, %v; want ErrMissingMeasurements", name, got, err)
			}
		})
	}
	if _, err := DeriveGoals(full); err != nil {
		t.Errorf("DeriveGoals with every measurement: %v", err)
	}
}
