package ailivetests

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"image"
	"image/color"
	"image/jpeg"
	"math"
	"os"
	"testing"

	"lume/backend/internal/ai"
	"lume/backend/internal/config"
	"lume/backend/internal/scan"
	"lume/backend/internal/scan/pipeline"
)

// Prices are USD per million tokens, read from the providers' pricing pages on
// 30 Nov 2026.

// gemini is priced for gemini-3.5-flash-lite, config.DefaultGeminiScanModel.
var gemini = provider{
	testKeyEnv: "LUME_TEST_GEMINI_API_KEY", backendKeyEnv: "GEMINI_API_KEY",
	usage: geminiUsage, inPerMillion: 0.30, outPerMillion: 2.50,
}

// anthropic is priced for claude-fable-5, which the client asks for.
var anthropic = provider{
	testKeyEnv: "LUME_TEST_ANTHROPIC_API_KEY", backendKeyEnv: "ANTHROPIC_API_KEY",
	usage: anthropicUsage, inPerMillion: 10, outPerMillion: 50,
}

func geminiUsage(body []byte) (in, out int, err error) {
	var r struct {
		UsageMetadata struct {
			Prompt     int `json:"promptTokenCount"`
			Candidates int `json:"candidatesTokenCount"`
			Thoughts   int `json:"thoughtsTokenCount"` // billed as output
		} `json:"usageMetadata"`
	}
	if err := json.Unmarshal(body, &r); err != nil {
		return 0, 0, err
	}
	if r.UsageMetadata.Prompt == 0 {
		return 0, 0, errors.New("gemini: no token usage in the response")
	}
	return r.UsageMetadata.Prompt, r.UsageMetadata.Candidates + r.UsageMetadata.Thoughts, nil
}

func anthropicUsage(body []byte) (in, out int, err error) {
	var r struct {
		Usage struct {
			Input  int `json:"input_tokens"`
			Output int `json:"output_tokens"`
		} `json:"usage"`
	}
	if err := json.Unmarshal(body, &r); err != nil {
		return 0, 0, err
	}
	if r.Usage.Input == 0 {
		return 0, 0, errors.New("anthropic: no token usage in the response")
	}
	return r.Usage.Input, r.Usage.Output, nil
}

// redDisc is a small JPEG of a red disc on white, so no photo of anyone's food
// leaves the machine.
func redDisc(t *testing.T) string {
	t.Helper()
	const size, radius = 128, 48
	img := image.NewRGBA(image.Rect(0, 0, size, size))
	for y := range size {
		for x := range size {
			c := color.RGBA{255, 255, 255, 255}
			if dx, dy := x-size/2, y-size/2; dx*dx+dy*dy < radius*radius {
				c = color.RGBA{190, 20, 30, 255}
			}
			img.Set(x, y, c)
		}
	}
	var buf bytes.Buffer
	if err := jpeg.Encode(&buf, img, nil); err != nil {
		t.Fatal(err)
	}
	return base64.StdEncoding.EncodeToString(buf.Bytes())
}

func TestLiveGeminiPhotoScan(t *testing.T) {
	transport := liveClient(t, gemini, "gemini photo scan")
	g := scan.NewGemini(config.Env("GEMINI_API_KEY", "")).(*scan.Gemini)
	g.HTTP.Transport = transport
	res, err := g.Extract(context.Background(), redDisc(t), "image/jpeg")
	if err != nil {
		t.Fatalf("Extract: %v", err)
	}
	for name, v := range map[string]float64{"calories": res.Calories, "protein": res.Protein, "carbs": res.Carbs, "fat": res.Fat, "fibre": res.Fibre} {
		if v < 0 {
			t.Errorf("%s is negative", name)
		}
	}
	if res.Confidence < 0 || res.Confidence > 1 {
		t.Error("confidence is outside 0 to 1")
	}
}

// TestLiveGeminiLabelScan sends the label prompt with a made-up printed label:
// 50 g serving, 200 kcal, 5 g protein, 30 g carbohydrate, 7 g fat, 4 g fibre.
func TestLiveGeminiLabelScan(t *testing.T) {
	transport := liveClient(t, gemini, "gemini label scan "+config.GeminiScanModel())
	g := pipeline.NewGemini(config.Env("GEMINI_API_KEY", ""))
	g.HTTP.Transport = transport
	label, err := os.ReadFile("testdata/nutrition_label.png")
	if err != nil {
		t.Fatal(err)
	}
	res, err := g.ExtractLabel(context.Background(), label, "image/png")
	if err != nil {
		t.Fatalf("ExtractLabel: %v", err)
	}
	if res.ServingSizeG != 50 {
		t.Errorf("serving size = %g g, want 50", res.ServingSizeG)
	}
	per100g := map[string]struct {
		got  *float64
		want float64
	}{
		"calories": {res.CaloriesPer100g, 400},
		"protein":  {res.ProteinPer100g, 10},
		"carbs":    {res.CarbsPer100g, 60},
		"fat":      {res.FatPer100g, 14},
		"fibre":    {res.FibrePer100g, 8},
	}
	for name, v := range per100g {
		if v.got == nil {
			t.Errorf("%s was not read", name)
		} else if math.Abs(*v.got-v.want) > 0.5 {
			t.Errorf("%s = %g per 100 g, want %g", name, *v.got, v.want)
		}
	}
	if res.Confidence < 0 || res.Confidence > 100 {
		t.Error("confidence is outside 0 to 100")
	}
}

func TestLiveAnthropicInsights(t *testing.T) {
	transport := liveClient(t, anthropic, "anthropic insights")
	c := ai.NewClaude(config.Env("ANTHROPIC_API_KEY", "")).(*ai.Claude)
	c.HTTP.Transport = transport
	out, err := c.Complete(context.Background(),
		`Respond with ONLY a strict JSON array of 3 objects, each {"type","title","body"}, one short sentence per body.`,
		`Made-up summary: {"logged_days":20,"avg_calories":2100,"avg_protein_g":95,"gym_sessions_per_week":3}`)
	if err != nil {
		t.Fatalf("Complete: %v", err)
	}
	if _, err := ai.ParseInsights(out); err != nil {
		t.Errorf("ParseInsights: %v", err)
	}
}
