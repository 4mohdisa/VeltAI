# Performance baseline (Phase 3, Row 6)

Step 1 is a code-reading audit only. No code was changed and nothing was measured. Each budget below is a proposed target, not a result.

## Budgets

| Metric | Proposed budget | Measured |
|---|---|---|
| Cold start (tap icon to first frame) | 2.0 s | not measured: needs simulator run |
| Time to first screen (Today tab with data) | 1.5 s after first frame | not measured: needs simulator run |
| Screen transition (push to first content) | 300 ms | not measured: needs simulator run |
| Scroll smoothness, longest list (Food tab day, seeded heavy user) | 58 fps or more, no frame over 32 ms | not measured: needs simulator run |
| Memory (after 5 minutes of tab switching) | 250 MB | not measured: needs simulator run |
| Slowest backend route (local, seeded heavy user) | 200 ms p95 | GET /api/retention/summary: 0.40 ms p95 over 200 calls, seed_heavy on local lume_test_local, 27 Nov 2026 (TestPG_SummaryP95OnSeededHeavyUser); other routes not measured |

## Screens read

| Screen | List type | keyExtractor | getItemLayout | Items memoised | Images | Repeat fetch on load |
|---|---|---|---|---|---|---|
| Food tab, `src/app/(tabs)/food.tsx` | SectionList (meal rows and search results) | yes, line 418 | no | by the React Compiler (`app.json:42`), no manual memo | none | 4 hydrations on mount (food log, logged days, insights, search); no repeat in one load |
| Gym history, `src/app/gym/history.tsx` | `sessions.map` inside the Screen ScrollView | `key={session.id}` | n/a | React Compiler | none | 1 (`useGym`), refetched on every mount |
| Exercise search, `src/components/gym/ExercisePicker.tsx` | FlatList, `initialNumToRender={12}` | yes, line 163 | no | React Compiler | none | 1 (`useExercises`) |

Data layer (`src/lib/data/hooks.ts`): there is no React Query and no staleTime. `useHydration` (lines 53-93) calls the API on every mount, and the zustand store is the only cache.

## Backend list routes read

| Route | SQL filter | Index |
|---|---|---|
| GET /api/food/logs | `user_id`, optional `date` (`food/pg.go:41-47`) | `food_logs_user_date_idx (user_id, date)` |
| GET /api/food/days | `user_id`, optional date range, DISTINCT (`food/pg.go:174-179`) | `food_logs_user_date_idx` |
| GET /api/food/summary | `user_id`, `date`, `status` (`food/pg.go:159`) | `food_logs_user_date_idx` |
| GET /api/food/saved | `user_id` (`food/pg.go:205-207`) | `saved_foods_user_idx` |
| GET /api/gym/sessions | `user_id`, optional date range, optional LIMIT (`gym/pg.go:52-57`); the app sends 200 | `gym_sessions_user_date_idx (user_id, date)` |
| Session exercises | `session_id = ANY(...)` (`gym/pg.go:93-95`) | `gym_exercises_session_idx` |
| GET /api/gym/progress/{name} | `gs.user_id`, `ge.name ILIKE` (`gym/schedule_pg.go:760-767`) | user and session covered; `name ILIKE` has no index |
| GET /api/gym/exercises | filters, LIMIT 200 (`gym/schedule_pg.go:54`) | not checked against the exercise_library indexes |

## Hotspots

- `src/lib/data/hooks.ts:175`: `hydrateGym` calls `api.gym.listSessions({ limit: GYM_SESSION_HYDRATE_LIMIT })` (200, `hooks.ts:169`), and `gym/pg.go:57` applies it as `LIMIT`, so a gym load returns at most the newest 200 sessions and their exercises. Older history stays on the server; the month calendar and date-range views fetch their own windows.
- `src/lib/data/hooks.ts:53-93`: `useHydration` has no freshness window, so each of the 6 `useGym()` screens (gym tab, profile, freeze, streak, history, log-session) refetches sessions and streak on every mount. Planned fix: skip the refetch when the store was hydrated in the last N seconds. Needs Isa (`src/lib/data`).
- `src/app/gym/history.tsx:41`: all sessions render through `.map` inside a ScrollView, with no virtualisation. With the 200-session read above, the heavy user mounts up to 200 rows. Planned fix: a FlatList with `keyExtractor`, keeping the current card look.
- `src/app/(tabs)/food.tsx:416`: the SectionList has no `getItemLayout`. The rows vary in height, so it is likely not worth adding. Planned fix: none until the scroll fps is measured.
- Backend, 49 queries: these use `WHERE id::text = $1` (for example `food/pg.go:66`, `gym/pg.go:143`). Casting the uuid column to text stops the primary-key index from being used, so each lookup by id is a sequential scan. Planned fix: compare `id = $1::uuid`, with a test, once a slow route is measured.
- `gym/schedule_pg.go:764`: `ge.name ILIKE $2` has no index on `gym_exercises.name`. Rows are first narrowed by the user's sessions, so the expected cost is low. Planned fix: measure before adding an index.

## Phase 4 row 19: load test, 50 concurrent users

Run on 30 Nov 2026 on a 15-core Mac, with the load tool, the server and Postgres (`lume_test_local`) all on that one machine, so there is no network time and the three share the CPU. The numbers compare one change with the next. They do not predict the hosted server.

`backend/cmd/loadtest` serves the routes on a loopback port through the real auth (tokens signed with a key made for the run), rate limit, profile and entitlement middleware, with the real Postgres stores (CORS, the security headers and the JSON fallback are left out). Each of 50 users (`seed_load_01` to `seed_load_50`, the heavy user's 90 days of food and workouts) calls all 6 routes 40 times with no pause, after one unmeasured round. Rate limits are counted but set too high to refuse. The AI and scan routes are not mounted. Budgets were set before the first run.

```sh
DATABASE_URL=<lume_test_local URL> go run ./tools/seed load
LUME_TEST_DATABASE_URL=<lume_test_local URL> go run ./cmd/loadtest
DATABASE_URL=<lume_test_local URL> go run ./tools/seed          # back to the seed users only
```

### BEFORE and AFTER

BEFORE is the first run, with no change made: pgx pool defaults (15 connections here, one per core) and no new index. AFTER is the last run, with the new index and the new pool default of 10 connections. 2,000 requests a route, none failed in either run. BEFORE: 12000 requests in 0.9 s, 12884 requests a second. AFTER: 12000 requests in 1.0 s, 11550 requests a second.

| Route | BEFORE p50 | p95 | p99 | AFTER p50 | p95 | p99 | p95 budget | Met |
|---|---|---|---|---|---|---|---|---|
| GET /api/food/summary (one day) | 2.9 ms | 3.8 ms | 7.5 ms | 3.2 ms | 4.1 ms | 9.8 ms | 100.0 ms | BEFORE yes, AFTER yes |
| GET /api/food/logs (one day) | 3.0 ms | 3.8 ms | 6.8 ms | 3.2 ms | 4.1 ms | 5.1 ms | 100.0 ms | BEFORE yes, AFTER yes |
| POST /api/food/logs | 6.7 ms | 8.5 ms | 15.2 ms | 8.2 ms | 9.6 ms | 15.6 ms | 150.0 ms | BEFORE yes, AFTER yes |
| GET /api/gym/sessions?limit=200 | 4.6 ms | 5.8 ms | 12.4 ms | 5.1 ms | 5.9 ms | 6.3 ms | 200.0 ms | BEFORE yes, AFTER yes |
| GET /api/goals | 2.9 ms | 3.8 ms | 10.3 ms | 3.3 ms | 3.9 ms | 4.5 ms | 100.0 ms | BEFORE yes, AFTER yes |
| GET /api/feedback | 2.2 ms | 2.9 ms | 4.7 ms | 2.3 ms | 3.0 ms | 3.7 ms | 100.0 ms | BEFORE yes, AFTER yes |

All six budgets are met, by a wide margin, in both runs. AFTER p50 and p95 are slower than BEFORE on every route: the smaller pool costs more than the index saves (next table). The tool also changed between the two: the first run posted one made-up food name, the last run rotates four names the users already log.

### What each change did

Four interleaved runs of the final tool for each setting, median of the four, freshly seeded before each pair.

| Setting | POST /api/food/logs p50 / p95 | Portion lookup query p50 / p95 | GET /api/gym/sessions p95 | Requests a second |
|---|---|---|---|---|
| 15 connections, no index | 7.4 / 8.8 ms | 0.5 / 1.0 ms | 5.5 ms | 12,976 |
| 15 connections, index | 7.35 / 8.6 ms | 0.3 / 0.7 ms | 5.5 ms | 12,912 |
| 10 connections, index (shipped default) | 8.05 / 9.6 ms | 0.2 / 0.5 ms | 5.95 ms | 11,638 |

- **Index.** The slowest route is `POST /api/food/logs`, which runs about eight queries one after another. Its slowest one, the portion lookup (`UpsertPortionPref`), read the user's whole food history to find one food. `food_logs_user_food_name_idx (user_id, food_name)` cuts that query's p95 by about 30%. The route's p95 moves 0.2 ms, which is within the run to run noise. The gain grows with history, as the plans below show.
- **Pool.** `LUME_DB_MAX_CONNS`, `LUME_DB_MAX_CONN_IDLE_SECONDS` and `LUME_DB_MAX_CONN_LIFETIME_SECONDS` (defaults 10, 300, 1800) set the limits. pgx has no cap on idle connections, so the idle limit is a time. The old default was the larger of 4 and the core count; 10 is what DEPLOY.md already sets for the hosted pooler. It costs about 10% of throughput on this machine. A run with 25 connections gave about 14,900 requests a second with an earlier version of the tool; raise the variable only if the hosted database has the connections to spare.
- **Not changed.** The slowest query of all, the session exercises read, already uses `gym_exercises_session_idx` and runs in 0.12 ms, so no index is justified.

### The index, checked by EXPLAIN (ANALYZE, BUFFERS)

The lookup inside the portion query, one user and one food. The long history is 4,400 more rows added in a transaction that was rolled back.

| History | Without the index | With the index |
|---|---|---|
| 370 rows | bitmap heap scan on `food_logs_user_date_idx`, 307 rows filtered out, 43 buffers, 0.42 ms | index scan, 0 filtered out, 9 buffers, 0.04 ms |
| 4,770 rows | bitmap heap scan on `food_logs_user_date_idx`, 4,718 rows filtered out, 142 buffers, 0.22 ms | index scan, 0 filtered out, 13 buffers, 0.02 ms |

### BEFORE: the three slowest queries by p95

`SELECT e.id::text, e.session_id::text, e.name, e.sets, e.reps, e.weight, e.weight_unit, e.rest_seconds, e.note...`

```
Sort  (cost=208.71..209.05 rows=136 width=279) (actual time=0.109..0.112 rows=136 loops=1)
  Sort Key: created_at, id
  Sort Method: quicksort  Memory: 54kB
  Buffers: shared hit=47
  ->  Bitmap Heap Scan on gym_exercises e  (cost=52.81..203.89 rows=136 width=279) (actual time=0.022..0.042 rows=136 loops=1)
        Recheck Cond: (session_id = ANY ('{...}'::uuid[]))
        Heap Blocks: exact=3
        Buffers: shared hit=47
        ->  Bitmap Index Scan on gym_exercises_session_idx  (cost=0.00..52.65 rows=136 width=0) (actual time=0.021..0.021 rows=136 loops=1)
              Index Cond: (session_id = ANY ('{...}'::uuid[]))
              Buffers: shared hit=44
Planning Time: 0.059 ms
Execution Time: 0.122 ms
```

`INSERT INTO user_portion_prefs (user_id, food_name, typical_weight_g, logged_count, typical_meal_type, last_lo...`

```
Insert on user_portion_prefs  (cost=510.96..510.98 rows=0 width=0) (actual time=0.049..0.050 rows=0 loops=1)
  Conflict Resolution: UPDATE
  Conflict Arbiter Indexes: user_portion_prefs_user_id_food_name_key
  Tuples Inserted: 0
  Conflicting Tuples: 1
  Buffers: shared hit=48
  InitPlan 1
    ->  Limit  (cost=510.96..510.96 rows=1 width=15) (actual time=0.038..0.039 rows=1 loops=1)
          Buffers: shared hit=43
          ->  Sort  (cost=510.96..510.96 rows=1 width=15) (actual time=0.038..0.038 rows=1 loops=1)
                Sort Key: (count(*)) DESC
                Sort Method: quicksort  Memory: 25kB
                Buffers: shared hit=43
                ->  GroupAggregate  (cost=510.93..510.95 rows=1 width=15) (actual time=0.038..0.038 rows=1 loops=1)
                      Group Key: food_logs.meal_type
                      Buffers: shared hit=43
                      ->  Sort  (cost=510.93..510.93 rows=1 width=7) (actual time=0.035..0.036 rows=41 loops=1)
                            Sort Key: food_logs.meal_type
                            Sort Method: quicksort  Memory: 25kB
                            Buffers: shared hit=43
                            ->  Bitmap Heap Scan on food_logs  (cost=11.10..510.92 rows=1 width=7) (actual time=0.027..0.033 rows=41 loops=1)
                                  Recheck Cond: (user_id = 'seed_load_22'::text)
                                  Filter: ((meal_type IS NOT NULL) AND (food_name = 'Load test apple'::text))
                                  Rows Removed by Filter: 329
                                  Heap Blocks: exact=40
                                  Buffers: shared hit=43
                                  ->  Bitmap Index Scan on food_logs_user_date_idx  (cost=0.00..11.10 rows=375 width=0) (actual time=0.005..0.006 rows=370 loops=1)
                                        Index Cond: (user_id = 'seed_load_22'::text)
                                        Buffers: shared hit=3
  ->  Result  (cost=0.00..0.01 rows=1 width=132) (actual time=0.004..0.004 rows=1 loops=1)
Planning Time: 0.041 ms
Execution Time: 0.057 ms
```

`INSERT INTO food_logs (user_id, date, meal_type, food_name, brand, barcode, quantity, unit, calories, protein,...`

```
Insert on food_logs  (cost=0.00..0.01 rows=1 width=396) (actual time=0.007..0.007 rows=0 loops=1)
  Conflict Resolution: NOTHING
  Conflict Arbiter Indexes: food_logs_idempotency_idx
  Tuples Inserted: 0
  Conflicting Tuples: 1
  Buffers: shared hit=3
  ->  Result  (cost=0.00..0.01 rows=1 width=396) (actual time=0.002..0.002 rows=1 loops=1)
Planning Time: 0.008 ms
Execution Time: 0.011 ms
```

### AFTER: the three slowest queries by p95

`SELECT e.id::text, e.session_id::text, e.name, e.sets, e.reps, e.weight, e.weight_unit, e.rest_seconds, e.note...`

```
Sort  (cost=611.14..611.48 rows=136 width=279) (actual time=0.136..0.139 rows=136 loops=1)
  Sort Key: created_at, id
  Sort Method: quicksort  Memory: 54kB
  Buffers: shared hit=92
  ->  Bitmap Heap Scan on gym_exercises e  (cost=203.72..606.32 rows=136 width=279) (actual time=0.047..0.069 rows=136 loops=1)
        Recheck Cond: (session_id = ANY ('{...}'::uuid[]))
        Heap Blocks: exact=4
        Buffers: shared hit=92
        ->  Bitmap Index Scan on gym_exercises_session_idx  (cost=0.00..203.56 rows=136 width=0) (actual time=0.045..0.045 rows=136 loops=1)
              Index Cond: (session_id = ANY ('{...}'::uuid[]))
              Buffers: shared hit=88
Planning Time: 0.051 ms
Execution Time: 0.149 ms
```

`SELECT id::text, user_id, date::text, name, notes, duration_minutes, created_at FROM gym_sessions WHERE user_i...`

```
Limit  (cost=121.61..121.62 rows=6 width=132) (actual time=0.095..0.098 rows=51 loops=1)
  Buffers: shared hit=364
  ->  Sort  (cost=121.61..121.62 rows=6 width=132) (actual time=0.095..0.096 rows=51 loops=1)
        Sort Key: ((date)::text) DESC, created_at DESC
        Sort Method: quicksort  Memory: 31kB
        Buffers: shared hit=364
        ->  Index Scan using gym_sessions_user_date_idx on gym_sessions  (cost=0.28..121.53 rows=6 width=132) (actual time=0.008..0.084 rows=51 loops=1)
              Index Cond: (user_id = 'seed_load_15'::text)
              Filter: ((date >= COALESCE(date)) AND (date <= COALESCE(date)))
              Buffers: shared hit=364
Planning:
  Buffers: shared hit=1
Planning Time: 0.031 ms
Execution Time: 0.101 ms
```

`SELECT id, user_id, date, meal_type, food_name, brand, barcode, quantity, unit, calories, protein, carbs, fat,...`

```
Sort  (cost=16.44..16.45 rows=4 width=238) (actual time=0.039..0.039 rows=44 loops=1)
  Sort Key: created_at DESC
  Sort Method: quicksort  Memory: 32kB
  Buffers: shared hit=174
  ->  Index Scan using food_logs_user_date_idx on food_logs  (cost=0.29..16.40 rows=4 width=238) (actual time=0.013..0.032 rows=44 loops=1)
        Index Cond: ((user_id = 'seed_load_15'::text) AND (date = '2026-11-29'::date))
        Buffers: shared hit=174
Planning Time: 0.015 ms
Execution Time: 0.043 ms
```
