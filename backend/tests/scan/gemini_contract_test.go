package scantests

// The photo scan client against a local server that fails the ways Gemini can.
// A scan has no made-up fallback: the user gets 502 and no result, the app
// offers manual entry, and the attempt is still recorded.

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"lume/backend/internal/scan"
)

func geminiAt(t *testing.T, h http.HandlerFunc) *scan.Gemini {
	t.Helper()
	srv := httptest.NewServer(h)
	t.Cleanup(srv.Close)
	g := scan.NewGemini("test-key").(*scan.Gemini)
	g.Base = srv.URL
	g.HTTP = &http.Client{Timeout: 200 * time.Millisecond}
	return g
}

func reply(body string) http.HandlerFunc {
	return func(w http.ResponseWriter, _ *http.Request) { _, _ = w.Write([]byte(body)) }
}

// hang never answers. It reads the request first, because the server only
// notices the client giving up once the body is consumed.
func hang(_ http.ResponseWriter, r *http.Request) {
	_, _ = io.Copy(io.Discard, r.Body)
	<-r.Context().Done()
}

// answer is a finished Gemini response whose text is text.
func answer(text string) http.HandlerFunc {
	b, err := json.Marshal(map[string]any{"candidates": []any{map[string]any{
		"finishReason": "STOP",
		"content":      map[string]any{"parts": []any{map[string]any{"text": text}}},
	}}})
	if err != nil {
		panic(err)
	}
	return reply(string(b))
}

func TestGeminiScanFailuresAre502WithNoResult(t *testing.T) {
	cases := map[string]http.HandlerFunc{
		"server error":         func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusInternalServerError) },
		"rate limited":         func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusTooManyRequests) },
		"timeout":              hang,
		"prompt blocked":       reply(`{"promptFeedback":{"blockReason":"SAFETY"}}`),
		"no candidates":        reply(`{"candidates":[]}`),
		"safety refusal":       reply(`{"candidates":[{"finishReason":"SAFETY","content":{"parts":[]}}]}`),
		"refusal, no content":  reply(`{"candidates":[{"finishReason":"PROHIBITED_CONTENT"}]}`),
		"malformed body":       reply(`{"candidates":[`),
		"text is not JSON":     answer("That looks like an apple."),
		"text is cut off JSON": answer(`{"food_name":"apple","calories":9`),
		"text is a JSON array": answer(`[{"food_name":"apple"}]`),
		"wrong field type":     answer(`{"food_name":"apple","calories":"lots"}`),
		"empty text":           answer(""),
	}
	for name, h := range cases {
		t.Run(name, func(t *testing.T) {
			g := geminiAt(t, h)
			res, err := g.Extract(context.Background(), "/9j/", "image/jpeg")
			if err == nil || errors.Is(err, scan.ErrUnavailable) || res != (scan.Result{}) {
				t.Fatalf("res = %+v, err = %v, want no result and a call error", res, err)
			}

			store := &fakeStore{}
			rec := serve(t, g, store, "POST", "/api/scan", `{"image_base64":"/9j/","mime_type":"image/jpeg"}`)
			var env struct {
				Data  any     `json:"data"`
				Error *string `json:"error"`
			}
			if err := json.Unmarshal(rec.Body.Bytes(), &env); err != nil {
				t.Fatalf("bad envelope %s: %v", rec.Body, err)
			}
			if rec.Code != http.StatusBadGateway || env.Data != nil || env.Error == nil || *env.Error != "scan failed" {
				t.Fatalf("status %d, body %s, want 502 \"scan failed\" and no data", rec.Code, rec.Body)
			}
			if len(store.sessions) != 1 {
				t.Errorf("%d scan sessions, want 1: a failed call still counts", len(store.sessions))
			}
		})
	}
}
