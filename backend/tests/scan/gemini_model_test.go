package scantests

// LUME_GEMINI_SCAN_MODEL (PHASE4_ROWS.md row 20): unset is gemini-3.5-flash-lite, and
// the photo scan, the pipeline and the label scan all ask for the configured model.

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"

	"lume/backend/internal/config"
	"lume/backend/internal/scan"
	"lume/backend/internal/scan/pipeline"
)

func TestGeminiScanModel(t *testing.T) {
	cases := []struct{ name, value, legacy, want string }{
		{"unset", "", "", "gemini-3.5-flash-lite"},
		{"blank", "  ", "", "gemini-3.5-flash-lite"},
		{"override", "test-model", "", "test-model"},
		{"override with spaces", " test-model ", "", "test-model"},
		{"old LUMO_ name", "", "legacy-model", "legacy-model"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			t.Setenv("LUME_GEMINI_SCAN_MODEL", tc.value)
			t.Setenv("LUMO_GEMINI_SCAN_MODEL", tc.legacy)
			if got := config.GeminiScanModel(); got != tc.want {
				t.Errorf("GeminiScanModel() = %q, want %q", got, tc.want)
			}

			paths := make(chan string, 1)
			srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				paths <- r.URL.Path
				w.WriteHeader(http.StatusNotFound)
			}))
			defer srv.Close()
			photo := scan.NewGemini("test-key").(*scan.Gemini)
			photo.Base = srv.URL
			passes := pipeline.NewGemini("test-key")
			passes.Base = srv.URL

			ctx := context.Background()
			calls := map[string]func() error{
				"photo": func() error { _, err := photo.Extract(ctx, "/9j/", "image/jpeg"); return err },
				"pipeline": func() error {
					_, err := passes.IdentifyFoods(ctx, []byte("img"), pipeline.GeometryResult{}, "image/jpeg")
					return err
				},
				"label": func() error { _, err := passes.ExtractLabel(ctx, []byte("img"), "image/jpeg"); return err },
			}
			for name, call := range calls {
				if err := call(); err == nil {
					t.Errorf("%s: a 404 must be an error", name)
				}
				select {
				case got := <-paths:
					if want := "/v1beta/models/" + tc.want + ":generateContent"; got != want {
						t.Errorf("%s: path = %q, want %q", name, got, want)
					}
				default:
					t.Errorf("%s: Gemini was not called", name)
				}
			}
		})
	}
}
