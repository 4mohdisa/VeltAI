package analyticstests

// The app's event names (src/lib/analytics.ts) and the ones the backend accepts
// must match: a name the backend does not know rejects the app's whole batch.

import (
	"maps"
	"os"
	"regexp"
	"slices"
	"testing"
)

// eventNames returns the names that entry captures inside the block of the file
// that list captures.
func eventNames(t *testing.T, path, list, entry string) []string {
	t.Helper()
	src, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	block := regexp.MustCompile(list).FindSubmatch(src)
	if block == nil {
		t.Fatalf("%s: no event name list", path)
	}
	names := map[string]bool{}
	for _, m := range regexp.MustCompile(entry).FindAllSubmatch(block[1], -1) {
		names[string(m[1])] = true
	}
	if len(names) == 0 {
		t.Fatalf("%s: the event name list is empty", path)
	}
	return slices.Sorted(maps.Keys(names))
}

func TestEventNamesMatchTheApp(t *testing.T) {
	app := eventNames(t, "../../../src/lib/analytics.ts", `(?s)export type AnalyticsEventName =(.*?);`, `'([a-z_]+)'`)
	backend := eventNames(t, "../../internal/analytics/analytics.go", `(?s)var allowedNames = map\[string\]bool\{(.*?)\n\}`, `"([a-z_]+)":\s*true`)
	if !slices.Equal(app, backend) {
		t.Errorf("event names differ\napp:     %v\nbackend: %v", app, backend)
	}
}
