package main

import (
	"strings"
	"testing"
	"time"

	"lume/backend/internal/ratelimit"
)

func TestDSNGuard(t *testing.T) {
	cases := map[string]bool{
		"postgres://localhost:5432/lume_test_local":            true,
		"postgres://127.0.0.1/lume_test_local?sslmode=disable": true,
		"":                               false,
		"postgres://localhost/lume":      false,
		"postgres://localhost/lume_test": false,
		"postgres://localhost/lume_test_local?dbname=lume":              false,
		"postgres://db.example.com/lume_test_local":                     false,
		"postgres://localhost/lume_test_local?host=db.example.com":      false,
		"postgres://db.abcdefgh.supabase.co:5432/lume_test_local":       false,
		"postgres://localhost:5432,db.example.com:5432/lume_test_local": false,
	}
	for dsn, want := range cases {
		t.Setenv("LUME_TEST_DATABASE_URL", dsn)
		if _, err := testDSN(); (err == nil) != want {
			t.Errorf("%q: accepted %v, want %v", dsn, err == nil, want)
		}
	}
}

func TestNoRouteCallsAI(t *testing.T) {
	for _, r := range routes {
		path, _, _ := strings.Cut(r.path, "?")
		if ratelimit.Classify(r.method, path) == ratelimit.ClassAI {
			t.Errorf("%s is an AI route", r.name)
		}
	}
}

func TestPercentile(t *testing.T) {
	hundred := make([]time.Duration, 100)
	for i := range hundred {
		hundred[i] = time.Duration(i + 1)
	}
	cases := []struct {
		sorted []time.Duration
		p      int
		want   time.Duration
	}{
		{nil, 95, 0},
		{[]time.Duration{7}, 50, 7},
		{[]time.Duration{7}, 99, 7},
		{[]time.Duration{1, 2, 3, 4}, 50, 2},
		{hundred, 50, 50},
		{hundred, 95, 95},
		{hundred, 99, 99},
	}
	for _, c := range cases {
		if got := percentile(c.sorted, c.p); got != c.want {
			t.Errorf("p%d of %d values = %d, want %d", c.p, len(c.sorted), got, c.want)
		}
	}
}
