package scanpipelinetests

import (
	"context"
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

type photoCase struct {
	name       string
	body       string
	wantStatus int // 0 means accepted
	wantError  string
}

// photoCases are the photos the label and pipeline routes must refuse or accept.
func photoCases(t *testing.T) []photoCase {
	t.Helper()
	small := solidPNG(t, color.RGBA{1, 2, 3, 255})
	sized := func(size int) []byte { return append(small[:len(small):len(small)], make([]byte, size-len(small))...) }
	const maxImage = 15 << 20
	const unsupported = "image must be JPEG, PNG, WebP or HEIC"
	return []photoCase{
		{"not base64", `{"image_base64":"!!!"}`, http.StatusBadRequest, "image_base64 is not valid base64"},
		{"image just over the limit", scanBody(t, sized(maxImage+1)), http.StatusRequestEntityTooLarge, "image too large"},
		{"bitmap over the limit", scanBody(t, bombPNG(t, 40000, 40000)), http.StatusRequestEntityTooLarge, "image dimensions too large"},
		{"text", scanBody(t, []byte("hello")), http.StatusUnsupportedMediaType, unsupported},
		{"gif", scanBody(t, []byte("GIF89a")), http.StatusUnsupportedMediaType, unsupported},
		{"image at the limit", scanBody(t, sized(maxImage)), 0, ""},
		{"small png", scanBody(t, small), 0, ""},
		{"heic", scanBody(t, []byte("\x00\x00\x00\x18ftypheic\x00\x00\x00\x00mif1heic")), 0, ""},
	}
}

// checkPhotoResponse fails unless rec is the refusal tc wants, or accepted. It
// returns how many Gemini calls, session rows and quota uses tc must cost.
func checkPhotoResponse(t *testing.T, tc photoCase, rec *httptest.ResponseRecorder, accepted int) int {
	t.Helper()
	var env struct {
		Error string `json:"error"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &env); err != nil {
		t.Fatalf("decode body: %v (%s)", err, rec.Body)
	}
	wantStatus, cost := tc.wantStatus, 0
	if wantStatus == 0 {
		wantStatus, cost = accepted, 1
	}
	if rec.Code != wantStatus || env.Error != tc.wantError {
		t.Fatalf("status %d body %s, want %d %q", rec.Code, rec.Body, wantStatus, tc.wantError)
	}
	return cost
}

// usedToday is the AI allowance user_1 has used.
func usedToday(t *testing.T, quota *aiquota.Quota) int {
	t.Helper()
	used, err := quota.Store.Used(context.Background(), "user_1", quota.Now().UTC().Format("2006-01-02"))
	if err != nil {
		t.Fatalf("read quota: %v", err)
	}
	return used
}

// A refused label photo costs nothing: no Gemini call, no scan_sessions row and
// no AI allowance. An accepted one costs exactly one of each.
func TestLabel_PhotoGuards(t *testing.T) {
	for _, tc := range photoCases(t) {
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

			want := checkPhotoResponse(t, tc, rec, http.StatusOK)
			used := usedToday(t, quota)
			if int(hits.Load()) != want || store.labelSessions != want || used != want {
				t.Fatalf("Gemini calls %d, scan_sessions rows %d, quota used %d, want %d each", hits.Load(), store.labelSessions, used, want)
			}
		})
	}
}
