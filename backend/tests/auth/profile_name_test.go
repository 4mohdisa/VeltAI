package authtests

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"lume/backend/internal/auth"
)

// PATCH /api/profile caps the display name at auth.MaxDisplayName characters, counted
// after trimming, and refuses a blank one: the app's Account screen applies the same rule.
func TestProfilePatchDisplayNameLength(t *testing.T) {
	atLimit := strings.Repeat("é", auth.MaxDisplayName)
	for _, tc := range []struct {
		name       string
		sent       string
		wantStatus int
		wantStored string
	}{
		{"at the limit", atLimit, http.StatusOK, atLimit},
		{"at the limit with spaces around it", "  " + atLimit + " ", http.StatusOK, atLimit},
		{"over the limit", atLimit + "é", http.StatusBadRequest, "Sam"},
		{"blank", "", http.StatusBadRequest, "Sam"},
		{"spaces only", "   ", http.StatusBadRequest, "Sam"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			st := newFakeStore()
			before := "Sam"
			st.profiles["user_1"] = auth.Profile{ID: "user_1", DisplayName: &before}
			mux := http.NewServeMux()
			auth.RegisterProfile(mux, st)

			body, err := json.Marshal(map[string]string{"display_name": tc.sent})
			if err != nil {
				t.Fatal(err)
			}
			rec := httptest.NewRecorder()
			mux.ServeHTTP(rec, authedRequest(http.MethodPatch, "/api/profile", string(body)))

			if rec.Code != tc.wantStatus {
				t.Fatalf("status = %d, want %d; body %s", rec.Code, tc.wantStatus, rec.Body)
			}
			if got := st.profiles["user_1"].DisplayName; got == nil || *got != tc.wantStored {
				t.Fatalf("stored display_name = %v, want %q", got, tc.wantStored)
			}
		})
	}
}
