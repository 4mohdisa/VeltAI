package ailivetests

// The harness itself, with a local server and a temporary log: no live call.

import (
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func TestSkipReason(t *testing.T) {
	cases := []struct{ name, flag, key, want string }{
		{"flag off", "", "k", liveFlag},
		{"flag not 1", "true", "k", liveFlag},
		{"key missing", "1", "", gemini.testKeyEnv},
		{"may run", "1", "k", ""},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			t.Setenv(liveFlag, c.flag)
			t.Setenv(gemini.testKeyEnv, c.key)
			got := skipReason(gemini)
			if (got == "") != (c.want == "") || !strings.Contains(got, c.want) {
				t.Errorf("reason = %q, want it to name %q", got, c.want)
			}
		})
	}
}

// logWith writes a log holding n lines for day and one for the day before.
func logWith(t *testing.T, day time.Time, n int) string {
	t.Helper()
	path := filepath.Join(t.TempDir(), "log.md")
	lines := logHeading + dayPrefix(day.AddDate(0, 0, -1)) + " r | 1 | 1 | $0 | 1 ms | pass |\n" +
		strings.Repeat(dayPrefix(day)+" r | 1 | 1 | $0 | 1 ms | pass |\n", n)
	if err := os.WriteFile(path, []byte(lines), 0o600); err != nil {
		t.Fatal(err)
	}
	return path
}

func TestDailyCap(t *testing.T) {
	sent := 0
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		sent++
		_, _ = w.Write([]byte(`{"usageMetadata":{"promptTokenCount":1000,"candidatesTokenCount":100,"thoughtsTokenCount":300}}`))
	}))
	defer srv.Close()
	for _, c := range []struct {
		name           string
		logged, tries  int
		wantSent       int
		wantLogged     int
		unreadablePath bool
	}{
		{"no calls yet", 0, 1, 1, 1, false},
		{"last call of the day", 29, 1, 1, 30, false},
		{"at the cap", 30, 1, 0, 30, false},
		{"over the cap", 31, 1, 0, 31, false},
		{"cap reached inside one test", 29, 3, 1, 30, false},
		{"log cannot be read", 0, 1, 0, 0, true},
	} {
		t.Run(c.name, func(t *testing.T) {
			sent = 0
			path := logWith(t, time.Now(), c.logged)
			if c.unreadablePath {
				path = t.TempDir()
			}
			r := &recorder{base: http.DefaultTransport, provider: gemini, path: path}
			client := &http.Client{Transport: r}
			for range c.tries {
				if resp, err := client.Get(srv.URL); err == nil {
					_ = resp.Body.Close()
				}
			}
			if sent != c.wantSent {
				t.Fatalf("%d calls sent, want %d", sent, c.wantSent)
			}
			if c.unreadablePath {
				return
			}
			if err := r.writeLog("gemini photo scan", true); err != nil {
				t.Fatal(err)
			}
			if n, err := callsOn(path, time.Now()); err != nil || n != c.wantLogged {
				t.Errorf("%d lines today (err %v), want %d", n, err, c.wantLogged)
			}
		})
	}
}

func TestLogLine(t *testing.T) {
	path := filepath.Join(t.TempDir(), "log.md")
	at := time.Date(2026, 11, 30, 23, 30, 0, 0, time.UTC)
	r := &recorder{provider: gemini, path: path, calls: []call{{at: at, in: 1000, out: 400, latency: 1500 * time.Millisecond}}}
	for _, passed := range []bool{true, false} {
		if err := r.writeLog("gemini photo scan", passed); err != nil {
			t.Fatal(err)
		}
	}
	b, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	const line = "| 2026-11-30 | gemini photo scan | 1000 | 400 | $0.001300 | 1500 ms | "
	if want := logHeading + line + "pass |\n" + line + "fail |\n"; string(b) != want {
		t.Errorf("log = %q, want %q", b, want)
	}
}

func TestUsage(t *testing.T) {
	cases := []struct {
		name    string
		p       provider
		body    string
		in, out int
		wantErr bool
	}{
		{"gemini counts thinking as output", gemini, `{"usageMetadata":{"promptTokenCount":7,"candidatesTokenCount":2,"thoughtsTokenCount":3}}`, 7, 5, false},
		{"gemini without usage", gemini, `{"candidates":[]}`, 0, 0, true},
		{"gemini not JSON", gemini, `<html>`, 0, 0, true},
		{"anthropic", anthropic, `{"usage":{"input_tokens":7,"output_tokens":5}}`, 7, 5, false},
		{"anthropic without usage", anthropic, `{"content":[]}`, 0, 0, true},
		{"anthropic not JSON", anthropic, `<html>`, 0, 0, true},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			in, out, err := c.p.usage([]byte(c.body))
			if in != c.in || out != c.out || (err != nil) != c.wantErr {
				t.Errorf("got %d, %d, %v; want %d, %d, error %v", in, out, err, c.in, c.out, c.wantErr)
			}
		})
	}
}
