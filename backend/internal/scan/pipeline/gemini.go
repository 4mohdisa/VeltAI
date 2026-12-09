package pipeline

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"net/http"
	"strings"
	"time"

	"lume/backend/internal/config"
)

// ErrUnavailable is returned when no Gemini API key is configured.
var ErrUnavailable = errors.New("scan pipeline: gemini unavailable")

// Gemini is the structured (geometry-constrained) vision client for pass 3 and
// the nutrition-label reader. Base and HTTP are exported for tests.
type Gemini struct {
	Base  string
	HTTP  *http.Client
	key   string
	model string
}

// NewGemini returns a structured-pipeline Gemini client on
// config.GeminiScanModel; an empty key makes the calls fail with ErrUnavailable.
func NewGemini(apiKey string) *Gemini {
	return &Gemini{
		Base:  "https://generativelanguage.googleapis.com",
		HTTP:  &http.Client{Timeout: 30 * time.Second},
		key:   apiKey,
		model: config.GeminiScanModel(),
	}
}

// newTestGemini injects a fake server (key is unexported, so tests can't set it).
func newTestGemini(base string) *Gemini {
	g := NewGemini("test")
	g.Base, g.HTTP = base, http.DefaultClient
	return g
}

// Key reports whether an API key is configured (label handler uses it to 503).
func (g *Gemini) Configured() bool { return g.key != "" }

const identifyInstructions = `For each region return a JSON array of objects with keys: region_id (int), food_name (string), food_category (string), density_gcm3 (number), estimated_weight_g (number), calories_per_100g (number), protein_per_100g (number), carbs_per_100g (number), fat_per_100g (number), confidence (number 0-100), reasoning (string max 15 words). Return ONLY a valid JSON array, no other text.`

const labelPrompt = `This is a nutrition facts label. Extract: {food_name (string or null), serving_size_g (number), calories_per_serving (number or null), protein_g (number or null), carbs_g (number or null), fat_g (number or null), fibre_g (number or null), confidence (number 0-100)}. Use null for a figure the label does not show or that cannot be read; use 0 only when the label prints 0. Return ONLY valid JSON.`

// aiFood mirrors one object of the Gemini JSON array (pass 3).
type aiFood struct {
	RegionID         int     `json:"region_id"`
	FoodName         string  `json:"food_name"`
	FoodCategory     string  `json:"food_category"`
	DensityGcm3      float64 `json:"density_gcm3"`
	EstimatedWeightG float64 `json:"estimated_weight_g"`
	CaloriesPer100g  float64 `json:"calories_per_100g"`
	ProteinPer100g   float64 `json:"protein_per_100g"`
	CarbsPer100g     float64 `json:"carbs_per_100g"`
	FatPer100g       float64 `json:"fat_per_100g"`
	FibrePer100g     float64 `json:"fibre_per_100g"`
	Confidence       float64 `json:"confidence"`
	Reasoning        string  `json:"reasoning"`
}

// aiLabel mirrors the per-serving nutrition-label JSON (null food_name unmarshals to "").
// A figure that is null or left out stays nil: not read, which is not 0.
type aiLabel struct {
	FoodName           string   `json:"food_name"`
	ServingSizeG       float64  `json:"serving_size_g"`
	CaloriesPerServing *float64 `json:"calories_per_serving"`
	ProteinG           *float64 `json:"protein_g"`
	CarbsG             *float64 `json:"carbs_g"`
	FatG               *float64 `json:"fat_g"`
	FibreG             *float64 `json:"fibre_g"`
	Confidence         float64  `json:"confidence"`
}

// Model output is UNTRUSTED input: a prompt-injected or hallucinating model can
// return NaN, 1e300, negative macros or a megabyte-long food name, and these
// values flow straight into food_logs. Every field is clamped to a physical
// range and every string capped before it leaves this file.
const (
	maxWeightG        = 20000 // 20kg on one plate is already absurd
	maxCaloriesPer100 = 2000  // pure fat is ~900 kcal/100g
	maxGramsPer100    = 100   // a macro cannot exceed 100g per 100g
	maxDensityGcm3    = 25    // denser than any food (osmium is 22.6)
	maxServingG       = 100000
	maxFoodNameRunes  = 200
	maxCategoryRunes  = 100
	maxReasoningRunes = 2000
)

// clampNum maps NaN and negatives to 0 and +Inf/oversize to max, so no model
// number can reach the database outside [0, max].
func clampNum(v, max float64) float64 {
	if math.IsNaN(v) || v < 0 {
		return 0
	}
	if v > max { // also catches +Inf
		return max
	}
	return v
}

// clampRead is clampNum of a figure the model read, times factor; a figure it
// did not read (nil) stays nil, so it is never reported as 0.
func clampRead(v *float64, factor, max float64) *float64 {
	if v == nil {
		return nil
	}
	clamped := clampNum(*v*factor, max)
	return &clamped
}

// clampConfidence is the 0-100 confidence, NaN-safe.
func clampConfidence(v float64) int {
	return int(math.Round(clampNum(v, 100)))
}

// truncRunes caps a model string at n RUNES (not bytes), never splitting a
// multi-byte character.
func truncRunes(s string, n int) string {
	r := []rune(s)
	if len(r) <= n {
		return s
	}
	return string(r[:n])
}

// IdentifyFoods is pass 3 — structured, geometry-constrained identification.
// mimeType is the image's content type (jpeg/png/webp/heic); empty/unknown
// falls back to image/jpeg.
func (g *Gemini) IdentifyFoods(ctx context.Context, imageBytes []byte, geo GeometryResult, mimeType string) ([]FoodEstimate, error) {
	if g.key == "" {
		return nil, ErrUnavailable
	}
	prompt := buildIdentifyPrompt(geo)
	// Phase 13 E3: per-user learned context (cuisines, frequent foods, identity
	// corrections, portion tendencies) prepends to the identification prompt.
	// Carried on the ctx so the FoodIdentifier interface stays unchanged.
	if uc := UserContextFrom(ctx); uc != "" {
		prompt = uc + "\n\n" + prompt
	}

	// Parse errors get one retry (2 attempts total); HTTP errors propagate.
	for attempt := 0; attempt < 2; attempt++ {
		text, err := g.generate(ctx, prompt, imageBytes, mimeType)
		if err != nil {
			return nil, err
		}
		var raw []aiFood
		if json.Unmarshal([]byte(stripFence(text)), &raw) == nil {
			out := make([]FoodEstimate, len(raw))
			for i, f := range raw {
				out[i] = FoodEstimate{
					RegionID:        f.RegionID,
					FoodName:        truncRunes(f.FoodName, maxFoodNameRunes),
					FoodCategory:    truncRunes(f.FoodCategory, maxCategoryRunes),
					WeightG:         clampNum(f.EstimatedWeightG, maxWeightG),
					Confidence:      clampConfidence(f.Confidence),
					DensityUsed:     clampNum(f.DensityGcm3, maxDensityGcm3),
					MacroSource:     "ai_estimate",
					CaloriesPer100g: clampNum(f.CaloriesPer100g, maxCaloriesPer100),
					ProteinPer100g:  clampNum(f.ProteinPer100g, maxGramsPer100),
					CarbsPer100g:    clampNum(f.CarbsPer100g, maxGramsPer100),
					FatPer100g:      clampNum(f.FatPer100g, maxGramsPer100),
					FibrePer100g:    clampNum(f.FibrePer100g, maxGramsPer100),
					Reasoning:       truncRunes(f.Reasoning, maxReasoningRunes),
				}
			}
			return out, nil
		}
	}

	// Unparseable after retry IS a failure. Pre-audit this returned a
	// fabricated whole-plate "Unknown food" with a nil error — a made-up
	// weight and macros presented to the user as a successful scan.
	return nil, ErrUnparseable
}

// ErrUnparseable reports that Gemini answered but its response could not be
// parsed as a food-estimate array, even after one retry.
var ErrUnparseable = errors.New("gemini: unparseable response")

// ExtractLabel reads a nutrition-facts label and returns per-100g values.
// mimeType is the image's content type; empty/unknown falls back to image/jpeg.
func (g *Gemini) ExtractLabel(ctx context.Context, imageBytes []byte, mimeType string) (LabelResult, error) {
	if g.key == "" {
		return LabelResult{}, ErrUnavailable
	}
	text, err := g.generate(ctx, labelPrompt, imageBytes, mimeType)
	if err != nil {
		return LabelResult{}, err
	}
	var lbl aiLabel
	if err := json.Unmarshal([]byte(stripFence(text)), &lbl); err != nil {
		return LabelResult{}, fmt.Errorf("gemini label: %w", err)
	}

	// Convert per-serving to per-100g. The serving size is model output, so it
	// is clamped first (NaN/negative/absurd → treat the values as already
	// per-100g: factor 1, serving 100g), then every converted value is clamped
	// again — a near-zero serving would otherwise blow the factor up to +Inf.
	serving := clampNum(lbl.ServingSizeG, maxServingG)
	factor := 100.0 / serving
	if serving <= 0 {
		factor = 1
		serving = 100
	}
	return LabelResult{
		FoodName:        truncRunes(lbl.FoodName, maxFoodNameRunes),
		ServingSizeG:    serving,
		CaloriesPer100g: clampRead(lbl.CaloriesPerServing, factor, maxCaloriesPer100),
		ProteinPer100g:  clampRead(lbl.ProteinG, factor, maxGramsPer100),
		CarbsPer100g:    clampRead(lbl.CarbsG, factor, maxGramsPer100),
		FatPer100g:      clampRead(lbl.FatG, factor, maxGramsPer100),
		FibrePer100g:    clampRead(lbl.FibreG, factor, maxGramsPer100),
		Confidence:      clampConfidence(lbl.Confidence),
		MacroSource:     "label_scan",
	}, nil
}

// buildIdentifyPrompt embeds the geometric constraints for pass 3.
func buildIdentifyPrompt(geo GeometryResult) string {
	var b strings.Builder
	b.WriteString("GEOMETRIC CONSTRAINTS — use these, do not override:\n")
	fmt.Fprintf(&b, "Plate detected: %v\n", geo.PlateDetected)
	fmt.Fprintf(&b, "Plate diameter: %gcm\n", geo.PlateDiameterCm)
	fmt.Fprintf(&b, "Camera angle: %g°\n", geo.CameraAngleDeg)
	b.WriteString("REGIONS:\n")
	for _, r := range geo.Regions {
		fmt.Fprintf(&b, "Region %d: %g%% plate area = %gcm², colour=%s, estimated height=%gcm, estimated volume=%gcm³\n",
			r.ID, r.AreaPercent, r.AreaCm2, r.DominantColour, r.HeightEstCm, r.Volume)
	}
	b.WriteString(identifyInstructions)
	return b.String()
}

// supportedMimes are the image content types Gemini vision accepts; anything
// else (or empty) is sent as image/jpeg.
var supportedMimes = map[string]bool{
	"image/jpeg": true,
	"image/png":  true,
	"image/webp": true,
	"image/heic": true,
}

// SupportedMime reports whether a client-sent mime_type is empty (sent as
// image/jpeg) or one of supportedMimes; the scan handlers refuse anything else.
func SupportedMime(mimeType string) bool {
	m := strings.ToLower(strings.TrimSpace(mimeType))
	return m == "" || supportedMimes[m]
}

// normalizeMime returns a supported image MIME type, defaulting to image/jpeg.
func normalizeMime(mimeType string) string {
	if supportedMimes[strings.ToLower(strings.TrimSpace(mimeType))] {
		return strings.ToLower(strings.TrimSpace(mimeType))
	}
	return "image/jpeg"
}

// generate performs the Gemini generateContent call and returns the raw text of
// candidates[0].content.parts[0].text. imageBytes is base64-encoded inline with
// the given (normalized) mime type.
func (g *Gemini) generate(ctx context.Context, prompt string, imageBytes []byte, mimeType string) (string, error) {
	body := map[string]any{
		"contents": []map[string]any{
			{"parts": []map[string]any{
				{"text": prompt},
				{"inline_data": map[string]any{
					"mime_type": normalizeMime(mimeType),
					"data":      base64.StdEncoding.EncodeToString(imageBytes),
				}},
			}},
		},
		// maxOutputTokens bounds the paid response (audit 2026-08-06): the
		// expected payloads are small JSON, so 2048 is generous while capping
		// the per-call spend a runaway generation could incur.
		"generationConfig": map[string]any{"response_mime_type": "application/json", "maxOutputTokens": 2048},
	}
	payload, err := json.Marshal(body)
	if err != nil {
		return "", err
	}
	// Key goes in a header, never the URL.
	url := g.Base + "/v1beta/models/" + g.model + ":generateContent"
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, url, bytes.NewReader(payload))
	if err != nil {
		return "", err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("x-goog-api-key", g.key)
	resp, err := g.HTTP.Do(req)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("gemini: status %d", resp.StatusCode)
	}
	var out struct {
		Candidates []struct {
			Content struct {
				Parts []struct {
					Text string `json:"text"`
				} `json:"parts"`
			} `json:"content"`
		} `json:"candidates"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&out); err != nil {
		return "", fmt.Errorf("gemini: %w", err)
	}
	if len(out.Candidates) == 0 || len(out.Candidates[0].Content.Parts) == 0 {
		return "", errors.New("gemini: empty response")
	}
	return out.Candidates[0].Content.Parts[0].Text, nil
}

// stripFence removes a ```json ... ``` markdown fence if the model wrapped its JSON.
func stripFence(s string) string {
	s = strings.TrimSpace(s)
	s = strings.TrimPrefix(s, "```json")
	s = strings.TrimPrefix(s, "```")
	s = strings.TrimSuffix(s, "```")
	return strings.TrimSpace(s)
}
