package goals

import (
	"errors"
	"math"

	"lume/backend/internal/energy"
)

// DeriveInput are the onboarding answers the derivation runs on. Height/weight
// arrive in the user's units; "in" and "lb" are converted, anything else is
// treated as cm/kg.
type DeriveInput struct {
	Age           int
	Sex           string
	Height        float64
	HeightUnit    string
	Weight        float64
	WeightUnit    string
	ActivityLevel string
	Goal          string
	// CalorieTarget is the user's adjusted target, already inside the safety
	// band. When set, the macros are split from it instead of the derived value.
	CalorieTarget *int
}

type DerivedGoals struct {
	Calories int
	Protein  int
	Carbs    int
	Fat      int
	Fibre    int
}

// calorieFloor is the safety floor on the DERIVED target (App Store guideline
// 1.4.1 — the app must not recommend an unsafe intake). It was a flat 1,200 for
// everyone, so a small, older, sedentary male on a "lose" goal was recommended
// 1,200 kcal/day; the widely-cited minimum for men is 1,500. "other" takes the
// midpoint, matching how the BMR offset below already handles "other".
// Mirrored by calorieFloor() in src/lib/onboarding/deriveTargets.ts — the two
// derivations must agree exactly, so change both.
func calorieFloor(sex string) float64 {
	switch sex {
	case "male":
		return 1500
	case "female":
		return 1200
	default:
		// Unspecified takes the HIGHER floor, not a midpoint: under guideline
		// 1.4.1 declining to answer must not buy a more permissive safety
		// limit. Decided 2026-08-08, see DECISIONS.md.
		return 1500
	}
}

var activityFactors = map[string]float64{
	"sedentary":   1.2,
	"light":       1.375,
	"moderate":    1.55,
	"active":      1.725,
	"very_active": 1.9,
}

// ErrMissingMeasurements is DeriveGoals' answer when age, height or weight is
// blank: a blank weight derived 0 g protein and a blank body the calorie floor.
var ErrMissingMeasurements = errors.New("goals: missing measurements")

// DeriveGoals mirrors src/lib/onboarding/deriveTargets.ts exactly (the ONE
// client-side formula; src/lib/goals/derive.ts is only a thin adapter over
// it — the audit of 2026-08-06 fixed this comment, which named the adapter
// as the mirror): Mifflin–St Jeor BMR,
// activity factor, goal adjustment, macro split. Frozen formula — keep in sync
// with the app. Blank measurements return ErrMissingMeasurements, as the app's
// deriveTargets returns null.
func DeriveGoals(in DeriveInput) (DerivedGoals, error) {
	if in.Age <= 0 || in.Height <= 0 || in.Weight <= 0 {
		return DerivedGoals{}, ErrMissingMeasurements
	}
	heightCm := in.Height
	if in.HeightUnit == "in" {
		heightCm *= energy.InchToCm
	}
	weightKg := in.Weight
	if in.WeightUnit == "lb" {
		weightKg *= energy.LbToKg
	}

	bmr := 10*weightKg + 6.25*heightCm - 5*float64(in.Age)
	switch in.Sex {
	case "male":
		bmr += 5
	case "female":
		bmr -= 161
	default:
		bmr -= 78
	}

	factor, ok := activityFactors[in.ActivityLevel]
	if !ok {
		factor = 1.2 // ponytail: unknown level treated as sedentary
	}
	tdee := bmr * factor

	var adj float64
	switch in.Goal {
	case "lose":
		adj = -400
	case "muscle":
		adj = 250
	}

	calories := math.Max(calorieFloor(in.Sex), math.Round((tdee+adj)/10)*10)
	if in.CalorieTarget != nil {
		calories = float64(*in.CalorieTarget)
	}
	perKg := 1.8
	if in.Goal == "muscle" {
		perKg = 2.0
	}
	protein := math.Round(weightKg * perKg)
	fat := math.Round(calories * 0.25 / 9)
	carbs := math.Max(0, math.Round((calories-protein*4-fat*9)/4))
	fibre := math.Max(25, math.Round(calories/1000*14))

	return DerivedGoals{
		Calories: int(calories),
		Protein:  int(protein),
		Carbs:    int(carbs),
		Fat:      int(fat),
		Fibre:    int(fibre),
	}, nil
}
