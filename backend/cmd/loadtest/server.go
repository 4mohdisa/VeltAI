package main

import (
	"crypto/rand"
	"crypto/rsa"
	"math"
	"net"
	"net/http"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"lume/backend/internal/auth"
	"lume/backend/internal/config"
	"lume/backend/internal/entitlement"
	"lume/backend/internal/feedback"
	"lume/backend/internal/food"
	"lume/backend/internal/goals"
	"lume/backend/internal/gym"
	"lume/backend/internal/ratelimit"
	"lume/backend/internal/subscription"
)

// server is the measured routes on a loopback port, with a key made for this
// run signing the test tokens in place of Clerk.
type server struct {
	url  string
	key  *rsa.PrivateKey
	http *http.Server
}

// startServer mounts the measured routes in the chain cmd/server uses. Rate
// limits are counted in Postgres as in production but set too high to refuse,
// because a refused request would measure the limiter instead of the route.
func startServer(pool *pgxpool.Pool) (*server, error) {
	key, err := rsa.GenerateKey(rand.Reader, 2048)
	if err != nil {
		return nil, err
	}
	api := http.NewServeMux()
	food.Register(api, food.NewPGStore(pool), food.NewSearchClient(""))
	gym.Register(api, gym.NewPGStore(pool))
	goals.Register(api, goals.NewPGStore(pool))
	feedback.Register(api, feedback.NewPGStore(pool))

	limits := ratelimit.Limits{ratelimit.ClassRead: math.MaxInt32, ratelimit.ClassWrite: math.MaxInt32}
	limiter := ratelimit.NewShared(limits, nil, ratelimit.NewPGStore(pool))
	gate := entitlement.New(subscription.NewPGStore(pool), entitlement.Config{Enforce: true})
	verifier := &auth.JWTVerifier{Keyfunc: func(*jwt.Token) (any, error) { return &key.PublicKey, nil }}
	chain := config.TimezoneMiddleware(auth.Middleware(verifier)(
		limiter.Middleware(auth.EnsureProfile(auth.NewPGProfileStore(pool))(gate.Middleware(api)))))

	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		return nil, err
	}
	s := &server{url: "http://" + ln.Addr().String(), key: key, http: &http.Server{Handler: chain, ReadHeaderTimeout: 5 * time.Second}}
	go func() { _ = s.http.Serve(ln) }()
	return s, nil
}

func (s *server) close() { _ = s.http.Close() }

// token signs a session token for userID with this run's key.
func (s *server) token(userID string) (string, error) {
	return jwt.NewWithClaims(jwt.SigningMethodRS256, jwt.MapClaims{
		"sub": userID, "exp": time.Now().Add(time.Hour).Unix(),
	}).SignedString(s.key)
}
