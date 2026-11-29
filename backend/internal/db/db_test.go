package db

import (
	"testing"
	"time"
)

func TestPoolConfig(t *testing.T) {
	const plain = "postgres://lume@localhost/lume"
	const tuned = plain + "?pool_max_conns=7&pool_max_conn_idle_time=2m&pool_max_conn_lifetime=9m"
	cases := []struct {
		name, dsn                  string
		maxConns, idle, lifetime   string // LUME_DB_* values
		wantConns                  int32
		wantIdleTime, wantLifetime time.Duration
	}{
		{"defaults", plain, "", "", "", DefaultMaxConns, DefaultMaxConnIdleTime, DefaultMaxConnLifetime},
		{"dsn parameters beat the defaults", tuned, "", "", "", 7, 2 * time.Minute, 9 * time.Minute},
		{"env beats the defaults", plain, "20", "60", "600", 20, time.Minute, 10 * time.Minute},
		{"env beats the dsn parameters", tuned, "20", "60", "600", 20, time.Minute, 10 * time.Minute},
		{"each limit stands alone", plain, "3", "", "", 3, DefaultMaxConnIdleTime, DefaultMaxConnLifetime},
		{"surrounding spaces", plain, " 4 ", "", "", 4, DefaultMaxConnIdleTime, DefaultMaxConnLifetime},
		{"zero is ignored", plain, "0", "0", "0", DefaultMaxConns, DefaultMaxConnIdleTime, DefaultMaxConnLifetime},
		{"negative is ignored", tuned, "-1", "-5", "-5", 7, 2 * time.Minute, 9 * time.Minute},
		{"not a number is ignored", plain, "ten", "5m", "1.5", DefaultMaxConns, DefaultMaxConnIdleTime, DefaultMaxConnLifetime},
		{"past int32 is ignored", plain, "3000000000", "", "", DefaultMaxConns, DefaultMaxConnIdleTime, DefaultMaxConnLifetime},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			t.Setenv("LUME_DB_MAX_CONNS", tc.maxConns)
			t.Setenv("LUME_DB_MAX_CONN_IDLE_SECONDS", tc.idle)
			t.Setenv("LUME_DB_MAX_CONN_LIFETIME_SECONDS", tc.lifetime)
			cfg, err := PoolConfig(tc.dsn)
			if err != nil {
				t.Fatal(err)
			}
			if cfg.MaxConns != tc.wantConns || cfg.MaxConnIdleTime != tc.wantIdleTime || cfg.MaxConnLifetime != tc.wantLifetime {
				t.Errorf("got %d conns, idle %v, lifetime %v; want %d, %v, %v", cfg.MaxConns, cfg.MaxConnIdleTime,
					cfg.MaxConnLifetime, tc.wantConns, tc.wantIdleTime, tc.wantLifetime)
			}
		})
	}
	if _, err := PoolConfig("postgres://lume@localhost:port/lume"); err == nil {
		t.Error("a malformed dsn was accepted")
	}
}
