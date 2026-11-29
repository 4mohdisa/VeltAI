package scan

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"lume/backend/internal/aiquota"
	"lume/backend/internal/auth"
)

// consentedStore has consent recorded; the cases below reach no other method.
type consentedStore struct{ Store }

func (consentedStore) AIConsentAt(context.Context, string) (*time.Time, error) {
	now := time.Now()
	return &now, nil
}

func TestPhotoScanBodyLimit(t *testing.T) {
	bodyOf := func(size int) string {
		const prefix, suffix = `{"image_base64":"`, `"}`
		return prefix + strings.Repeat("A", size-len(prefix)-len(suffix)) + suffix
	}
	mux := http.NewServeMux()
	Register(mux, NewGemini(""), consentedStore{}, aiquota.New(0, nil))

	cases := []struct {
		name       string
		body       string
		wantStatus int
		wantError  string
	}{
		// Decoded in full, then refused because the OCR has no key.
		{"just under the limit", bodyOf(maxScanBody - 1), http.StatusServiceUnavailable, "scan unavailable: GEMINI_API_KEY not set"},
		{"just over the limit", bodyOf(maxScanBody + 1), http.StatusRequestEntityTooLarge, "image too large"},
		{"empty body", "", http.StatusBadRequest, "invalid JSON body"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodPost, "/api/scan", strings.NewReader(tc.body))
			req = req.WithContext(auth.WithUserID(req.Context(), "user_1"))
			rec := httptest.NewRecorder()
			mux.ServeHTTP(rec, req)

			var env struct {
				Data  any    `json:"data"`
				Error string `json:"error"`
			}
			if err := json.Unmarshal(rec.Body.Bytes(), &env); err != nil {
				t.Fatalf("decode error body: %v (%s)", err, rec.Body)
			}
			if rec.Code != tc.wantStatus || env.Data != nil || env.Error != tc.wantError {
				t.Fatalf("status %d body %s, want %d %q", rec.Code, rec.Body, tc.wantStatus, tc.wantError)
			}
		})
	}
}
