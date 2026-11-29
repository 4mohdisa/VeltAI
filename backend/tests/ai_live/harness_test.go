// Package ailivetests holds the live AI contract tests: real, paid calls that
// check the providers still answer the way the clients expect. They are off
// unless LUME_TEST_LIVE_AI=1 and the provider's own test key are set:
//
//	LUME_TEST_LIVE_AI=1 go test -count=1 -v -run TestLive ./tests/ai_live
//
// Every call adds one line to AI_TEST_LOG.md at the repo root (git ignored):
// date, route, tokens, cost, latency and outcome, never the photo or the text.
// The 31st call of a UTC day is refused before it is sent.
package ailivetests

import (
	"bytes"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"net/http"
	"os"
	"strings"
	"testing"
	"time"
)

const (
	liveFlag   = "LUME_TEST_LIVE_AI"
	dailyCap   = 30
	logPath    = "../../../AI_TEST_LOG.md"
	logHeading = "| Date (UTC) | Route | Tokens in | Tokens out | Cost (USD) | Latency | Result |\n|---|---|---|---|---|---|---|\n"
)

// provider is one paid API: where its test key comes from, the name the
// backend reads, how its response counts tokens, and its price.
type provider struct {
	testKeyEnv, backendKeyEnv string
	usage                     func(body []byte) (in, out int, err error)
	inPerMillion              float64 // USD
	outPerMillion             float64 // USD
}

// skipReason says why a live test must not run, or "" when it may.
func skipReason(p provider) string {
	if os.Getenv(liveFlag) != "1" {
		return "live AI tests are off: " + liveFlag + " is not 1"
	}
	if os.Getenv(p.testKeyEnv) == "" {
		return p.testKeyEnv + " is not set"
	}
	return ""
}

// liveClient skips the test unless p may be called, maps p's test key to the
// name the backend reads, and returns a transport that enforces the cap and
// logs each call when the test ends.
func liveClient(t *testing.T, p provider, route string) http.RoundTripper {
	t.Helper()
	if reason := skipReason(p); reason != "" {
		t.Skip(reason)
	}
	t.Setenv(p.backendKeyEnv, os.Getenv(p.testKeyEnv))
	r := &recorder{base: http.DefaultTransport, provider: p, path: logPath}
	t.Cleanup(func() {
		if err := r.writeLog(route, !t.Failed()); err != nil {
			t.Errorf("AI_TEST_LOG.md: %v", err)
		}
	})
	return r
}

// call is one request that was sent.
type call struct {
	at      time.Time
	in, out int
	latency time.Duration
}

// recorder sends requests, up to the daily cap, and times them.
type recorder struct {
	base     http.RoundTripper
	provider provider
	path     string
	calls    []call
}

func (r *recorder) RoundTrip(req *http.Request) (*http.Response, error) {
	start := time.Now()
	logged, err := callsOn(r.path, start)
	if err != nil {
		return nil, fmt.Errorf("count today's live calls: %w", err)
	}
	if logged+len(r.calls) >= dailyCap {
		return nil, fmt.Errorf("live AI call refused: %d of %d calls made today", logged+len(r.calls), dailyCap)
	}
	resp, err := r.base.RoundTrip(req)
	if err != nil {
		r.calls = append(r.calls, call{at: start, latency: time.Since(start)})
		return nil, err
	}
	body, err := io.ReadAll(resp.Body)
	_ = resp.Body.Close()
	c := call{at: start, latency: time.Since(start)}
	if err == nil && resp.StatusCode == http.StatusOK {
		c.in, c.out, err = r.provider.usage(body)
	}
	r.calls = append(r.calls, c)
	if err != nil {
		return nil, err
	}
	resp.Body = io.NopCloser(bytes.NewReader(body))
	return resp, nil
}

// writeLog appends one line per call sent.
func (r *recorder) writeLog(route string, passed bool) error {
	if len(r.calls) == 0 {
		return nil
	}
	f, err := os.OpenFile(r.path, os.O_APPEND|os.O_CREATE|os.O_WRONLY, 0o600)
	if err != nil {
		return err
	}
	info, err := f.Stat()
	if err != nil {
		return errors.Join(err, f.Close())
	}
	var lines strings.Builder
	if info.Size() == 0 {
		lines.WriteString(logHeading)
	}
	result := "pass"
	if !passed {
		result = "fail"
	}
	for _, c := range r.calls {
		cost := (float64(c.in)*r.provider.inPerMillion + float64(c.out)*r.provider.outPerMillion) / 1e6
		fmt.Fprintf(&lines, "%s %s | %d | %d | $%.6f | %d ms | %s |\n",
			dayPrefix(c.at), route, c.in, c.out, cost, c.latency.Milliseconds(), result)
	}
	_, err = f.WriteString(lines.String())
	return errors.Join(err, f.Close())
}

// dayPrefix starts every log line written on at's UTC day.
func dayPrefix(at time.Time) string { return "| " + at.UTC().Format("2006-01-02") + " |" }

// callsOn counts the log lines for at's UTC day. No file means no calls yet;
// a file that cannot be read is an error, so the cap fails closed.
func callsOn(path string, at time.Time) (int, error) {
	b, err := os.ReadFile(path)
	if errors.Is(err, fs.ErrNotExist) {
		return 0, nil
	}
	if err != nil {
		return 0, err
	}
	n := 0
	for line := range strings.Lines(string(b)) {
		if strings.HasPrefix(line, dayPrefix(at)) {
			n++
		}
	}
	return n, nil
}
