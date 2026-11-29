package scan

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/binary"
	"encoding/json"
	"hash/crc32"
	"image"
	"image/png"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"lume/backend/internal/aiquota"
	"lume/backend/internal/auth"
)

// photoStore has consent recorded and counts the scan_sessions rows written;
// the cases below reach no other method.
type photoStore struct {
	Store
	sessions int
}

func (*photoStore) AIConsentAt(context.Context, string) (*time.Time, error) {
	now := time.Now()
	return &now, nil
}

func (s *photoStore) CreateSession(context.Context, Session) (string, error) {
	s.sessions++
	return "session_1", nil
}

type photoOCR struct{ calls int }

func (o *photoOCR) Extract(context.Context, string, string) (Result, error) {
	o.calls++
	return Result{FoodName: "banana"}, nil
}

func TestPhotoScanGuards(t *testing.T) {
	var small bytes.Buffer
	if err := png.Encode(&small, image.NewRGBA(image.Rect(0, 0, 2, 2))); err != nil {
		t.Fatalf("encode png: %v", err)
	}
	// The same PNG with its header rewritten to declare a 30000x30000 bitmap.
	bomb := bytes.Clone(small.Bytes())
	binary.BigEndian.PutUint32(bomb[16:], 30000)
	binary.BigEndian.PutUint32(bomb[20:], 30000)
	binary.BigEndian.PutUint32(bomb[29:], crc32.ChecksumIEEE(bomb[12:29]))

	photo := func(b []byte) string {
		return `{"image_base64":"` + base64.StdEncoding.EncodeToString(b) + `"}`
	}
	// A valid photo in a body padded to exactly size bytes.
	padded := func(size int) string {
		prefix := strings.TrimSuffix(photo(small.Bytes()), "}") + `,"pad":"`
		return prefix + strings.Repeat("A", size-len(prefix)-len(`"}`)) + `"}`
	}
	sized := func(size int) []byte {
		return append(bytes.Clone(small.Bytes()), make([]byte, size-small.Len())...)
	}

	cases := []struct {
		name       string
		body       string
		wantStatus int
		wantError  string
	}{
		{"body just under the limit", padded(maxScanBody - 1), http.StatusOK, ""},
		{"body just over the limit", padded(maxScanBody + 1), http.StatusRequestEntityTooLarge, "image too large"},
		{"empty body", "", http.StatusBadRequest, "invalid JSON body"},
		{"not base64", `{"image_base64":"!!!"}`, http.StatusBadRequest, "image_base64 is not valid base64"},
		{"image at the limit", photo(sized(maxImageBytes)), http.StatusOK, ""},
		{"image just over the limit", photo(sized(maxImageBytes + 1)), http.StatusRequestEntityTooLarge, "image too large"},
		{"bitmap over the limit", photo(bomb), http.StatusRequestEntityTooLarge, "image dimensions too large"},
		{"text", photo([]byte("hello")), http.StatusUnsupportedMediaType, "image must be JPEG, PNG, WebP or HEIC"},
		{"gif", photo([]byte("GIF89a")), http.StatusUnsupportedMediaType, "image must be JPEG, PNG, WebP or HEIC"},
		{"mp4", photo([]byte("\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00mp42isom")), http.StatusUnsupportedMediaType, "image must be JPEG, PNG, WebP or HEIC"},
		{"small png", photo(small.Bytes()), http.StatusOK, ""},
		{"jpeg", photo([]byte("\xff\xd8\xff")), http.StatusOK, ""},
		{"webp", photo([]byte("RIFF\x00\x00\x00\x00WEBPVP8 ")), http.StatusOK, ""},
		{"heic", photo([]byte("\x00\x00\x00\x18ftypheic\x00\x00\x00\x00mif1heic")), http.StatusOK, ""},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			store, ocr, quota := &photoStore{}, &photoOCR{}, aiquota.New(5, nil)
			mux := http.NewServeMux()
			Register(mux, ocr, store, quota)
			req := httptest.NewRequest(http.MethodPost, "/api/scan", strings.NewReader(tc.body))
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
			if ocr.calls != want || store.sessions != want || used != want {
				t.Fatalf("Gemini calls %d, scan_sessions rows %d, quota used %d, want %d each", ocr.calls, store.sessions, used, want)
			}
		})
	}
}
