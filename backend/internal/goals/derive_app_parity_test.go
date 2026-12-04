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
		if got := DeriveGoals(tc.in); got != tc.want {
			t.Errorf("DeriveGoals(%+v) = %+v, app deriveTargets gives %+v", tc.in, got, tc.want)
		}
	}
}
