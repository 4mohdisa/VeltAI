package scanpipelinetests

import (
	"context"
	"encoding/base64"
	"fmt"
	"image/color"
	"net/http"
	"net/http/httptest"
	"sync/atomic"
	"testing"
	"time"

	"lume/backend/internal/aiquota"
	"lume/backend/internal/scan"
	"lume/backend/internal/scan/pipeline"
)

// A refused pipeline photo costs nothing: no Gemini call, no food_logs or
// scan_sessions row and no AI allowance. An accepted one costs exactly one of
// each.
func TestPipeline_PhotoGuards(t *testing.T) {
	png := base64.StdEncoding.EncodeToString(solidPNG(t, color.RGBA{1, 2, 3, 255}))
	cases := append(photoCases(t), photoCase{
		"second image is text",
		fmt.Sprintf(`{"images":[{"image_base64":%q,"angle":"top"},{"image_base64":"aGVsbG8=","angle":"side"}]}`, png),
		http.StatusUnsupportedMediaType, "image must be JPEG, PNG, WebP or HEIC",
	})
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			var hits atomic.Int32
			srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
				hits.Add(1)
				_, _ = w.Write(wrapEnvelope(t, validEstimateArray))
			}))
			defer srv.Close()
			gem := pipeline.NewGemini("test")
			gem.Base = srv.URL
			store, quota := &countingPipelineStore{}, aiquota.New(5, nil)
			mux := http.NewServeMux()
			drain := scan.RegisterPipeline(mux, gem, store, nil, quota)

			rec := post(t, mux, tc.body)
			ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
			defer cancel()
			drain(ctx) // the scan runs after the 202

			want := checkPhotoResponse(t, tc, rec, http.StatusAccepted)
			used := usedToday(t, quota)
			if int(hits.Load()) != want || store.logN != want || store.sessN != want || used != want {
				t.Fatalf("Gemini calls %d, food_logs rows %d, scan_sessions rows %d, quota used %d, want %d each", hits.Load(), store.logN, store.sessN, used, want)
			}
		})
	}
}
