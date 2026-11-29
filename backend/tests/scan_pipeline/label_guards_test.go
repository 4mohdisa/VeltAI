package scanpipelinetests

import (
	"encoding/json"
	"image/color"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"

	"lume/backend/internal/aiquota"
	"lume/backend/internal/auth"
	"lume/backend/internal/scan"
	"lume/backend/internal/scan/pipeline"
)

// A refused label photo costs nothing: no Gemini call, no scan_sessions row and
// no AI allowance. An accepted one costs exactly one of each.
func TestLabel_PhotoGuards(t *testing.T) {
	small := solidPNG(t, color.RGBA{1, 2, 3, 255})
	sized := func(size int) []byte { return append(small[:len(small):len(small)], make([]byte, size-len(small))...) }
	const maxImage = 15 << 20
	const unsupported = "image must be JPEG, PNG, WebP or HEIC"

	cases := []struct {
		name       string
		body       string
		wantStatus int
		wantError  string
	}{
		{"not base64", `{"image_base64":"!!!"}`, http.StatusBadRequest, "image_base64 is not valid base64"},
		{"image just over the limit", scanBody(t, sized(maxImage+1)), http.StatusRequestEntityTooLarge, "image too large"},
		{"bitmap over the limit", scanBody(t, bombPNG(t, 40000, 40000)), http.StatusRequestEntityTooLarge, "image dimensions too large"},
		{"text", scanBody(t, []byte("hello")), http.StatusUnsupportedMediaType, unsupported},
		{"gif", scanBody(t, []byte("GIF89a")), http.StatusUnsupportedMediaType, unsupported},
		{"image at the limit", scanBody(t, sized(maxImage)), http.StatusOK, ""},
		{"small png", scanBody(t, small), http.StatusOK, ""},
		{"heic", scanBody(t, []byte("\x00\x00\x00\x18ftypheic\x00\x00\x00\x00mif1heic")), http.StatusOK, ""},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			var hits atomic.Int32
			srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
				hits.Add(1)
				_, _ = w.Write(wrapEnvelope(t, validLabel))
			}))
			defer srv.Close()
			gem := pipeline.NewGemini("test")
			gem.Base = srv.URL
			store, quota := newFakePipelineStore(), aiquota.New(5, nil)
			mux := http.NewServeMux()
			scan.RegisterPipeline(mux, gem, store, nil, quota)

			req := httptest.NewRequest(http.MethodPost, "/api/scan/label", strings.NewReader(tc.body))
			req = req.WithContext(auth.WithUserID(req.Context(), "user_1"))
			rec := httptest.NewRecorder()
			mux.ServeHTTP(rec, req)

			var env struct {
				Error string `json:"error"`
			}
			if err := json.Unmarshal(rec.Body.Bytes(), &env); err != nil {
				t.Fatalf("decode body: %v (%s)", err, rec.Body)
			}
			if rec.Code != tc.wantStatus || env.Error != tc.wantError {
				t.Fatalf("status %d body %s, want %d %q", rec.Code, rec.Body, tc.wantStatus, tc.wantError)
			}
			used, err := quota.Store.Used(req.Context(), "user_1", quota.Now().UTC().Format("2006-01-02"))
			if err != nil {
				t.Fatalf("read quota: %v", err)
			}
			want := 0
			if tc.wantStatus == http.StatusOK {
				want = 1
			}
			if int(hits.Load()) != want || store.labelSessions != want || used != want {
				t.Fatalf("Gemini calls %d, scan_sessions rows %d, quota used %d, want %d each", hits.Load(), store.labelSessions, used, want)
			}
		})
	}
}
