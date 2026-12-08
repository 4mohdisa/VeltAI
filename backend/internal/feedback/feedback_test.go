// POST /api/feedback behind the same chain main.go mounts it in: auth (401
// without a token), then the shared rate limiter (429 past the write limit),
// then the handler. The handler tests use an in-memory Store; the PG test at the
// bottom proves the real SQL and is skipped without LUME_TEST_DATABASE_URL.
package feedback_test

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"regexp"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"lume/backend/internal/auth"
	"lume/backend/internal/feedback"
	"lume/backend/internal/ratelimit"
)

// tokenIsUser accepts any bearer token and treats it as the user ID.
type tokenIsUser struct{}

func (tokenIsUser) Verify(_ context.Context, token string) (string, error) { return token, nil }

type row struct {
	userID string
	f      feedback.Feedback
}

type memStore struct{ rows []row }

func (m *memStore) Insert(_ context.Context, userID string, f feedback.Feedback) (string, error) {
	m.rows = append(m.rows, row{userID, f})
	return fmt.Sprintf("id_%d", len(m.rows)), nil
}

func (m *memStore) List(_ context.Context, userID string) ([]feedback.Item, error) {
	items := []feedback.Item{}
	for i, r := range m.rows {
		if r.userID == userID {
			items = append(items, feedback.Item{ID: fmt.Sprintf("id_%d", i+1), Kind: r.f.Kind})
		}
	}
	return items, nil
}

func server(store feedback.Store, writePerMin int) http.Handler {
	mux := http.NewServeMux()
	feedback.Register(mux, store)
	now := time.Date(2026, 1, 1, 12, 0, 0, 0, time.UTC)
	limiter := ratelimit.New(ratelimit.Limits{ratelimit.ClassWrite: writePerMin}, func() time.Time { return now })
	return auth.Middleware(tokenIsUser{})(limiter.Middleware(mux))
}

func post(h http.Handler, user, body string) *httptest.ResponseRecorder {
	return send(h, http.MethodPost, user, body)
}

func send(h http.Handler, method, user, body string) *httptest.ResponseRecorder {
	r := httptest.NewRequest(method, "/api/feedback", strings.NewReader(body))
	if user != "" {
		r.Header.Set("Authorization", "Bearer "+user)
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, r)
	return rec
}

func TestValidFeedbackStoresOneRowForCaller(t *testing.T) {
	store := &memStore{}
	rec := post(server(store, 10), "user_a",
		`{"category":"bug","message":"  Scan froze  ","app_version":"1.4.0","device_model":"iPhone16,2"}`)
	if rec.Code != http.StatusCreated {
		t.Fatalf("status = %d, body %s", rec.Code, rec.Body)
	}
	var body struct {
		Data struct {
			ID string `json:"id"`
		} `json:"data"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil || body.Data.ID == "" {
		t.Fatalf("response has no id: %s", rec.Body)
	}
	if len(store.rows) != 1 {
		t.Fatalf("%d rows stored, want 1", len(store.rows))
	}
	got := store.rows[0]
	if got.userID != "user_a" || got.f.Category != "bug" || got.f.Message != "Scan froze" {
		t.Errorf("stored %+v", got)
	}
	if got.f.AppVersion == nil || *got.f.AppVersion != "1.4.0" || got.f.DeviceModel == nil || *got.f.DeviceModel != "iPhone16,2" {
		t.Errorf("device fields = %v, %v", got.f.AppVersion, got.f.DeviceModel)
	}
}

func TestFeatureRatingStoredForCaller(t *testing.T) {
	store := &memStore{}
	rec := post(server(store, 10), "user_a",
		`{"kind":"feature_rating","feature":"photo_scan","rating":"up","note":"  Fast  ","app_version":"1.4.0","category":"bug","message":"ignored"}`)
	if rec.Code != http.StatusCreated {
		t.Fatalf("status = %d, body %s", rec.Code, rec.Body)
	}
	got := store.rows[0]
	if f := got.f; got.userID != "user_a" || f.Kind != "feature_rating" || f.Feature != "photo_scan" || f.Rating != "up" ||
		f.Message != "Fast" || f.Category != "" || f.AppVersion == nil || *f.AppVersion != "1.4.0" {
		t.Errorf("stored %+v", got)
	}
}

func TestListIsCallerOnlyAndNeedsAToken(t *testing.T) {
	store := &memStore{}
	h := server(store, 10)
	post(h, "user_a", `{"category":"bug","message":"hi"}`)
	if got := listed(t, h, "user_a"); len(got) != 1 {
		t.Errorf("user A sees %d, want 1", len(got))
	}
	if got := listed(t, h, "user_b"); len(got) != 0 {
		t.Errorf("user B sees %d, want 0", len(got))
	}
	if rec := send(h, http.MethodGet, "", ""); rec.Code != http.StatusUnauthorized {
		t.Errorf("no token: status = %d, want 401", rec.Code)
	}
}

// listed is the user's GET /api/feedback, one "kind feature rating message" each.
func listed(t *testing.T, h http.Handler, user string) []string {
	t.Helper()
	rec := send(h, http.MethodGet, user, "")
	if rec.Code != http.StatusOK {
		t.Fatalf("list: status = %d, body %s", rec.Code, rec.Body)
	}
	var body struct {
		Data []feedback.Item `json:"data"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil || body.Data == nil {
		t.Fatalf("list body: %v (%s)", err, rec.Body)
	}
	text := func(v *string) string {
		if v == nil {
			return "-"
		}
		return *v
	}
	lines := make([]string, len(body.Data))
	for i, it := range body.Data {
		lines[i] = strings.Join([]string{it.Kind, text(it.Feature), text(it.Rating), text(it.Message)}, " ")
	}
	return lines
}

func TestNoTokenIs401(t *testing.T) {
	store := &memStore{}
	if rec := post(server(store, 10), "", `{"category":"bug","message":"hi"}`); rec.Code != http.StatusUnauthorized {
		t.Fatalf("status = %d, want 401", rec.Code)
	}
	if len(store.rows) != 0 {
		t.Fatal("a row was stored without auth")
	}
}

func TestInvalidRequestsRejected(t *testing.T) {
	cases := map[string]string{
		"unknown category":     `{"category":"praise","message":"hi"}`,
		"missing category":     `{"message":"hi"}`,
		"empty message":        `{"category":"idea","message":""}`,
		"blank message":        `{"category":"idea","message":"   "}`,
		"message over 2000":    `{"category":"idea","message":"` + strings.Repeat("a", 2001) + `"}`,
		"app_version over 64":  `{"category":"idea","message":"hi","app_version":"` + strings.Repeat("1", 65) + `"}`,
		"device_model over 64": `{"category":"idea","message":"hi","device_model":"` + strings.Repeat("x", 65) + `"}`,
		"not JSON":             `category=bug`,
		"unknown kind":         `{"kind":"praise","category":"idea","message":"hi"}`,
		"rating, no feature":   `{"kind":"feature_rating","rating":"up"}`,
		"rating, odd feature":  `{"kind":"feature_rating","feature":"Food log!","rating":"up"}`,
		"rating, no rating":    `{"kind":"feature_rating","feature":"goals"}`,
		"rating, odd rating":   `{"kind":"feature_rating","feature":"goals","rating":"5"}`,
		"rating, long note":    `{"kind":"feature_rating","feature":"goals","rating":"up","note":"` + strings.Repeat("a", 2001) + `"}`,
		"rating, long note in multi-byte characters": `{"kind":"feature_rating","feature":"goals","rating":"up","note":"` + strings.Repeat("é", 2001) + `"}`,
		"rating, unknown feature":                    `{"kind":"feature_rating","feature":"sleep_tracking","rating":"up"}`,
		"rating, feature in capitals":                `{"kind":"feature_rating","feature":"GOALS","rating":"up"}`,
		"rating, rating in capitals":                 `{"kind":"feature_rating","feature":"goals","rating":"UP"}`,
		"rating, empty rating":                       `{"kind":"feature_rating","feature":"goals","rating":""}`,
		"rating, kind in capitals":                   `{"kind":"FEATURE_RATING","feature":"goals","rating":"up"}`,
	}
	for name, body := range cases {
		store := &memStore{}
		rec := post(server(store, 100), "user_a", body)
		if rec.Code != http.StatusBadRequest {
			t.Errorf("%s: status = %d, want 400", name, rec.Code)
		}
		assertErrorShape(t, name, rec)
		if len(store.rows) != 0 {
			t.Errorf("%s: a row was stored", name)
		}
	}
}

// assertErrorShape checks the one shared error envelope: null data and a message.
func assertErrorShape(t *testing.T, name string, rec *httptest.ResponseRecorder) {
	t.Helper()
	var body map[string]any
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Errorf("%s: body is not JSON: %s", name, rec.Body)
		return
	}
	msg, ok := body["error"].(string)
	if data, has := body["data"]; len(body) != 2 || !has || data != nil || !ok || msg == "" {
		t.Errorf("%s: body = %s, want {\"data\":null,\"error\":\"...\"}", name, rec.Body)
	}
}

// appFeatureKeys reads both key lists from src/lib/feedback/features.ts.
func appFeatureKeys(t *testing.T) []string {
	t.Helper()
	src, err := os.ReadFile("../../../src/lib/feedback/features.ts")
	if err != nil {
		t.Fatal(err)
	}
	var keys []string
	for _, list := range regexp.MustCompile(`FEATURE_KEYS = \[([^\]]*)\]`).FindAllSubmatch(src, -1) {
		for _, key := range regexp.MustCompile(`'([a-z_]+)'`).FindAllSubmatch(list[1], -1) {
			keys = append(keys, string(key[1]))
		}
	}
	if len(keys) == 0 {
		t.Fatal("no feature keys found in features.ts")
	}
	return keys
}

func TestEveryAppFeatureKeyCanBeRated(t *testing.T) {
	for _, key := range appFeatureKeys(t) {
		for _, rating := range []string{"up", "down"} {
			body := `{"kind":"feature_rating","feature":"` + key + `","rating":"` + rating + `"}`
			if rec := post(server(&memStore{}, 10), "user_a", body); rec.Code != http.StatusCreated {
				t.Errorf("%s %s: status = %d, body %s", key, rating, rec.Code, rec.Body)
			}
		}
	}
}

func TestFeatureRatingNoteOf2000CharactersAccepted(t *testing.T) {
	store := &memStore{}
	body := `{"kind":"feature_rating","feature":"goals","rating":"down","note":"` + strings.Repeat("é", 2000) + `"}`
	if rec := post(server(store, 10), "user_a", body); rec.Code != http.StatusCreated {
		t.Fatalf("status = %d, body %s", rec.Code, rec.Body)
	}
	if got := len([]rune(store.rows[0].f.Message)); got != 2000 {
		t.Errorf("stored note of %d characters, want 2000", got)
	}
}

func TestFeatureRatingGuards(t *testing.T) {
	const rating = `{"kind":"feature_rating","feature":"goals","rating":"up"}`
	cases := []struct {
		name  string
		limit int
		users []string // who sends each call; "" sends no token
		want  []int    // the status each call must get
	}{
		{"no token is 401", 10, []string{""}, []int{http.StatusUnauthorized}},
		{"past the write limit is 429", 1, []string{"user_a", "user_a"}, []int{http.StatusCreated, http.StatusTooManyRequests}},
		{"one user's limit does not hold back another", 1, []string{"user_a", "user_a", "user_b"}, []int{http.StatusCreated, http.StatusTooManyRequests, http.StatusCreated}},
	}
	for _, tc := range cases {
		store := &memStore{}
		h := server(store, tc.limit)
		stored := 0
		for i, user := range tc.users {
			rec := post(h, user, rating)
			if rec.Code != tc.want[i] {
				t.Errorf("%s, call %d: status = %d, want %d", tc.name, i+1, rec.Code, tc.want[i])
			}
			if rec.Code == http.StatusCreated {
				stored++
			} else {
				assertErrorShape(t, tc.name, rec)
			}
		}
		if len(store.rows) != stored {
			t.Errorf("%s: %d rows stored, want %d", tc.name, len(store.rows), stored)
		}
	}
}

func TestMessageOf2000CharactersAccepted(t *testing.T) {
	body := `{"category":"other","message":"` + strings.Repeat("é", 2000) + `"}`
	if rec := post(server(&memStore{}, 10), "user_a", body); rec.Code != http.StatusCreated {
		t.Fatalf("status = %d, want 201", rec.Code)
	}
}

func TestAbsentDeviceFieldsStoredAsNull(t *testing.T) {
	store := &memStore{}
	if rec := post(server(store, 10), "user_a", `{"category":"account","message":"hi","app_version":"  "}`); rec.Code != http.StatusCreated {
		t.Fatalf("status = %d", rec.Code)
	}
	if f := store.rows[0].f; f.AppVersion != nil || f.DeviceModel != nil {
		t.Errorf("device fields = %v, %v, want nil, nil", f.AppVersion, f.DeviceModel)
	}
}

func TestPastWriteLimitIs429(t *testing.T) {
	store := &memStore{}
	h := server(store, 1)
	if rec := post(h, "user_a", `{"category":"bug","message":"one"}`); rec.Code != http.StatusCreated {
		t.Fatalf("first = %d, want 201", rec.Code)
	}
	if rec := post(h, "user_a", `{"category":"bug","message":"two"}`); rec.Code != http.StatusTooManyRequests {
		t.Fatalf("second = %d, want 429", rec.Code)
	}
	if len(store.rows) != 1 {
		t.Errorf("%d rows stored, want 1", len(store.rows))
	}
}

func TestBodyUserIDIsIgnored(t *testing.T) {
	store := &memStore{}
	post(server(store, 10), "user_a", `{"category":"bug","message":"hi","user_id":"user_b"}`)
	if len(store.rows) != 1 || store.rows[0].userID != "user_a" {
		t.Fatalf("stored %+v, want one row for user_a", store.rows)
	}
}

func TestPG_FeedbackRowsBelongToCallerOnly(t *testing.T) {
	dsn := os.Getenv("LUME_TEST_DATABASE_URL")
	if dsn == "" {
		t.Skip("LUME_TEST_DATABASE_URL not set — skipping real-SQL integration test")
	}
	ctx := context.Background()
	pool, err := pgxpool.New(ctx, dsn)
	if err != nil {
		t.Fatalf("connect: %v", err)
	}
	t.Cleanup(pool.Close)
	a := fmt.Sprintf("feedback_a_%d", os.Getpid())
	b := fmt.Sprintf("feedback_b_%d", os.Getpid())
	for _, id := range []string{a, b} {
		if _, err := pool.Exec(ctx, `INSERT INTO profiles (id) VALUES ($1) ON CONFLICT DO NOTHING`, id); err != nil {
			t.Fatalf("seed profile: %v", err)
		}
		t.Cleanup(func() { _, _ = pool.Exec(context.Background(), `DELETE FROM profiles WHERE id = $1`, id) })
	}

	h := server(feedback.NewPGStore(pool), 10)
	if rec := post(h, a, `{"category":"idea","message":"hello","user_id":"`+b+`"}`); rec.Code != http.StatusCreated {
		t.Fatalf("status = %d, body %s", rec.Code, rec.Body)
	}

	if rec := post(h, a, `{"kind":"feature_rating","feature":"barcode_scan","rating":"down","note":" Slow "}`); rec.Code != http.StatusCreated {
		t.Fatalf("rating with a note: status = %d, body %s", rec.Code, rec.Body)
	}
	if rec := post(h, a, `{"kind":"feature_rating","feature":"goals","rating":"up"}`); rec.Code != http.StatusCreated {
		t.Fatalf("rating without a note: status = %d, body %s", rec.Code, rec.Body)
	}
	want := []string{"feature_rating goals up -", "feature_rating barcode_scan down Slow", "message - - hello"}
	if got := listed(t, h, a); !slices.Equal(got, want) {
		t.Errorf("user A's list = %q, want %q", got, want)
	}
	if got := listed(t, h, b); len(got) != 0 {
		t.Errorf("user B's list = %q, want none of user A's", got)
	}

	var aRows, bRows int
	var appVersion, deviceModel *string
	if err := pool.QueryRow(ctx, `SELECT count(*) FROM feedback WHERE user_id = $1 AND kind = 'message'`, a).Scan(&aRows); err != nil {
		t.Fatal(err)
	}
	if err := pool.QueryRow(ctx, `SELECT count(*) FROM feedback WHERE user_id = $1`, b).Scan(&bRows); err != nil {
		t.Fatal(err)
	}
	if aRows != 1 || bRows != 0 {
		t.Fatalf("rows: user A %d, user B %d; want 1 and 0", aRows, bRows)
	}
	if err := pool.QueryRow(ctx, `SELECT app_version, device_model FROM feedback WHERE user_id = $1 AND kind = 'message'`, a).Scan(&appVersion, &deviceModel); err != nil {
		t.Fatal(err)
	}
	if appVersion != nil || deviceModel != nil {
		t.Errorf("device fields = %v, %v, want NULL", appVersion, deviceModel)
	}
}
