package pipeline

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

// readAs reports whether a label figure was read (not nil) as want.
func readAs(got *float64, want float64) bool {
	return got != nil && *got == want
}

// A figure the model did not read (null or left out) is nil and goes out as
// JSON null, never 0; a read 0 stays 0; a read value is converted to per 100 g;
// a negative is clamped as before; NaN is not JSON, so the whole reply is refused.
func TestExtractLabel_UnreadFigureIsNullNotZero(t *testing.T) {
	zero, twenty := 0.0, 20.0
	cases := []struct {
		name    string
		protein string // the protein_g member, or "" to leave it out
		want    *float64
		wantErr bool
	}{
		{name: "null is unread", protein: `"protein_g":null,`, want: nil},
		{name: "left out is unread", protein: "", want: nil},
		{name: "read zero stays 0", protein: `"protein_g":0,`, want: &zero},
		{name: "read value passes through per 100 g", protein: `"protein_g":10,`, want: &twenty},
		{name: "negative clamps to 0", protein: `"protein_g":-3,`, want: &zero},
		{name: "NaN is rejected", protein: `"protein_g":NaN,`, wantErr: true},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			label := `{"food_name":"Granola","serving_size_g":50,"calories_per_serving":200,` + tc.protein +
				`"carbs_g":30,"fat_g":6,"confidence":90}`
			srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
				w.Write(wrapEnvelope(t, label))
			}))
			defer srv.Close()

			got, err := newTestGemini(srv.URL).ExtractLabel(context.Background(), []byte("img"), "image/jpeg")
			if tc.wantErr {
				if err == nil || got != (LabelResult{}) {
					t.Fatalf("got %+v, %v, want an error and no label", got, err)
				}
				return
			}
			if err != nil {
				t.Fatalf("unexpected error: %v", err)
			}
			if (got.ProteinPer100g == nil) != (tc.want == nil) || (tc.want != nil && *got.ProteinPer100g != *tc.want) {
				t.Fatalf("ProteinPer100g = %v, want %v", got.ProteinPer100g, tc.want)
			}
			if !readAs(got.CaloriesPer100g, 400) || got.FibrePer100g != nil {
				t.Fatalf("read energy must convert and the left-out fibre stay unread: %+v", got)
			}

			body, err := json.Marshal(got)
			if err != nil {
				t.Fatalf("marshal: %v", err)
			}
			var wire map[string]any
			if err := json.Unmarshal(body, &wire); err != nil {
				t.Fatalf("unmarshal: %v", err)
			}
			protein, present := wire["protein_per_100g"]
			if !present {
				t.Fatalf("protein_per_100g must stay in the reply: %s", body)
			}
			if (protein == nil) != (tc.want == nil) {
				t.Fatalf("protein_per_100g on the wire = %v, want null only when unread", protein)
			}
		})
	}
}
