package foodtests

// USDA and Open Food Facts answers as fixtures in testdata, served locally: no
// request leaves the machine. Values are per 100 g from both sources; the app
// scales them to a serving, so the API must pass them on unscaled and unrounded.

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"reflect"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"lume/backend/internal/food"
)

func fixture(t *testing.T, name string) []byte {
	t.Helper()
	b, err := os.ReadFile("testdata/" + name)
	if err != nil {
		t.Fatal(err)
	}
	return b
}

// upstream serves h for both sources and counts the requests it receives.
func upstream(t *testing.T, h http.HandlerFunc) (*food.SearchClient, *atomic.Int32) {
	t.Helper()
	var calls atomic.Int32
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		calls.Add(1)
		h(w, r)
	}))
	t.Cleanup(srv.Close)
	sc := food.NewSearchClient("test-key")
	sc.OFFBase, sc.USDABase = srv.URL, srv.URL
	return sc, &calls
}

// usdaOnly answers USDA searches with h and finds nothing on Open Food Facts.
func usdaOnly(h http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if strings.HasPrefix(r.URL.Path, "/fdc/") {
			h(w, r)
			return
		}
		_, _ = w.Write([]byte(`{"products":[]}`))
	}
}

func status(code int) http.HandlerFunc {
	return func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(code) }
}

func body(b []byte) http.HandlerFunc {
	return func(w http.ResponseWriter, _ *http.Request) { _, _ = w.Write(b) }
}

func f64(v float64) *float64 { return &v }

func TestUSDASearchResults(t *testing.T) {
	sc, _ := upstream(t, usdaOnly(body(fixture(t, "usda_search.json"))))
	rr := do(t, newMux(&fakeStore{}, sc), "GET", "/api/food/search?q=x", "user_1", nil)
	if rr.Code != http.StatusOK {
		t.Fatalf("status %d, body %s", rr.Code, rr.Body)
	}
	got := map[string]food.SearchResult{}
	for _, r := range data[[]food.SearchResult](t, rr) {
		got[r.FoodName] = r
	}
	cases := []struct {
		name string
		want food.SearchResult
	}{
		{"per 100 g values are neither scaled to the serving nor rounded", food.SearchResult{
			FoodName: "OAT CEREAL", Brand: "Example Foods", Barcode: "00000000000017",
			Calories: 379.333, Protein: 13.15, Carbs: 67.7, Fat: 6.52, Fibre: f64(10.1),
			ServingSize: 37.5, ServingUnit: "g"}},
		{"a nutrient left out is reported missing", food.SearchResult{
			FoodName: "Broth, no fat listed", Calories: 5, Protein: 0.6, Carbs: 0.4,
			ServingSize: 240, ServingUnit: "ml", Missing: []string{"fat"}}},
		{"a measured zero is not missing, and no serving is 100 g", food.SearchResult{
			FoodName: "Sugar, measured zeros", Calories: 387, Carbs: 99.98, Fibre: f64(0),
			ServingSize: 100, ServingUnit: "g"}},
		{"a nutrient with no value is reported missing", food.SearchResult{
			FoodName: "Rice, protein has no value", Calories: 130, Carbs: 28.2,
			ServingSize: 100, ServingUnit: "g", Missing: []string{"protein", "fat"}}},
		{"no nutrients at all", food.SearchResult{
			FoodName: "Nothing measured", ServingSize: 100, ServingUnit: "g",
			Missing: []string{"calories", "protein", "carbs", "fat"}}},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			c.want.Source = "usda"
			if r := got[c.want.FoodName]; !reflect.DeepEqual(r, c.want) {
				t.Errorf("got %+v, want %+v", r, c.want)
			}
		})
	}
}

// Every USDA answer without a usable result is an empty search, asked once.
func TestUSDASearchWithoutResults(t *testing.T) {
	cases := map[string]http.HandlerFunc{
		"unknown food":   body(fixture(t, "usda_empty.json")),
		"bad key":        status(http.StatusForbidden),
		"rate limited":   status(http.StatusTooManyRequests),
		"server error":   status(http.StatusInternalServerError),
		"malformed body": body([]byte(`{"foods":[`)),
		"not JSON":       body([]byte(`<html>`)),
	}
	for name, h := range cases {
		t.Run(name, func(t *testing.T) {
			sc, calls := upstream(t, usdaOnly(h))
			rr := do(t, newMux(&fakeStore{}, sc), "GET", "/api/food/search?q=x", "user_1", nil)
			if results := data[[]food.SearchResult](t, rr); rr.Code != http.StatusOK || results == nil || len(results) != 0 {
				t.Errorf("status %d, results %+v, want 200 and an empty list", rr.Code, results)
			}
			if n := calls.Load(); n != 2 {
				t.Errorf("%d upstream requests, want one per source", n)
			}
		})
	}
}

// offProducts answers product lookups from testdata/off_products.json, and 404
// for a code that is not in it.
func offProducts(t *testing.T) http.HandlerFunc {
	t.Helper()
	var products map[string]json.RawMessage
	if err := json.Unmarshal(fixture(t, "off_products.json"), &products); err != nil {
		t.Fatal(err)
	}
	return func(w http.ResponseWriter, r *http.Request) {
		code := strings.TrimSuffix(strings.TrimPrefix(r.URL.Path, "/api/v2/product/"), ".json")
		b, ok := products[code]
		if !ok {
			w.WriteHeader(http.StatusNotFound)
			return
		}
		_, _ = w.Write(b)
	}
}

func TestBarcodeProducts(t *testing.T) {
	sc, _ := upstream(t, offProducts(t))
	mux := newMux(&fakeStore{}, sc)
	cases := []struct {
		name string
		code string
		want food.SearchResult
	}{
		{"complete, numbers as text too, neither scaled nor rounded", "0000000000017", food.SearchResult{
			FoodName: "Muesli", Brand: "Example Foods", Calories: 371.4, Protein: 9.75, Carbs: 64, Fat: 7.1,
			Fibre: f64(8.2), ServingSize: 45.5, ServingUnit: "g"}},
		{"no nutriments", "0000000000024", food.SearchResult{
			FoodName: "No nutriments", ServingSize: 100, ServingUnit: "g",
			Missing: []string{"calories", "protein", "carbs", "fat"}}},
		{"no serving size, blank fat, measured zero protein", "0000000000031", food.SearchResult{
			FoodName: "No serving, no fat", Calories: 42, Carbs: 10.6, ServingSize: 100, ServingUnit: "g",
			Missing: []string{"fat"}}},
		{"energy in kilojoules only", "0000000000048", food.SearchResult{
			FoodName: "Kilojoule label", Calories: 43, Carbs: 10.6, ServingSize: 250, ServingUnit: "ml"}},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			c.want.Barcode, c.want.Source = c.code, "off"
			rr := do(t, mux, "GET", "/api/food/barcode/"+c.code, "user_1", nil)
			if rr.Code != http.StatusOK {
				t.Fatalf("status %d, body %s", rr.Code, rr.Body)
			}
			if r := data[food.SearchResult](t, rr); !reflect.DeepEqual(r, c.want) {
				t.Errorf("got %+v, want %+v", r, c.want)
			}
		})
	}
}

func TestBarcodeUnknownProductIs404(t *testing.T) {
	sc, calls := upstream(t, offProducts(t))
	mux := newMux(&fakeStore{}, sc)
	for name, code := range map[string]string{"status 0": "0000000000055", "upstream 404": "0000000000062"} {
		t.Run(name, func(t *testing.T) {
			calls.Store(0)
			if _, err := sc.Barcode(context.Background(), code); !errors.Is(err, food.ErrNotFound) {
				t.Errorf("err = %v, want ErrNotFound", err)
			}
			if rr := do(t, mux, "GET", "/api/food/barcode/"+code, "user_1", nil); rr.Code != http.StatusNotFound {
				t.Errorf("status %d, want 404", rr.Code)
			}
			if n := calls.Load(); n != 2 {
				t.Errorf("%d upstream requests for two lookups", n)
			}
		})
	}
}

// A lookup that got no answer is never "not found", and is not repeated.
func TestBarcodeFailuresAreNotNotFound(t *testing.T) {
	cases := map[string]struct {
		answer  http.HandlerFunc
		wantErr string
	}{
		"rate limited":   {status(http.StatusTooManyRequests), "upstream status 429"},
		"server error":   {status(http.StatusInternalServerError), "upstream status 500"},
		"malformed body": {body([]byte(`{"status":1,`)), "unexpected EOF"},
	}
	for name, c := range cases {
		t.Run(name, func(t *testing.T) {
			sc, calls := upstream(t, c.answer)
			_, err := sc.Barcode(context.Background(), "0000000000017")
			if err == nil || errors.Is(err, food.ErrNotFound) || !strings.Contains(err.Error(), c.wantErr) {
				t.Errorf("err = %v, want %q", err, c.wantErr)
			}
			if n := calls.Load(); n != 1 {
				t.Errorf("%d upstream requests for one lookup", n)
			}
			wantBarcode502(t, sc)
		})
	}
}

func TestBarcodeOfflineIsANetworkError(t *testing.T) {
	refused, _ := upstream(t, status(http.StatusOK))
	gone := httptest.NewServer(status(http.StatusOK))
	refused.OFFBase = gone.URL
	gone.Close()
	slow, _ := upstream(t, func(_ http.ResponseWriter, r *http.Request) { <-r.Context().Done() })
	slow.HTTP.Timeout = 100 * time.Millisecond

	for name, c := range map[string]struct {
		client  *food.SearchClient
		timeout bool
	}{"connection refused": {refused, false}, "timeout": {slow, true}} {
		t.Run(name, func(t *testing.T) {
			_, err := c.client.Barcode(context.Background(), "0000000000017")
			var netErr *url.Error
			if !errors.As(err, &netErr) || errors.Is(err, food.ErrNotFound) || netErr.Timeout() != c.timeout {
				t.Errorf("err = %v, want a network error with timeout %v", err, c.timeout)
			}
			wantBarcode502(t, c.client)
		})
	}
}

// wantBarcode502 checks the route reports a failed lookup, not a missing product.
func wantBarcode502(t *testing.T, sc *food.SearchClient) {
	t.Helper()
	rr := do(t, newMux(&fakeStore{}, sc), "GET", "/api/food/barcode/0000000000017", "user_1", nil)
	if rr.Code != http.StatusBadGateway || !strings.Contains(rr.Body.String(), "barcode lookup failed") {
		t.Errorf("status %d, body %s, want 502 \"barcode lookup failed\"", rr.Code, rr.Body)
	}
}
