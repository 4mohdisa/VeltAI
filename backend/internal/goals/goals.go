// Package goals implements onboarding (with TDEE goal derivation), goal
// targets, and body-weight tracking.
package goals

import (
	"context"
	"fmt"
	"math"
	"net/http"
	"slices"
	"strings"
	"time"
	"unicode/utf8"

	"lume/backend/internal/auth"
	"lume/backend/internal/cuisine"
	"lume/backend/internal/energy"
	"lume/backend/internal/httpx"
)

type Onboarding struct {
	ID            string    `json:"id,omitzero"`
	UserID        string    `json:"user_id,omitzero"`
	Completed     bool      `json:"completed"`
	Age           *int      `json:"age"`
	Sex           *string   `json:"sex"`
	Height        *float64  `json:"height"`
	HeightUnit    *string   `json:"height_unit"`
	Weight        *float64  `json:"weight"`
	WeightUnit    *string   `json:"weight_unit"`
	ActivityLevel *string   `json:"activity_level"`
	Goal          *string   `json:"goal"`
	BodyType      *string   `json:"body_type"`
	CreatedAt     time.Time `json:"created_at,omitzero"`
}

type Goals struct {
	ID            string    `json:"id"`
	UserID        string    `json:"user_id"`
	CalorieTarget *float64  `json:"calorie_target"`
	ProteinTarget *float64  `json:"protein_target"`
	CarbTarget    *float64  `json:"carb_target"`
	FatTarget     *float64  `json:"fat_target"`
	FibreTarget   *float64  `json:"fibre_target"`
	WeightGoal    *string   `json:"weight_goal"`
	TargetWeight  *float64  `json:"target_weight"`
	WeightUnit    *string   `json:"weight_unit"`
	ActivityLevel *string   `json:"activity_level"`
	Source        *string   `json:"source"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

type BodyWeight struct {
	ID        string    `json:"id"`
	UserID    string    `json:"user_id"`
	Date      string    `json:"date"`
	Weight    float64   `json:"weight"`
	Unit      string    `json:"unit"`
	Notes     *string   `json:"notes"`
	CreatedAt time.Time `json:"created_at"`
}

// OnboardingCompletion is the validated input to CompleteOnboarding: onboarding
// answers plus optional cuisine/dietary preferences, all committed atomically.
type OnboardingCompletion struct {
	UserID              string
	Age                 int
	Sex                 string
	Height, Weight      float64
	HeightUnit          string
	WeightUnit          string
	ActivityLevel, Goal string
	BodyType            string
	Cuisines            []string
	DietaryRequirements []string
	// Optional user overrides; nil means "use the derived value".
	TargetWeight  *float64
	CalorieTarget *int
}

// bodyTypeGoalSuggestion maps a body_type to the goal it nudges toward; the
// empty key (no body_type) yields "".
// Safety band for a daily calorie target (guideline 1.4.1). The client clamps
// to the same band (src/lib/settings/store.ts clampCalories).
const (
	calorieTargetMin = 1200
	calorieTargetMax = 10000
)

var bodyTypeGoalSuggestion = map[string]string{
	"skinny":     "Build muscle",
	"skinny_fat": "Body recomp",
	"average":    "Eat healthier",
	"overweight": "Lose weight",
	"muscular":   "Track nutrition",
}

// Store methods return (nil, nil) when a row doesn't exist.
type Store interface {
	GetOnboarding(ctx context.Context, userID string) (*Onboarding, error)
	// CompleteOnboarding upserts onboarding+derived goals+cuisine prefs, seeds
	// saved_foods from the cuisine library, and primes ai_user_brain, all in
	// one transaction: either everything lands or nothing does.
	CompleteOnboarding(ctx context.Context, in OnboardingCompletion) (*Onboarding, *Goals, error)
	GetGoals(ctx context.Context, userID string) (*Goals, error)
	UpsertGoals(ctx context.Context, g *Goals) (*Goals, error)
	ListBodyWeight(ctx context.Context, userID string) ([]BodyWeight, error)
	CreateBodyWeight(ctx context.Context, bw *BodyWeight) (*BodyWeight, error)
	GetBodyWeight(ctx context.Context, id string) (*BodyWeight, error)
	DeleteBodyWeight(ctx context.Context, id string) error
	// GetFoodPreferences returns the user's cuisine and dietary preferences;
	// (nil, nil) when the user has no row yet.
	GetFoodPreferences(ctx context.Context, userID string) (*FoodPreferences, error)
	// UpdateFoodPreferences writes only the user_cuisine_preferences row. A nil
	// field keeps its stored value. It never touches onboarding, goals or
	// saved_foods.
	UpdateFoodPreferences(ctx context.Context, userID string, cuisines, dietary []string) (*FoodPreferences, error)
}

// FoodPreferences is the user's cuisine and dietary selection, editable from
// Profile without re-running onboarding.
type FoodPreferences struct {
	Cuisines            []string `json:"cuisines"`
	DietaryRequirements []string `json:"dietary_requirements"`
}

// validDietary is every dietary value the app offers. Only some are acted on
// server-side (dietaryColumn); the rest are stored for later use.
var validDietary = map[string]bool{
	"halal": true, "vegetarian": true, "vegan": true, "gluten_free": true, "dairy_free": true, "none": true,
}

func Register(mux *http.ServeMux, s Store) {
	h := &handler{s: s}
	mux.HandleFunc("GET /api/onboarding", h.getOnboarding)
	mux.HandleFunc("POST /api/onboarding", h.postOnboarding)
	mux.HandleFunc("GET /api/goals", h.getGoals)
	mux.HandleFunc("PUT /api/goals", h.putGoals)
	mux.HandleFunc("GET /api/body-weight", h.listBodyWeight)
	mux.HandleFunc("POST /api/body-weight", h.postBodyWeight)
	mux.HandleFunc("DELETE /api/body-weight/{id}", h.deleteBodyWeight)
	mux.HandleFunc("GET /api/onboarding/preferences", h.getFoodPreferences)
	mux.HandleFunc("PATCH /api/onboarding/preferences", h.patchFoodPreferences)
}

func (h *handler) getFoodPreferences(w http.ResponseWriter, r *http.Request) {
	uid := auth.UserID(r.Context())
	if uid == "" {
		httpx.Error(w, http.StatusUnauthorized, "missing bearer token")
		return
	}
	p, err := h.s.GetFoodPreferences(r.Context(), uid)
	if err != nil {
		httpx.Error(w, http.StatusInternalServerError, "failed to load preferences")
		return
	}
	if p == nil {
		p = &FoodPreferences{Cuisines: []string{}, DietaryRequirements: []string{}}
	}
	httpx.JSON(w, http.StatusOK, p)
}

type foodPreferencesReq struct {
	Cuisines            []string `json:"cuisines"`
	DietaryRequirements []string `json:"dietary_requirements"`
}

func (h *handler) patchFoodPreferences(w http.ResponseWriter, r *http.Request) {
	uid := auth.UserID(r.Context())
	if uid == "" {
		httpx.Error(w, http.StatusUnauthorized, "missing bearer token")
		return
	}
	var req foodPreferencesReq
	if err := httpx.Decode(r, &req); err != nil {
		httpx.Error(w, http.StatusBadRequest, err.Error())
		return
	}
	for _, c := range req.Cuisines {
		if _, ok := cuisine.Library[c]; !ok {
			httpx.Error(w, http.StatusBadRequest, "unknown cuisine: "+c)
			return
		}
	}
	for _, d := range req.DietaryRequirements {
		if !validDietary[d] {
			httpx.Error(w, http.StatusBadRequest, "unknown dietary requirement: "+d)
			return
		}
	}
	p, err := h.s.UpdateFoodPreferences(r.Context(), uid, req.Cuisines, req.DietaryRequirements)
	if err != nil {
		httpx.Error(w, http.StatusInternalServerError, "failed to save preferences")
		return
	}
	httpx.JSON(w, http.StatusOK, p)
}

type handler struct{ s Store }

func (h *handler) getOnboarding(w http.ResponseWriter, r *http.Request) {
	ob, err := h.s.GetOnboarding(r.Context(), auth.UserID(r.Context()))
	if err != nil {
		httpx.Error(w, http.StatusInternalServerError, "failed to load onboarding")
		return
	}
	if ob == nil {
		ob = &Onboarding{Completed: false}
	}
	httpx.JSON(w, http.StatusOK, ob)
}

type onboardingReq struct {
	Age           *int     `json:"age"`
	Sex           *string  `json:"sex"`
	Height        *float64 `json:"height"`
	HeightUnit    *string  `json:"height_unit"`
	Weight        *float64 `json:"weight"`
	WeightUnit    *string  `json:"weight_unit"`
	ActivityLevel *string  `json:"activity_level"`
	Goal          *string  `json:"goal"`
	BodyType      *string  `json:"body_type"`
	// The user's own overrides, collected during onboarding. Both were rendered
	// as inputs, stored client-side and then silently dropped: they were never
	// in the POST body, so "Adjust manually" changed a number on screen that
	// nothing ever read, and the target-weight field was pure decoration.
	TargetWeight        *float64 `json:"target_weight"`
	CalorieTarget       *int     `json:"calorie_target"`
	Cuisines            []string `json:"cuisines"`
	DietaryRequirements []string `json:"dietary_requirements"`
}

func (h *handler) postOnboarding(w http.ResponseWriter, r *http.Request) {
	uid := auth.UserID(r.Context())
	var req onboardingReq
	if err := httpx.Decode(r, &req); err != nil {
		httpx.Error(w, http.StatusBadRequest, err.Error())
		return
	}
	var missing []string
	if req.Age == nil {
		missing = append(missing, "age")
	}
	if req.Sex == nil {
		missing = append(missing, "sex")
	}
	if req.Height == nil {
		missing = append(missing, "height")
	}
	if req.Weight == nil {
		missing = append(missing, "weight")
	}
	if req.ActivityLevel == nil {
		missing = append(missing, "activity_level")
	}
	if req.Goal == nil {
		missing = append(missing, "goal")
	}
	if len(missing) > 0 {
		httpx.Error(w, http.StatusBadRequest, "missing required fields: "+strings.Join(missing, ", "))
		return
	}
	if *req.Age <= 0 || *req.Height <= 0 || *req.Weight <= 0 {
		httpx.Error(w, http.StatusBadRequest, "age, height, and weight must be positive")
		return
	}
	// Height and weight feed Mifflin–St Jeor directly, so they are bounded to
	// physically plausible humans and REJECTED rather than defaulted. Nothing
	// in this chain may substitute a population median: that invents body data
	// and presents the resulting target as the user's own (decided 2026-08-08).
	// Bounds are canonical cm/kg and mirror the client's inline validation.
	// Units are optional (omitted means cm and kg), but a unit that is sent picks the
	// conversion, so an unknown one is refused rather than read as metric.
	if !unitIs(req.HeightUnit, "", "cm", "in") {
		httpx.Error(w, http.StatusBadRequest, "height_unit must be cm or in")
		return
	}
	if !unitIs(req.WeightUnit, "", "kg", "lb") {
		httpx.Error(w, http.StatusBadRequest, "weight_unit must be kg or lb")
		return
	}
	heightCm := *req.Height
	if strv(req.HeightUnit) == "in" {
		heightCm *= energy.InchToCm
	}
	if heightCm < 100 || heightCm > 250 {
		httpx.Error(w, http.StatusBadRequest, "height must be between 100 and 250 cm")
		return
	}
	weightKg := *req.Weight
	if strv(req.WeightUnit) == "lb" {
		weightKg *= energy.LbToKg
	}
	if weightKg < minBodyWeightKg || weightKg > maxBodyWeightKg {
		httpx.Error(w, http.StatusBadRequest, bodyWeightBandMessage)
		return
	}
	// The age gate is 13+ (matching the client's onboarding gate) — pre-audit
	// the server accepted any positive age, so the client gate was decorative
	// (audit 2026-08-06).
	if *req.Age < 13 || *req.Age > 120 {
		httpx.Error(w, http.StatusBadRequest, "age must be between 13 and 120")
		return
	}
	// A manual calorie override still has to sit inside the 1.4.1 safety band —
	// the same sex-aware band PUT /api/goals enforces. Never persist an unsafe
	// target just because the client sent one.
	if req.CalorieTarget != nil {
		minCal := calorieFloor(strv(req.Sex))
		if float64(*req.CalorieTarget) < minCal || *req.CalorieTarget > calorieTargetMax {
			httpx.Error(w, http.StatusBadRequest,
				fmt.Sprintf("calorie_target must be between %.0f and %d", minCal, calorieTargetMax))
			return
		}
	}
	if req.TargetWeight != nil && *req.TargetWeight <= 0 {
		httpx.Error(w, http.StatusBadRequest, "target_weight must be positive")
		return
	}

	// body_type is optional; when present it must be a known value.
	bodyType := strv(req.BodyType)
	if bodyType != "" {
		if _, ok := bodyTypeGoalSuggestion[bodyType]; !ok {
			httpx.Error(w, http.StatusBadRequest, "body_type must be one of skinny, skinny_fat, average, overweight, muscular")
			return
		}
	}

	saved, _, err := h.s.CompleteOnboarding(r.Context(), OnboardingCompletion{
		UserID:              uid,
		Age:                 *req.Age,
		Sex:                 *req.Sex,
		Height:              *req.Height,
		HeightUnit:          strv(req.HeightUnit),
		Weight:              *req.Weight,
		WeightUnit:          strv(req.WeightUnit),
		ActivityLevel:       *req.ActivityLevel,
		Goal:                *req.Goal,
		BodyType:            bodyType,
		Cuisines:            req.Cuisines,
		DietaryRequirements: req.DietaryRequirements,
		TargetWeight:        req.TargetWeight,
		CalorieTarget:       req.CalorieTarget,
	})
	if err != nil {
		httpx.Error(w, http.StatusInternalServerError, "failed to save onboarding")
		return
	}
	// Wrap the onboarding row with the derived goal suggestion (empty when no
	// body_type was supplied).
	httpx.JSON(w, http.StatusOK, struct {
		*Onboarding
		BodyTypeGoalSuggestion string `json:"body_type_goal_suggestion"`
	}{saved, bodyTypeGoalSuggestion[bodyType]})
}

func (h *handler) getGoals(w http.ResponseWriter, r *http.Request) {
	g, err := h.s.GetGoals(r.Context(), auth.UserID(r.Context()))
	if err != nil {
		httpx.Error(w, http.StatusInternalServerError, "failed to load goals")
		return
	}
	if g == nil {
		httpx.Error(w, http.StatusNotFound, "no goals set")
		return
	}
	httpx.JSON(w, http.StatusOK, g)
}

type goalsReq struct {
	CalorieTarget *float64 `json:"calorie_target"`
	ProteinTarget *float64 `json:"protein_target"`
	CarbTarget    *float64 `json:"carb_target"`
	FatTarget     *float64 `json:"fat_target"`
	FibreTarget   *float64 `json:"fibre_target"`
	WeightGoal    *string  `json:"weight_goal"`
	TargetWeight  *float64 `json:"target_weight"`
	WeightUnit    *string  `json:"weight_unit"`
	ActivityLevel *string  `json:"activity_level"`
	Source        *string  `json:"source"`
}

func (h *handler) putGoals(w http.ResponseWriter, r *http.Request) {
	uid := auth.UserID(r.Context())
	var req goalsReq
	if err := httpx.Decode(r, &req); err != nil {
		httpx.Error(w, http.StatusBadRequest, err.Error())
		return
	}
	cur, err := h.s.GetGoals(r.Context(), uid)
	if err != nil {
		httpx.Error(w, http.StatusInternalServerError, "failed to load goals")
		return
	}
	g := &Goals{UserID: uid}
	if cur != nil {
		*g = *cur
	}
	if req.CalorieTarget != nil {
		// Calorie safety (guideline 1.4.1): never persist a starvation-level or
		// absurd daily target. The floor is sex-aware, matching the derived
		// target's calorieFloor — pre-audit this was a flat 1200, so a male
		// user could hand-persist 1200, below the app's own claimed 1500 male
		// minimum (audit 2026-08-06). Unknown sex keeps the permissive 1200.
		minCal := float64(calorieTargetMin)
		if ob, oerr := h.s.GetOnboarding(r.Context(), uid); oerr == nil && ob != nil && ob.Sex != nil {
			minCal = calorieFloor(*ob.Sex)
		}
		if *req.CalorieTarget < minCal || *req.CalorieTarget > calorieTargetMax {
			httpx.Error(w, http.StatusBadRequest,
				fmt.Sprintf("calorie_target must be between %.0f and %d", minCal, calorieTargetMax))
			return
		}
		g.CalorieTarget = req.CalorieTarget
	}
	// Macro targets share the logged-item bounds: negative or absurd values
	// silently corrupt every downstream ring/percentage (audit 2026-08-06).
	for _, m := range []struct {
		name string
		v    *float64
	}{
		{"protein_target", req.ProteinTarget},
		{"carb_target", req.CarbTarget},
		{"fat_target", req.FatTarget},
		{"fibre_target", req.FibreTarget},
	} {
		if m.v != nil && (*m.v < 0 || *m.v > 2000) {
			httpx.Error(w, http.StatusBadRequest, m.name+" must be between 0 and 2000")
			return
		}
	}
	if req.TargetWeight != nil && (*req.TargetWeight <= 0 || *req.TargetWeight > 1000) {
		httpx.Error(w, http.StatusBadRequest, "target_weight is out of range")
		return
	}
	if !unitIs(req.WeightUnit, "kg", "lb") {
		httpx.Error(w, http.StatusBadRequest, "weight_unit must be kg or lb")
		return
	}
	if req.ProteinTarget != nil {
		g.ProteinTarget = req.ProteinTarget
	}
	if req.CarbTarget != nil {
		g.CarbTarget = req.CarbTarget
	}
	if req.FatTarget != nil {
		g.FatTarget = req.FatTarget
	}
	if req.FibreTarget != nil {
		g.FibreTarget = req.FibreTarget
	}
	if req.WeightGoal != nil {
		g.WeightGoal = req.WeightGoal
	}
	if req.TargetWeight != nil {
		g.TargetWeight = req.TargetWeight
	}
	if req.WeightUnit != nil {
		g.WeightUnit = req.WeightUnit
	}
	if req.ActivityLevel != nil {
		g.ActivityLevel = req.ActivityLevel
	}
	src := "manual"
	if req.Source != nil {
		src = *req.Source
	}
	g.Source = &src

	saved, err := h.s.UpsertGoals(r.Context(), g)
	if err != nil {
		httpx.Error(w, http.StatusInternalServerError, "failed to save goals")
		return
	}
	httpx.JSON(w, http.StatusOK, saved)
}

func (h *handler) listBodyWeight(w http.ResponseWriter, r *http.Request) {
	entries, err := h.s.ListBodyWeight(r.Context(), auth.UserID(r.Context()))
	if err != nil {
		httpx.Error(w, http.StatusInternalServerError, "failed to load body weight")
		return
	}
	if entries == nil {
		entries = []BodyWeight{}
	}
	httpx.JSON(w, http.StatusOK, entries)
}

// The accepted body weight band, the same one the app applies to a typed weight
// (src/lib/onboarding/bodyWeight.ts), and the longest note the app lets a weigh-in carry.
const (
	minBodyWeightKg       = 30.0
	maxBodyWeightKg       = 300.0
	bodyWeightBandMessage = "weight must be between 30 and 300 kg"
	maxWeighInNoteLen     = 140
)

// isWeighInWeight reports whether a weigh-in, in the unit it was typed, is inside
// the band. It is read as kg to one decimal, as the app reads it, so a weight the
// app accepts at the edge of the band is not refused here.
func isWeighInWeight(weight float64, unit string) bool {
	kg := weight
	if unit == "lb" {
		kg *= energy.LbToKg
	}
	kg = math.Round(kg*10) / 10
	return kg >= minBodyWeightKg && kg <= maxBodyWeightKg
}

type bodyWeightReq struct {
	Date   *string  `json:"date"`
	Weight *float64 `json:"weight"`
	Unit   *string  `json:"unit"`
	Notes  *string  `json:"notes"`
}

func (h *handler) postBodyWeight(w http.ResponseWriter, r *http.Request) {
	uid := auth.UserID(r.Context())
	var req bodyWeightReq
	if err := httpx.Decode(r, &req); err != nil {
		httpx.Error(w, http.StatusBadRequest, err.Error())
		return
	}
	if req.Date == nil || *req.Date == "" {
		httpx.Error(w, http.StatusBadRequest, "date is required")
		return
	}
	if _, err := time.Parse("2006-01-02", *req.Date); err != nil {
		httpx.Error(w, http.StatusBadRequest, "date must be YYYY-MM-DD")
		return
	}
	unit := "kg"
	if req.Unit != nil && *req.Unit != "" {
		if *req.Unit != "kg" && *req.Unit != "lb" {
			httpx.Error(w, http.StatusBadRequest, "unit must be kg or lb")
			return
		}
		unit = *req.Unit
	}
	if req.Weight == nil || !isWeighInWeight(*req.Weight, unit) {
		httpx.Error(w, http.StatusBadRequest, bodyWeightBandMessage)
		return
	}
	if req.Notes != nil && utf8.RuneCountInString(*req.Notes) > maxWeighInNoteLen {
		httpx.Error(w, http.StatusBadRequest, fmt.Sprintf("notes must be %d characters or fewer", maxWeighInNoteLen))
		return
	}
	saved, err := h.s.CreateBodyWeight(r.Context(), &BodyWeight{
		UserID: uid,
		Date:   *req.Date,
		Weight: *req.Weight,
		Unit:   unit,
		Notes:  req.Notes,
	})
	if err != nil {
		httpx.Error(w, http.StatusInternalServerError, "failed to save body weight")
		return
	}
	httpx.JSON(w, http.StatusCreated, saved)
}

func (h *handler) deleteBodyWeight(w http.ResponseWriter, r *http.Request) {
	uid := auth.UserID(r.Context())
	bw, err := h.s.GetBodyWeight(r.Context(), r.PathValue("id"))
	if err != nil {
		httpx.Error(w, http.StatusInternalServerError, "failed to load body weight")
		return
	}
	if bw == nil {
		httpx.Error(w, http.StatusNotFound, "body weight entry not found")
		return
	}
	if bw.UserID != uid {
		httpx.Error(w, http.StatusForbidden, "forbidden")
		return
	}
	if err := h.s.DeleteBodyWeight(r.Context(), bw.ID); err != nil {
		httpx.Error(w, http.StatusInternalServerError, "failed to delete body weight")
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]bool{"deleted": true})
}

// unitIs reports whether an optional unit is absent or one of the allowed values.
func unitIs(u *string, allowed ...string) bool {
	return u == nil || slices.Contains(allowed, *u)
}

func strv(p *string) string {
	if p == nil {
		return ""
	}
	return *p
}

func fptr(n int) *float64 {
	f := float64(n)
	return &f
}
