package feedback

import (
	"context"
	"time"

	"github.com/jackc/pgx/v5"

	"lume/backend/internal/db"
)

// Store persists feedback.
type Store interface {
	Insert(ctx context.Context, userID string, f Feedback) (string, error)
	List(ctx context.Context, userID string) ([]Item, error)
}

// Item is one row of the caller's own feedback. A field its kind does not use is
// null.
type Item struct {
	ID        string    `json:"id"`
	Kind      string    `json:"kind"`
	Category  *string   `json:"category"`
	Message   *string   `json:"message"`
	Feature   *string   `json:"feature"`
	Rating    *string   `json:"rating"`
	CreatedAt time.Time `json:"created_at"`
}

// maxItems bounds the list: it is a short history, not an archive.
const maxItems = 50

// PGStore is the Postgres Store.
type PGStore struct{ q db.Querier }

// NewPGStore returns a Postgres-backed store.
func NewPGStore(q db.Querier) *PGStore { return &PGStore{q: q} }

// Insert writes one message or rating for userID and returns its id.
func (s *PGStore) Insert(ctx context.Context, userID string, f Feedback) (string, error) {
	var id string
	err := s.q.QueryRow(ctx, `
		INSERT INTO feedback (user_id, kind, category, message, feature, rating, app_version, device_model)
		VALUES ($1, $2, NULLIF($3, ''), NULLIF($4, ''), NULLIF($5, ''), NULLIF($6, ''), $7, $8)
		RETURNING id::text`,
		userID, f.Kind, f.Category, f.Message, f.Feature, f.Rating, f.AppVersion, f.DeviceModel).Scan(&id)
	return id, err
}

// List returns userID's own feedback, newest first.
func (s *PGStore) List(ctx context.Context, userID string) ([]Item, error) {
	rows, err := s.q.Query(ctx, `
		SELECT id::text, kind, category, message, feature, rating, created_at
		FROM feedback WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2`, userID, maxItems)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowToStructByPos[Item])
}
